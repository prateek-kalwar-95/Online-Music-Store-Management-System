# MusicVault — Online Music Store Management System (OMSMS)

A full-stack, database-driven digital music marketplace built for the B.Tech CSE Software Engineering project using **React, TypeScript, Vite, Tailwind CSS**, and **Supabase** (PostgreSQL, Auth, Storage, RPC, and Edge Functions).

---

## Key Features & SRS Module Mapping

| Module | DFD Process | Capabilities |
|---|---|---|
| **0.1 User Management** | `0.1` | Supabase Auth registration/login/password reset, `CUSTOMER` & `ADMIN` RBAC, profile editing & avatar upload, admin account activation/disablement |
| **0.2 Music Catalog** | `0.2` | Admin CRUD for songs, artists, albums, and genres; artwork, preview & private master audio uploads; deactivation preserving historical orders |
| **0.3 Search & Browse** | `0.3` | Debounced PostgreSQL search (song, artist, album), genre & price filtering, sorting, pagination, persistent audio preview player |
| **0.4 Shopping Cart** | `0.4` | Persistent PostgreSQL cart, quantity updates, duplicate prevention, authoritative backend price totals |
| **0.5 Order Management** | `0.5.1–0.5.5` | Atomic `create_order_from_cart` RPC with idempotency keys, order validation, snapshot pricing, order history & cancellation |
| **0.6 Payment Processing** | `0.6` | **Demo Payment Gateway — No Real Money Involved** via `process-payment` Edge Function & restricted `finalize_simulated_payment` RPC |
| **0.7 Music Delivery** | `0.7` | Private `music-files` bucket, purchased music library, short-lived signed URLs via `download-music` Edge Function |
| **0.8 Admin Management** | `0.8` | Live KPI dashboard, Recharts revenue & genre analytics, customer/order/payment management, CSV report export |

> **Stack Note**: Per updated project requirements, the implementation uses React + Supabase instead of the Java/MySQL stack referenced in the legacy SPMP template, while strictly fulfilling all SRS v1.1 functional and DFD requirements.

---

## Project Structure

```text
OMSMS/
├── src/
│   ├── components/       # UI primitives, MusicCard, AudioPreviewPlayer, CustomerLayout, AdminLayout
│   ├── hooks/            # useCart, useDebounce
│   ├── lib/              # Supabase client & cn utility
│   ├── pages/            # auth/, customer/, admin/ pages
│   ├── routes/           # ProtectedCustomerRoute & ProtectedAdminRoute
│   ├── services/         # Supabase Data API, RPC, and Edge Function wrappers
│   ├── stores/           # Zustand authStore & playerStore
│   ├── test/             # Vitest + React Testing Library unit tests
│   ├── types/            # TypeScript database interfaces
│   └── utils/            # INR formatting, storage URLs, CSV export
├── supabase/
│   ├── migrations/       # Schema, RLS policies, triggers, RPC functions, storage buckets
│   ├── functions/        # process-payment & download-music Edge Functions
│   ├── seed.sql          # Baseline genres seed
│   └── config.toml       # Supabase CLI configuration
├── scripts/
│   ├── seed-demo-data.ts          # Generates PNG covers, WAV audio, demo users & sample orders
│   └── verify-supabase-security.ts # 18-point live Supabase API & RLS verification suite
├── tests/e2e/            # Playwright E2E specification
├── docs/                 # DATABASE_DESIGN, API_DOCUMENTATION, RTM, TEST_CASES, DEMONSTRATION_GUIDE
├── .env.example
├── vercel.json           # SPA routing rewrite for Vercel
└── package.json
```

---

## Local Setup & Supabase Deployment

### 1. Environment Variables
Copy `.env.example` to `.env` and fill in your Supabase project URL and public anon/publishable key:
```env
VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<your-anon-or-publishable-key>
```
> **Never expose `SUPABASE_SERVICE_ROLE_KEY` in the frontend or commit `.env` to GitHub.**

### 2. Install Frontend Dependencies
```bash
npm install
```

### 3. Apply Database Migrations & Deploy Edge Functions
Link your Supabase project and push all migrations + Edge Functions:
```bash
supabase link --project-ref <your-project-ref>
supabase db push
supabase functions deploy process-payment --no-verify-jwt
supabase functions deploy download-music --no-verify-jwt
```

### 4. Configure Supabase Auth Redirect URLs
In Supabase Dashboard → **Authentication → URL Configuration**:
- Set **Site URL** to your local or Vercel URL (e.g., `http://localhost:5173` or `https://musicvault.vercel.app`)
- Add Redirect URLs: `http://localhost:5173/**` and `https://<your-vercel-domain>/**`

### 5. Seed Demonstration Data & Audio Assets
Provide `SUPABASE_SERVICE_ROLE_KEY` in your shell environment (never in `.env` frontend vars) and run:
```bash
npx tsx scripts/seed-demo-data.ts
```

### 6. Run Frontend Locally
```bash
npm run dev
```

### 7. Run Automated Tests & Verification
```bash
npm test                                    # Vitest unit/component tests
npm run build                               # TypeScript check + Vite production build
npx tsx scripts/verify-supabase-security.ts # Live Supabase RLS/RPC/Edge Function security tests
```

### 8. Deploy to Vercel
1. Push repository to GitHub (`.env` is gitignored).
2. Import project in Vercel (Framework: **Vite**).
3. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel Environment Variables.
4. `vercel.json` is pre-configured to rewrite all SPA nested routes to `/index.html`.
