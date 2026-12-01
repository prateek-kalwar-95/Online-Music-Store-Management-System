# Database Design — MusicVault (OMSMS)

## 1. DFD Data Store to Physical PostgreSQL Table Mapping

| DFD Data Store | Logical Description | Physical Supabase PostgreSQL Tables |
|---|---|---|
| **D1 Customer DB** | Registered customer and administrator accounts, credentials, roles, and statuses | `auth.users` (managed by Supabase Auth) + `public.profiles` |
| **D2 Music DB** | Music tracks, artists, albums, and genres | `public.music`, `public.artists`, `public.albums`, `public.genres` |
| **D3 Cart DB** | Persistent customer shopping carts and line items | `public.carts`, `public.cart_items` |
| **D4 Order DB** | Orders, order line items, simulated payment records, and digital purchase entitlements | `public.orders`, `public.order_items`, `public.payments`, `public.purchased_music` |

---

## 2. Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1:1 UUID link"
    PROFILES ||--o| CARTS : "owns"
    PROFILES ||--o{ ORDERS : "places"
    PROFILES ||--o{ PURCHASED_MUSIC : "entitled to"

    ARTISTS ||--o{ ALBUMS : "releases"
    ARTISTS ||--o{ MUSIC : "performs"
    ALBUMS ||--o{ MUSIC : "contains"
    GENRES ||--o{ MUSIC : "categorizes"

    CARTS ||--o{ CART_ITEMS : "contains"
    MUSIC ||--o{ CART_ITEMS : "referenced by"
    ALBUMS ||--o{ CART_ITEMS : "referenced by"

    ORDERS ||--o{ ORDER_ITEMS : "contains"
    ORDERS ||--o{ PAYMENTS : "paid via"
    ORDERS ||--o{ PURCHASED_MUSIC : "grants"
    MUSIC ||--o{ ORDER_ITEMS : "ordered as"
    ALBUMS ||--o{ ORDER_ITEMS : "ordered as"
    MUSIC ||--o{ PURCHASED_MUSIC : "unlocked in"
```

---

## 3. Core Tables & Constraints

- **`public.profiles`**: `id (PK, FK -> auth.users.id)`, `full_name`, `email`, `username (UNIQUE)`, `phone`, `avatar_url`, `role ('CUSTOMER' | 'ADMIN')`, `account_status ('ACTIVE' | 'DISABLED')`, `created_at`, `updated_at`.
- **`public.artists`**: `id (PK)`, `name`, `biography`, `image_path`, `created_at`.
- **`public.albums`**: `id (PK)`, `title`, `artist_id (FK -> artists.id)`, `cover_image_path`, `price NUMERIC(10,2) >= 0`, `release_date`, `availability_status ('AVAILABLE' | 'DEACTIVATED')`, `created_at`.
- **`public.genres`**: `id (PK)`, `name (UNIQUE)`, `description`.
- **`public.music`**: `id (PK)`, `title`, `artist_id (FK)`, `album_id (FK, nullable)`, `genre_id (FK)`, `price NUMERIC(10,2) >= 0`, `duration`, `release_date`, `cover_image_path`, `preview_file_path`, `audio_file_path`, `availability_status ('AVAILABLE' | 'DEACTIVATED')`, `created_at`, `updated_at`.
- **`public.carts`**: `id (PK)`, `customer_id (UNIQUE FK -> profiles.id)`, `created_at`, `updated_at`.
- **`public.cart_items`**: `id (PK)`, `cart_id (FK)`, `music_id (FK, nullable)`, `album_id (FK, nullable)`, `quantity > 0`. Enforces mutual exclusivity check (`music_id` XOR `album_id`) and partial unique indexes `(cart_id, music_id)` and `(cart_id, album_id)`.
- **`public.orders`**: `id (PK)`, `customer_id (FK)`, `total_amount NUMERIC(10,2) >= 0`, `order_status ('PENDING_PAYMENT' | 'PAID' | 'COMPLETED' | 'PAYMENT_FAILED' | 'CANCELLED')`, `idempotency_key (UNIQUE)`, `created_at`, `updated_at`.
- **`public.order_items`**: `id (PK)`, `order_id (FK)`, `music_id (FK, nullable)`, `album_id (FK, nullable)`, `item_title`, `quantity > 0`, `unit_price`, `subtotal`.
- **`public.payments`**: `id (PK)`, `order_id (FK)`, `amount`, `payment_method`, `transaction_reference (UNIQUE)`, `payment_status ('PENDING' | 'SUCCESS' | 'FAILED')`, `created_at`. Partial unique index `idx_unique_successful_payment_per_order` guarantees at most one `SUCCESS` payment per order.
- **`public.purchased_music`**: `id (PK)`, `customer_id (FK)`, `order_id (FK)`, `music_id (FK)`, `purchased_at`. Unique constraint `(customer_id, music_id)` prevents duplicate entitlements.

---

## 4. Row Level Security (RLS) & Privilege Protections

1. **Helper functions**: `public.is_admin(UUID)` and `public.is_active_customer(UUID)` are `SECURITY DEFINER` with `SET search_path = public` to prevent recursive RLS evaluation.
2. **Triggers**:
   - `on_auth_user_created`: automatically inserts a `CUSTOMER` profile and cart row on signup.
   - `trg_protect_profile_sensitive_columns`: prevents non-admin users from altering `role`, `account_status`, or `email` via direct Data API calls.
3. **Table policies**:
   - Public users can read `AVAILABLE` music/albums and all artists/genres.
   - Customers can only read/write their own cart and read their own orders, order items, payments, and `purchased_music`.
   - Customers and Admins cannot directly mutate `orders`, `payments`, or `purchased_music` via Data API; mutations run only through controlled RPCs (`create_order_from_cart`, `admin_update_order_status`) and `service_role` Edge Functions (`process-payment`).

---

## 5. Supabase Storage Buckets

| Bucket | Visibility | Purpose | Access Policy |
|---|---|---|---|
| `album-covers` | Public | Album & track cover artwork | Public SELECT; Admin INSERT/UPDATE/DELETE |
| `music-previews` | Public | Short preview audio clips | Public SELECT; Admin INSERT/UPDATE/DELETE |
| `music-files` | **Private** | Full master audio files | Admin full access; Customers only via short-lived signed URLs from `download-music` Edge Function |
| `avatars` | Public | Customer profile avatars | Public SELECT; Authenticated owner upload/update in `/{user_id}/*` |

---

## 6. Database Backup and Recovery Procedures

1. **Automated Backups (Supabase Cloud)**: Supabase performs daily automated physical backups (Pro/Enterprise) and supports manual SQL schema/data dumps via `pg_dump` or `supabase db dump`.
2. **Logical Backup Command**:
   ```bash
   supabase db dump --linked -f backups/omsms_schema_and_data.sql
   ```
3. **Migration-Driven Recovery**: All schema, RLS policies, triggers, and RPCs are version-controlled under `supabase/migrations/`. A fresh database instance can be restored deterministically via:
   ```bash
   supabase db push
   npx tsx scripts/seed-demo-data.ts
   ```
