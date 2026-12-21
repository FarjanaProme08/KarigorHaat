# KarigorHaat — Project Milestone 3 (Full Platform)

> **Platform:** KarigorHaat (Multi-Vendor Handicraft & Custom Order Marketplace)  
> **Branch:** `main`  
> **Tech Stack:** Next.js 16 (App Router), TypeScript, Tailwind CSS, MongoDB/Mongoose, NextAuth, SSLCommerz, Cloudinary, Zustand

---

## 1. Complete Feature Set (Milestones 1–3)

### Milestone 1 — Architecture, Database & Wireframes
- 22 MongoDB/Mongoose collections in `src/model/` (`User`, `Portfolio`, `PortfolioWork`, `Category`, `Product`, `Gig`, `Order`, `CustomOrder`, `Payment`, `Shipment`, `Payout`, `Coupon`, `Review`, `ChatThread`, `ChatMessage`, `SupportTicket`, `Notification`, `FraudAlert`, `ContentBlock`, `UserInteraction`, `SystemSetting`, `OTP`).
- ER & wireframe documentation in `MILESTONE_1.md` and `docs/diagrams/`.

### Milestone 2 — User Management, Product Catalog & Custom Order Chat
- **User Management & Auth:** Email/mobile registration (`BUYER`, `ARTISAN`), NextAuth credentials login (including Bangladesh phone variants), email/phone OTP verification, password reset, artisan NID KYC upload/verification, and role-based dashboards (`/buyer`, `/artisan`, `/admin`).
- **Product Catalog & Cart:** Ready-made product CRUD for artisans, multi-filter marketplace search (category, district, price range, stock status), persistent Zustand shopping cart (`/cart`), and recommendations.
- **Custom Orders, Gigs, Portfolios & Chat:** Artisan discovery (`/artisans`), services/gigs marketplace (`/gigs`), public artisan portfolios (`/[slug]`, `/portfolio/[slug]`), custom order requests with design uploads, artisan quote proposals, production stage tracking, and real-time/REST chat threads.

### Milestone 3 — Checkout, SSLCommerz Payments, Order Fulfillment, Payouts & Admin Moderation
- **Checkout & SSLCommerz Gateway:** Order placement (`COD` and `ONLINE`), coupon validation, inventory reservation/conversion (`src/lib/inventory.service.ts`), SSLCommerz session initialization (`/api/payment/init`), signature-verified `success` / `fail` / `cancel` / `ipn` callbacks, and printable order invoices.
- **Order Tracking & Fulfillment:** Buyer order history & cancellation (`/buyer/orders`, `/buyer/orders/[id]`), artisan fulfillment & courier shipment creation (`/artisan/orders`, `/artisan/orders/[id]`, `/artisan/inventory`, `/artisan/coupons`), and admin delivery confirmation (`/api/orders/[id]/deliver`) + shipment tracking (`/admin/shipments`).
- **Seller Earnings & Payouts:** Automatic 10% platform commission ledger on delivered paid orders, artisan payout requests (`/artisan/earnings`), admin payout approval/disbursement (`/admin/payouts`), and printable payout invoices (`/api/payouts/[id]/invoice`).
- **Support Disputes, Refunds & Moderation:** Buyer/artisan support tickets with chat threads (`/buyer/support`, `/artisan/support`, `/admin/support-tickets`), SSLCommerz refund endpoint (`POST /api/payment/refund`, `GET /api/payment/refund-status`), fraud alert review (`/admin/fraud-alerts`), review moderation (`/admin/reviews`), KYC verification (`/admin/kyc-verification`), analytics/sales reports (`/admin/sales-reports`, `/admin/analytics/*`), CMS blocks (`/admin/content-management`), and system settings (`/admin/settings`).

---

## 2. Key UI Routes & API Endpoints

| Domain | Key UI Routes | Key API Endpoints |
| :--- | :--- | :--- |
| **Auth & Profile** | `/login`, `/signup`, `/signup-artisan`, `/verify`, `/verify-phone`, `/kyc-verification`, `/forgot-password`, `/reset-password`, `/buyer/profile`, `/artisan/profile` | `/api/auth/[...nextauth]`, `/api/auth/signup`, `/api/auth/signup-artisan`, `/api/auth/verify`, `/api/auth/phone-verify`, `/api/auth/kyc-verification`, `/api/auth/forgot-password`, `/api/auth/reset-password`, `/api/profile`, `/api/profile/artisan` |
| **Catalog, Inventory & Coupons** | `/products`, `/products/[productId]`, `/cart`, `/artisan/products`, `/artisan/inventory`, `/artisan/coupons`, `/admin/products`, `/admin/categories`, `/admin/coupons` | `/api/products`, `/api/products/[productId]`, `/api/categories`, `/api/coupons`, `/api/coupons/[id]`, `/api/coupons/validate`, `/api/recommendations` |
| **Artisans, Gigs & Custom Orders** | `/artisans`, `/gigs`, `/gigs/[id]`, `/portfolio`, `/[slug]/portfolio`, `/buyer/custom-orders`, `/artisan/custom-orders`, `/artisan/gigs`, `/buyer/messages`, `/artisan/messages`, `/chat/[threadId]` | `/api/artisans`, `/api/gigs`, `/api/gigs/[id]`, `/api/portfolio`, `/api/custom-orders`, `/api/custom-orders/[orderId]`, `/api/custom-orders/[orderId]/proposals`, `/api/chat`, `/api/chat/[threadId]` |
| **Checkout, Orders & SSLCommerz** | `/checkout`, `/checkout/success`, `/checkout/payment-success`, `/checkout/payment-failure`, `/checkout/payment-cancelled`, `/buyer/orders`, `/buyer/orders/[id]`, `/artisan/orders`, `/artisan/orders/[id]`, `/admin/orders`, `/admin/payments`, `/admin/shipments` | `/api/orders`, `/api/orders/[id]`, `/api/orders/[id]/ship`, `/api/orders/[id]/deliver`, `/api/orders/[id]/cancel`, `/api/orders/[id]/status`, `/api/orders/[id]/invoice`, `/api/payment/init`, `/api/payment/success`, `/api/payment/fail`, `/api/payment/cancel`, `/api/payment/ipn`, `/api/payment/validate`, `/api/payment/refund`, `/api/payment/refund-status` |
| **Payouts, Support & Admin** | `/artisan/earnings`, `/artisan/reviews`, `/buyer/support`, `/artisan/support`, `/admin`, `/admin/users`, `/admin/kyc-verification`, `/admin/payouts`, `/admin/sales-reports`, `/admin/support-tickets`, `/admin/reviews`, `/admin/fraud-alerts`, `/admin/content-management`, `/admin/settings` | `/api/payouts`, `/api/payouts/[id]/invoice`, `/api/support/tickets`, `/api/support/tickets/[ticketId]`, `/api/reviews`, `/api/admin/stats`, `/api/admin/orders/stats`, `/api/admin/orders/export`, `/api/admin/payments`, `/api/admin/shipments`, `/api/admin/kyc`, `/api/admin/users`, `/api/admin/reviews`, `/api/admin/fraud-alerts`, `/api/admin/support-tickets`, `/api/admin/settings` |

---

## 3. Test Accounts & Verification Steps

### Creating / Seeding Test Users
- **Buyer:** Register via `/signup` (email or Bangladesh mobile + password) and verify via `/verify` (or update `isEmailVerified` in MongoDB for local testing).
- **Artisan:** Register via `/signup-artisan` with a Bangladesh mobile (`01XXXXXXXXX`), MFS provider (`BKASH` / `NAGAD` / `ROCKET` / `UPAY`), and craft categories, then submit NID on `/kyc-verification` and approve via `/admin/kyc-verification`.
- **Admin:** Grant `"ADMIN"` in `user.roles` in MongoDB for an existing account to access `/admin/*` moderation, delivery confirmation, payouts, and refunds.
- **Content/Categories Seed:** Authenticated admins can trigger `POST /api/seed` and `POST /api/seed/categories` to populate homepage content blocks and craft categories.

### Automated Tests & End-to-End Flow Checks
1. **Run automated test suite:**
   ```bash
   npm test
   ```
   Verifies order creation (`COD` & `ONLINE`), SSLCommerz payment initialization & HTTPS enforcement, signature verification, sandbox fallback callbacks, and admin-only refund security checks (59/59 tests across 8 suites).
2. **Checkout & SSLCommerz:** Add a product on `/products` -> `/cart` -> `/checkout`, submit an `ONLINE` order (`POST /api/orders`), initialize SSLCommerz (`POST /api/payment/init`), and verify redirect back to `/checkout/payment-success`.
3. **Order Lifecycle & Payout Ledger:** Sign in as Artisan -> `/artisan/orders/[id]` -> ship order (`POST /api/orders/[id]/ship`); sign in as Admin -> `/admin/orders` -> confirm delivery (`POST /api/orders/[id]/deliver`) to generate the 90%/10% artisan payout entry -> verify on `/artisan/earnings` and `/admin/payouts` (including printable invoice).
4. **Support Disputes & Refunds:** Submit a ticket on `/buyer/support` (`POST /api/support/tickets`), reply/resolve on `/admin/support-tickets`, and test admin refund execution via `POST /api/payment/refund`.

---

## 4. Deployment Instructions (Vercel)

1. **Configure Environment Variables** in your hosting dashboard (`.env.local` for local dev):
   - **Database & Auth:** `MONGODB_URI`, `NEXTAUTH_SECRET`, `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SITE_URL`
   - **SSLCommerz:** `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASS`, `SSLCOMMERZ_IS_SANDBOX` (`"true"` for sandbox, `"false"` with HTTPS `NEXT_PUBLIC_APP_URL` for production)
   - **Cloudinary Media Uploads:** `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (or `CLOUDINARY_URL`)
   - **Email / SMS / Realtime (optional):** `GMAIL_USER`, `GMAIL_PASS`, `ADMIN_EMAIL`, `SMS_API_URL`, `SMS_API_KEY`, `SMS_API_USER`, `NEXT_PUBLIC_WS_URL`
2. **Build & Deploy:**
   ```bash
   npm install
   npx tsc --noEmit
   npm test
   npm run build
   ```
   Connect the `main` branch of `KarigorHaat` to Vercel with framework preset **Next.js** and deploy.
