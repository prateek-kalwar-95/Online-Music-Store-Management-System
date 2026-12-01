# Academic Demonstration Guide — MusicVault (OMSMS)

Follow this step-by-step script during the live B.Tech CSE Software Engineering project demonstration.

---

## Demonstration Accounts (Dev/Demo Environment Only)

| Role | Email | Password |
|---|---|---|
| **Customer** | `customer@musicvault.example` | `Customer@123` |
| **Administrator** | `admin@musicvault.example` | `Admin@123` |

> **Security Note**: These credentials are for the seeded academic demonstration environment only and should not be deployed as defaults in a public production release.

---

## Part 1: Customer Demonstration Workflow

1. **Login**: Navigate to `/login` and sign in with `customer@musicvault.example` / `Customer@123`.
2. **Browse Music**: On the Home page (`/`), observe Featured Music, Browse by Genre, Popular Albums, and Recently Added sections.
3. **Search & Filter**: Go to `/catalog`. Search for `"Velvet"` (debounced PostgreSQL search), then filter by Genre (e.g., `Rock` or `Pop`) and sort by Price.
4. **Play Audio Preview**: Click the purple **Play** button on any music card. Observe the persistent bottom Audio Preview Player playing the 5-second WAV preview clip from `music-previews` with seek and volume controls.
5. **Shopping Cart**: Click **Add** on a track (or open an Album page `/albums/:id` to add a full album). Open `/cart`, increase/decrease quantity (`+`/`-`), and verify the total updates via PostgreSQL `get_cart_total`. Refresh the page to verify persistence.
6. **Checkout & Order Creation**: Click **Proceed to Checkout** (`/checkout`) and click **Confirm Order & Proceed to Payment**. This runs `create_order_from_cart` atomically (DFD `0.5.1–0.5.4`).
7. **Simulated Payment**: On the Demo Payment Gateway (`/payment/:orderId`), point out the banner: **"Demo Payment Gateway — No Real Money Involved"**. Select `Simulated UPI` and click **Simulate Successful Payment**.
8. **Payment Confirmation**: Observe `/payment-success/:orderId` with the generated transaction reference `MV-SIM-...`.
9. **Music Delivery (Purchased Library)**: Click **Go to Purchased Library** (`/library`). Click **Download** on a purchased track. Explain that the `download-music` Edge Function verifies ownership + `SUCCESS` payment and generates a 120-second signed URL from the private `music-files` bucket to download the full 15-second `.wav` file.
10. **Order History**: Open `/orders` and click **Details** on an order to inspect line items and payment transactions.

---

## Part 2: Administrator Demonstration Workflow

1. **Admin Login**: Sign out and sign in as `admin@musicvault.example` / `Admin@123` (redirects to `/admin`).
2. **Dashboard Statistics**: Inspect live KPIs (Total Revenue, Customers, Music Records, Orders, Successful Payments, Pending Orders), Daily Revenue & Genre charts, Best-Selling Music, and Recent Transactions.
3. **Add New Music**: Click **+ Add Music** (`/admin/music/new`), fill in details, optionally upload cover artwork, preview clip, and full audio file, and submit.
4. **Edit / Deactivate Music**: Open `/admin/music`, click **Edit** to update a track's price, and verify the updated price immediately appears on the customer `/catalog`.
5. **Customer Management**: Open `/admin/customers` to view customer accounts and demonstrate activating/disabling a customer via `update_customer_status`.
6. **Order & Payment Monitoring**: Open `/admin/orders` and `/admin/payments` to inspect order statuses and gateway transaction logs.
7. **Sales Reports & CSV Export**: Open `/admin/reports`, view genre-wise statistics, and click **Export CSV Report** to download a real `.csv` file.

---

## Part 3: Error Handling & Security Demonstration

1. **Empty Cart Checkout**: Empty the cart (or visit `/checkout` with an empty cart) and click **Attempt Empty Checkout** → observe PostgreSQL rejection (`Shopping cart is empty`).
2. **Simulated Failed Payment**: Place an order and click **Simulate Failed Payment** → observe `/payment-failure/:orderId`, order status `PAYMENT_FAILED`, and zero entitlements granted.
3. **Unauthorized Download Rejection**: Using browser DevTools or the security script (`scripts/verify-supabase-security.ts`), call `download-music` with an unpurchased `music_id` → observe `403 Access denied`.
4. **Unauthorized Admin Access**: Log in as `customer@musicvault.example` and navigate directly to `/admin` → observe `403 — Administrator Access Required` (plus database-level RLS denial).
