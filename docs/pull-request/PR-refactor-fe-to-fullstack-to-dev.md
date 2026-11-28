# Pull Request: `refactor/fe-to-fullstack` ke `dev`

## Identifier & Metadata

- **Judul PR:** `feat(fullstack): migrasi backend fullstack, Midtrans, dashboard admin, dan audit produksi`
- **Branch Sumber → Branch Target:** `refactor/fe-to-fullstack` → `dev`
- **Ringkasan Statistik Perubahan:** `531 files changed, 58389 insertions(+), 4198 deletions(-)` (dibandingkan `origin/dev`)

---

## Ringkasan Perubahan

PR ini menyelesaikan migrasi PanganTani dari aplikasi front-end berbasis mock ke arsitektur **fullstack Next.js 16 + Drizzle PostgreSQL + Neon Auth + Cloudflare R2 + Midtrans Snap** beserta penyelarasan komponen UI ke shadcn/Base UI. Seluruh alur inti pembeli, petani, dan admin operasional kini berjalan penuh di atas API same-origin yang tervalidasi Zod, transaksi database atomik, dan proteksi sesi/RBAC di server.

Selain fitur fungsional, PR ini mencakup rangkaian perbaikan hasil **audit pre-production** (keamanan, performa query, migrasi database, observability, dan stabilitas SSR Cache Components), termasuk penegakan batas panjang file maksimal 500 baris pada kode aplikasi serta layout error mandiri (`ErrorPageShell`) untuk semua kondisi error dan akses ditolak.

---

## Rincian Pembahasan

### 1. Database, Migrasi Drizzle, & Seed Modular

- Menambahkan skema PostgreSQL di `src/lib/db/schema/` untuk seluruh entitas inti, termasuk `payment_attempts`, `payment_events`, dan `refunds` beserta enum terkait (`payment_attempt_status`, `refund_status`, `refund_method`).
- Melengkapi migrasi `drizzle/0000`–`0005` (`0005_midtrans_snap_attempt_tokens.sql`) dengan DDL idempoten agar siap dijalankan pada database produksi bersih maupun staging.
- Memodularisasi `src/lib/db/seed/` (`catalog`, `engagement`, `ids`, `orders`, `reference-and-users`, `support`, `run-all`) beserta pengujian `seed.test.mjs`.

### 2. Autentikasi, Sesi, Onboarding Petani 6 Langkah, & RBAC

- Integrasi Neon Auth melalui `src/app/api/auth/[...path]/route.ts`, `/api/auth/me`, dan `/api/auth/register-farmer` dengan sinkronisasi cookie sesi (`session-cookies-server.ts`), verifikasi email OTP, serta upgrade akun pembeli ke petani.
- Penegakan RBAC pada proxy (`src/proxy.ts`) dan route handler (`requireSession`, `requireRole`, `requirePermission` di `src/lib/server/http/auth-guard.ts`).
- Mendukung resume onboarding petani 6 langkah beserta pemulihan draft lokal (`use-farmer-onboarding-store.ts`, `use-farmer-onboarding-draft.ts`) dan halaman revisi verifikasi petani.

### 3. Pembayaran Midtrans Snap, Webhook, Sinkronisasi, & Auto-Expire

- Integrasi transaksi Midtrans Snap (`POST /api/orders/[id]/payment/session`), sinkronisasi status (`POST /api/orders/[id]/payment/sync`), dan webhook (`POST /api/webhooks/midtrans`) dengan verifikasi signature SHA-512 `timingSafeEqual`.
- Pengetatan validasi nominal (`isMidtransAmountValid` menolak nominal `0` pada status `paid`), fail-closed `ApiError(503)` di production bila `MIDTRANS_SERVER_KEY` belum dikonfigurasi, timeout `AbortSignal.timeout(10_000)`, serta pembatalan transaksi Midtrans setelah transaksi DB `orders-expire.service.ts` selesai.
- Pembaruan CSP di `next.config.ts` untuk origin Midtrans Snap dan penambahan komponen checkout/pembayaran (`midtrans-payment-trigger.tsx`, `payment-countdown.tsx`, `payment-receipt.tsx`, `payment-recovery-card.tsx`, `payment-status-card.tsx`, `price-change-dialog.tsx`).

### 4. Penyimpanan Berkas R2 + Fallback Lokal & Anti-IDOR

- Dukungan upload ke Cloudflare R2 (`presign` + signed private URL) dengan fallback lokal terotorisasi di mode development (`/api/uploads/[key]`).
- Penegakan `assertOwnedObjectKey` (`src/lib/server/storage/upload-key.ts`) untuk mencegah IDOR dan path traversal pada berkas identitas petani, foto kebun, dan bukti pembayaran, serta header `Cache-Control: private, no-store` pada redirect berkas privat.

### 5. Dashboard Petani & Dashboard Operasional Admin

- Penambahan layanan modular admin (`src/lib/server/admin/*`) dan endpoint `/api/admin/{overview,farmers,offers,orders,payments,complaints,refunds,stats,users,audit-logs}` beserta unit test DTO.
- Halaman operasional admin baru: `/dashboard/admin/{pesanan,pembayaran,pengaduan,audit-log,verifikasi}` lengkap dengan rekonsiliasi gateway Midtrans, manajemen refund, adjustment peran pengguna (dengan guard anti-self-demotion), serta ekspor CSV aman dari formula injection (`escapeCsvCell`).
- Optimasi query admin dengan paginasi, agregasi SQL `GROUP BY`, `COUNT(*) + LIMIT 5` untuk pratinjau statistik, dan pemindahan `emitNotifications` refund ke luar transaksi dengan tujuan `/akun/pengaduan`.

### 6. UI shadcn, Peta Leaflet, Error Layout Mandiri, & SSR Cache Components

- Migrasi komponen katalog, pencarian, checkout, akun, toko petani, papan kebutuhan, dan `DatePickerField` ke komponen shadcn/Base UI.
- Penambahan utilitas tile Leaflet + deteksi status offline (`src/lib/maps/`).
- Penyeragaman halaman error dan akses ditolak (`/dashboard/akses-ditolak`, `role-gate.tsx`, serta penghapusan nested `not-found.tsx` profil petani) agar selalu menggunakan `ErrorPageShell` mandiri tanpa sidebar/header induk.
- Penambahan `DynamicSuspenseContent` (`await connection()`) untuk mencegah React 19 `$RX("B:0","")` Suspense bailout pada halaman dengan `useSearchParams()` dan `HANGING_PROMISE_REJECTION` pada `/akun` di mode `cacheComponents: true`.
- Penyelarasan respons API `/api/farmers/[farmerId]` dan `/api/farmers/[farmerId]/reviews` dengan `FarmerStoreProfileSchema` dan `FarmerReviewsResponseSchema`.

### 7. Observability & Batas Ukuran File

- Penambahan redaksi field sensitif Midtrans di `src/lib/logger.ts`, propagasi `x-request-id` (`getRequestId`), serta log terstruktur pada alur webhook, sesi pembayaran, rekonsiliasi, dan refund.
- Pemecahan 5 file aplikasi yang melebihi 500 baris (`payments.service.ts`, `global-header.tsx`, `catalog-filter-sheet.tsx`, `checkout-reservation-form.tsx`, `order-detail-view.tsx`) agar seluruh file aplikasi berada di bawah batas 500 baris.

---

## Catatan Verifikasi

- `bun install --frozen-lockfile`: Lulus (665 installs across 814 packages, no changes).
- `bun run lint` (Oxlint): **0 warnings, 0 errors**.
- `bun run format:check` (Prettier): Lulus (seluruh file sesuai gaya Prettier).
- `bun run next typegen && bun run tsc --noEmit`: Lulus (**0 errors**).
- `bun run test`: **312 pass, 0 fail** (80 file, 1.693 assertions).
- `bun run build`: Lulus pada Next.js 16.4.6 (Turbopack + Cache Components).
- `bash scripts/smoke.sh`: Lulus (`Smoke test passed for http://127.0.0.1:3100/`).
