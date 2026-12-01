# Requirements Traceability Matrix (RTM) — MusicVault (OMSMS)

## 1. SRS vs SPMP Technology Stack Reconciliation
- **SRS Priority**: Functional and non-functional requirements follow SRS v1.1 (`SRS New Template.docx`) as the authoritative source.
- **SPMP Delta**: The original SPMP referenced a Java / MySQL stack. Per project architecture updates, the application has been implemented on **React + TypeScript + Vite + Tailwind CSS** (Frontend) and **Supabase (PostgreSQL, Auth, Storage, RPC, Edge Functions)** (Backend), preserving 100% of SRS modules and DFD data flows.
- **Prototype Substitution Note**: Module 0.6 (Payment Processing) uses a backend-verified **Simulated Demo Payment Gateway** (`process-payment` Edge Function) in place of a live commercial banking gateway for academic demonstration.

---

## 2. Requirements Traceability Matrix (All 8 SRS Modules)

| SRS Ref | DFD Process | Functional Requirement | Frontend Page(s) | Supabase Table(s) | RPC / Edge Function | Test Case ID | Impl. Status | Demo Status |
|---|---|---|---|---|---|---|---|---|
| **3.2.1** | `0.1` | Customer registration & login | `/register`, `/login` | `auth.users`, `profiles` | `handle_new_user` trigger | `TC-01` | Implemented | Ready |
| **3.2.1** | `0.1` | Password reset & session persistence | `/forgot-password`, `/login` | `auth.users` | Supabase Auth | `TC-01` | Implemented | Ready |
| **3.2.1** | `0.1` | Customer profile view, edit & avatar upload | `/profile` | `profiles`, `avatars` bucket | `update_customer_profile` | `TC-02` | Implemented | Ready |
| **3.2.1** | `0.1` | Role-based access & disabled account enforcement | `ProtectedRoute` | `profiles` | `is_admin`, `is_active_customer`, `protect_profile_sensitive_columns` | `TC-03`, `TC-17` | Implemented | Ready |
| **3.2.2** | `0.2` | Add new music with cover, preview & full audio upload | `/admin/music/new` | `music`, Storage buckets | Direct RLS (Admin) | `TC-16` | Implemented | Ready |
| **3.2.2** | `0.2` | Edit music metadata & price; deactivate music preserving history | `/admin/music`, `/admin/music/:id/edit` | `music` | Direct RLS (Admin) | `TC-16` | Implemented | Ready |
| **3.2.2** | `0.2` | Manage Artists, Albums (bundle purchase), and Genres | `/admin/artists`, `/admin/albums`, `/admin/genres` | `artists`, `albums`, `genres` | Direct RLS (Admin) | `TC-16` | Implemented | Ready |
| **3.2.3** | `0.3` | Browse available music, featured & recently added | `/`, `/catalog` | `music`, `albums`, `genres` | PostgREST query | `TC-05` | Implemented | Ready |
| **3.2.3** | `0.3` | Debounced search by song, artist, album + genre/price filter & sort | `/catalog`, `/search` | `music`, `artists`, `albums` | Indexed PostgreSQL queries | `TC-05` | Implemented | Ready |
| **3.2.3** | `0.3` | Music & album detail views + persistent audio preview player | `/music/:id`, `/albums/:id` | `music`, `albums`, `music-previews` | Public Storage URL | `TC-UI-04` | Implemented | Ready |
| **3.2.4** | `0.4` | Persistent DB-backed cart: add song/album, modify qty, remove | `/cart` | `carts`, `cart_items` | `get_cart_total` | `TC-07` | Implemented | Ready |
| **3.2.4** | `0.4` | Authoritative backend cart pricing & duplicate prevention | `/cart` | `cart_items` | `get_cart_total`, unique indexes | `TC-07` | Implemented | Ready |
| **3.2.5** | `0.5.1` | Validate order (identity, active status, non-empty, availability) | `/checkout` | `carts`, `cart_items`, `music` | `create_order_from_cart` | `TC-06` | Implemented | Ready |
| **3.2.5** | `0.5.2–0.5.4` | Atomic order creation, authoritative total & `PENDING_PAYMENT` | `/checkout` | `orders`, `order_items` | `create_order_from_cart` | `TC-08` | Implemented | Ready |
| **3.2.5** | `0.5.5` | Order status updates, customer order history & cancellation | `/orders`, `/orders/:orderId` | `orders`, `order_items` | `cancel_own_order` | `TC-08`, `TC-13` | Implemented | Ready |
| **3.2.6** | `0.6` | Demo Payment Gateway UI + `process-payment` Edge Function (Simulated) | `/payment/:orderId`, `/payment-success/:orderId`, `/payment-failure/:orderId` | `payments`, `orders`, `purchased_music` | `process-payment` → `finalize_simulated_payment` | `TC-09`, `TC-10`, `TC-13` | Implemented (Simulated) | Ready |
| **3.2.7** | `0.7` | Purchased music library & authorized signed-URL download | `/library` | `purchased_music`, `music-files` (private) | `download-music` Edge Function | `TC-11`, `TC-14` | Implemented | Ready |
| **3.2.8** | `0.8` | Admin dashboard KPIs, best-selling music, recent transactions | `/admin` | `profiles`, `music`, `orders`, `payments` | `get_admin_dashboard_stats` | `TC-18` | Implemented | Ready |
| **3.2.8** | `0.8` | Customer status management (activate/disable) | `/admin/customers` | `profiles` | `update_customer_status` | `TC-17` | Implemented | Ready |
| **3.2.8** | `0.8` | Order & payment transaction monitoring (no manual unpaid bypass) | `/admin/orders`, `/admin/payments` | `orders`, `payments` | `admin_update_order_status` | `TC-12` | Implemented | Ready |
| **3.2.8** | `0.8` | Sales & genre revenue analytics + CSV export | `/admin/reports` | `orders`, `payments`, `genres`, `purchased_music` | `get_sales_report` | `TC-18` | Implemented | Ready |

---

## 3. Functionality Coverage Calculation (Excluding Registration & Login)

- **Total SRS Functional Modules**: 8 (`3.2.1` through `3.2.8`)
- **Non-Authentication Core Modules**: 7 (`3.2.2` Music Catalog, `3.2.3` Search & Browse, `3.2.4` Shopping Cart, `3.2.5` Order Management, `3.2.6` Payment Processing [Simulated], `3.2.7` Music Delivery, `3.2.8` Admin Management) + Customer Profile Management (`3.2.1` post-auth)
- **Implemented Non-Authentication Requirements**: **17 / 17 tracked non-auth requirements (100%)**
- **Implemented Core Modules (excluding registration & login)**: **7 / 7 modules (100%)** — exceeding the academic minimum threshold of 50%.
