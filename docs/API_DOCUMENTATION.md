# API Documentation — MusicVault (OMSMS)

MusicVault follows a three-tier serverless architecture using Supabase Data API (PostgREST), PostgreSQL RPC functions, and Supabase Edge Functions.

---

## 1. Supabase Data API (Direct CRUD Protected by RLS)

- **Catalog Reads (`GET`)**:
  - `music`: Filtered by `availability_status = 'AVAILABLE'`, searched via `.ilike` / `.or()`, sorted (`price`, `title`, `created_at`), and paginated (`.range()`).
  - `albums`, `artists`, `genres`: Public read for available catalog records.
- **Shopping Cart (`carts`, `cart_items`)**:
  - Authenticated active customers manage rows inside their own `cart_id`.
- **Customer History (`orders`, `order_items`, `payments`, `purchased_music`)**:
  - Read-only via RLS scoped to `customer_id = auth.uid()`.
- **Admin Catalog Management**:
  - Admins (`is_admin(auth.uid())`) can `INSERT`, `UPDATE`, and `DELETE` on `music`, `albums`, `artists`, and `genres`.

---

## 2. PostgreSQL RPC Functions

### `get_cart_total()`
- **Auth**: Authenticated active customer.
- **Returns**: `{ cart_id, item_count, total_amount, items[] }` computed strictly from PostgreSQL `music.price` and `albums.price`.

### `create_order_from_cart(p_idempotency_key TEXT DEFAULT NULL)`
- **DFD Alignment**: Level 2 DFD `0.5.1` Validate Order → `0.5.2` Create Order → `0.5.3` Calculate Total → `0.5.4` Confirm Order → `0.5.5` Update Order Status.
- **Behavior**: Atomically locks customer cart, rejects empty or unavailable items, calculates authoritative prices, inserts `orders` (`PENDING_PAYMENT`) and `order_items`, clears cart items, and handles idempotent replay.
- **Returns**: `{ order_id, total_amount, order_status, idempotent_replay }`.

### `finalize_simulated_payment(...)` *(Internal Only)*
- **Security**: `REVOKE ALL` from `PUBLIC`, `anon`, `authenticated`; `GRANT EXECUTE` exclusively to `service_role`.
- **Behavior**: Locks order row, prevents duplicate `SUCCESS` payments, inserts `payments`, transitions order to `PAID` or `PAYMENT_FAILED`, and inserts `purchased_music` entitlements (expanding album purchases into all included tracks).

### `update_customer_profile(p_full_name, p_username, p_phone, p_avatar_url)`
- **Auth**: Active authenticated user; updates only permitted profile fields (never `role` or `account_status`).

### `update_customer_status(p_customer_id, p_account_status)`
- **Auth**: Admin only (`is_admin(auth.uid())`); activates or disables customer accounts.

### `admin_update_order_status(p_order_id, p_new_status)`
- **Auth**: Admin only; prevents marking unpaid orders as `PAID` or `COMPLETED` outside the payment workflow.

### `cancel_own_order(p_order_id)`
- **Auth**: Active customer owner; cancels `PENDING_PAYMENT` or `PAYMENT_FAILED` orders.

### `get_admin_dashboard_stats()`
- **Auth**: Admin only; returns `total_customers`, `total_music`, `total_orders`, `successful_payments`, `pending_orders`, `total_revenue`, `best_selling_music`, and `recent_transactions`.

### `get_sales_report(p_start_date, p_end_date)`
- **Auth**: Admin only; returns `summary`, `daily_revenue`, `genre_sales`, and `detailed_rows`.

---

## 3. Supabase Edge Functions

### `POST /functions/v1/process-payment`
- **Notice**: `Demo Payment Gateway — No Real Money Involved`
- **Headers**: `Authorization: Bearer <user_jwt>`
- **Body**:
  ```json
  {
    "order_id": "uuid",
    "payment_method": "SIMULATED_UPI | SIMULATED_CARD | SIMULATED_NETBANKING",
    "outcome": "SUCCESS | FAILED"
  }
  ```
- **Response (`200`)**:
  ```json
  {
    "success": true,
    "demo_notice": "Demo Payment Gateway — No Real Money Involved",
    "data": {
      "payment_id": "uuid",
      "order_id": "uuid",
      "amount": 178,
      "payment_status": "SUCCESS",
      "order_status": "PAID",
      "transaction_reference": "MV-SIM-..."
    }
  }
  ```

### `POST /functions/v1/download-music`
- **Headers**: `Authorization: Bearer <user_jwt>`
- **Body**:
  ```json
  {
    "music_id": "uuid"
  }
  ```
- **Verification Pipeline**:
  1. Valid JWT authentication (`auth.getUser`)
  2. Active customer account (`account_status === 'ACTIVE'`)
  3. Entitlement record in `purchased_music` for `(customer_id, music_id)`
  4. Order status in `('PAID', 'COMPLETED')` & verified `SUCCESS` payment in `payments`
  5. Track `audio_file_path` present in `music-files` private bucket
- **Response (`200`)**:
  ```json
  {
    "success": true,
    "data": {
      "download_url": "https://<project>.supabase.co/storage/v1/object/sign/music-files/...?token=...",
      "expires_in": 120,
      "title": "Neon Velvet",
      "file_name": "Neon Velvet.wav"
    }
  }
  ```
- **Unauthorized Response (`403`)**: Returned when track is unpurchased, unpaid, or account is disabled.
