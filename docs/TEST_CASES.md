# Test Cases & Observed Execution Results — MusicVault (OMSMS)

This document records the automated frontend unit/component tests (`Vitest + React Testing Library`), live Supabase backend/RLS/Edge Function tests (`scripts/verify-supabase-security.ts`), and Playwright E2E test specifications (`tests/e2e/musicvault.spec.ts`).

---

## 1. Frontend Unit & Component Tests (Vitest)

Executed via: `npm test` (`vitest run`)

| Test File | Test Cases | Scope | Observed Result |
|---|---|---|---|
| `src/test/format.test.ts` | 2 tests | INR currency formatting (`₹199.00`, `₹1,249.50`), null date formatting | **PASSED** (2/2) |
| `src/test/AudioPreviewPlayer.test.tsx` | 1 test | Persistent bottom audio preview player rendering and close action | **PASSED** (1/1) |
| `src/test/ProtectedRoute.test.tsx` | 4 tests | Unauthenticated redirect, Disabled customer block, Customer blocked from AdminRoute, Active Admin allowed | **PASSED** (4/4) |
| `src/test/MusicCard.test.tsx` | 1 test | Card metadata display (title, artist, genre, INR price) and Add to Cart callback | **PASSED** (1/1) |

**Total Frontend Unit Tests**: **8 / 8 Passed**

---

## 2. Live Supabase API, RLS, RPC & Edge Function Security Tests

Executed directly against the live Supabase project (`njyklhvkobqtoxmampcy`) via `npx tsx scripts/verify-supabase-security.ts`. All unauthorized operations were attempted directly through the Supabase API.

| ID | Test Description | Expected Outcome | Observed Result |
|---|---|---|---|
| `TC-01` | Customer & Admin authentication via Supabase Auth | Valid JWT sessions issued | **PASS** |
| `TC-02` | Customer profile update via `update_customer_profile` RPC | Profile updated for active user | **PASS** |
| `TC-03` | Customer role escalation attempt (`UPDATE profiles SET role = 'ADMIN'`) | Rejected by trigger/RLS | **PASS** |
| `TC-04` | Cross-customer data access (`orders`, `purchased_music`) | Zero rows returned for other customer's ID | **PASS** |
| `TC-05` | PostgreSQL catalog search & filtering | Returns 24+ available tracks | **PASS** |
| `TC-06` | Empty cart checkout (`create_order_from_cart`) | Rejected with validation error | **PASS** |
| `TC-07` | Cart persistence & backend price calculation (`get_cart_total`) | Authoritative subtotal `₹178.00` (2 × `₹89`) | **PASS** |
| `TC-08` | Transactional order creation & idempotency replay | Single `PENDING_PAYMENT` order created; replay returns same ID | **PASS** |
| `TC-09` | Direct client RPC call to `finalize_simulated_payment` | Rejected (`REVOKE ALL` from `anon`/`authenticated`) | **PASS** |
| `TC-10` | Simulated failed payment via `process-payment` Edge Function | Payment `FAILED`, Order `PAYMENT_FAILED`, no entitlement | **PASS** |
| `TC-11` | Unauthorized download request (`download-music` for unpurchased track) | Rejected with `403` | **PASS** |
| `TC-12` | Admin attempting `admin_update_order_status` to `PAID` on unpaid order | Rejected (`Security Violation`) | **PASS** |
| `TC-13` | Simulated successful payment + duplicate payment prevention | First `SUCCESS` (`PAID`); second attempt rejected | **PASS** |
| `TC-14` | Authorized music download via `download-music` Edge Function | Signed URL issued; `GET` returns valid WAV audio bytes (`200`) | **PASS** |
| `TC-15` | Customer attempting Admin RPCs (`get_admin_dashboard_stats`) & `music` INSERT | Rejected by RBAC & RLS | **PASS** |
| `TC-16` | Admin music creation, edit, deactivation & storefront visibility | Deactivated track hidden from customer queries | **PASS** |
| `TC-17` | Disabled customer blocked from `get_cart_total` even with active JWT | Rejected (`Account is disabled`); restored after test | **PASS** |
| `TC-18` | Admin dashboard stats & sales report live aggregations | Returns live customer/music/revenue/genre aggregates | **PASS** |

**Total Live Backend Security & Integration Tests**: **18 / 18 Passed**

---

## 3. Production TypeScript & Bundle Verification

Executed via: `npm run build` (`tsc && vite build`)
- TypeScript strict check (`tsc`): **0 errors**
- Vite production bundle (`dist/`): **Built cleanly**

---

## 4. Playwright E2E Test Suite

Located at [musicvault.spec.ts](file:///d:/collage%20work/SE%20mini%20project/OMSMS/tests/e2e/musicvault.spec.ts) (configured via [playwright.config.ts](file:///d:/collage%20work/SE%20mini%20project/OMSMS/playwright.config.ts)).
Executed via `npm run test:e2e` against the live Vite dev server and live Supabase backend (`msedge` channel):
- `Public storefront displays home, catalog, search, and music details`: **PASSED**
- `Customer login, preview player, library access, and unauthorized admin rejection`: **PASSED**
- `Admin login and dashboard KPIs load from Supabase`: **PASSED**

**Total E2E Browser Tests**: **3 / 3 Passed**
