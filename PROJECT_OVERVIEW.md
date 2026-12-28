# KarigorHaat — Project Overview (CSE391)

**KarigorHaat** is a full-stack multi-vendor handicraft and custom-order marketplace built to connect Bangladeshi rural artisans directly with buyers through transparent commerce, real-time custom order negotiation, and equitable commission policies.

---

## 1. Tech Stack

- **Framework & Language:** Next.js 16 (App Router), React 19, TypeScript
- **Styling & UI:** Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide Icons
- **Database & ODM:** MongoDB with Mongoose (`22` domain models under `src/model/`)
- **Authentication & RBAC:** NextAuth v4 (Credentials provider supporting Email & Bangladesh mobile variants) + route-level middleware guards (`/admin`, `/artisan`, `/buyer`, `/dashboard`)
- **Payments & Uploads:** SSLCommerz payment gateway (`init`, `success`, `fail`, `cancel`, `ipn`, `validate`, `refund`) and Cloudinary media uploads
- **OTP & Notifications:** Gmail SMTP (`nodemailer`) for Email OTP/password reset and SendMySMS.net for SMS OTP

---

## 2. Role-Based Panels & Demo Seed Accounts

Pre-verified demo users are managed idempotently via `scripts/seed-demo.ts` (`upsert` by email, all email/phone/KYC flags set to `true`):

```bash
npm run seed:demo
```

**Shared Password for all demo accounts:** `123456`

| Role | Name | Email | Phone | Panel Route | Specialization / Notes |
| --- | --- | --- | --- | --- | --- |
| **Admin** | Farjana Prome | `karigorhaatbuyer+admin@gmail.com` | `01700000000` | `/admin` | Platform moderation, KYC approval, tier verification, payouts, refunds |
| **Artisan 1** | Rafiqul Islam | `karigorhaatbuyer+artisan1@gmail.com` | `01700000003` | `/artisan` | Pottery & Terracotta (`standard` 10% tier) |
| **Artisan 2** | Shamima Akter | `karigorhaatbuyer+artisan2@gmail.com` | `01700000004` | `/artisan` | Jamdani & Handloom (`women_subsidized` 5% tier) |
| **Artisan 3** | Kamrul Hasan | `karigorhaatbuyer+artisan3@gmail.com` | `01700000005` | `/artisan` | Bamboo & Cane Craft (`standard` 10% tier) |
| **Buyer 1** | Tanvir Ahmed | `karigorhaatbuyer+buyer1@gmail.com` | `01700000001` | `/buyer` | Marketplace shopping, cart, checkout, custom orders |
| **Buyer 2** | Fariha Tasnim | `karigorhaatbuyer+buyer2@gmail.com` | `01700000002` | `/buyer` | Marketplace shopping, custom orders, chat & reviews |

---

## 3. Tiered Platform Fee Model & Women's Empowerment Grant

KarigorHaat implements a dual-tier platform commission model via `src/lib/commission.ts` (`calculatePlatformFee`) and homepage visibility (`src/components/home/FairFeeSection.tsx`):

- **Standard Artisan Tier (`"standard"`):** **10%** platform commission per completed order (**90%** net payout to the artisan), with zero listing or subscription fees.
- **Verified Women Artisan / Women-Led Collective Tier (`"women_subsidized"`):** Subsidized **5%** platform commission (**95%** net payout, with **0%** introductory fee on the first 5–10 onboarding orders), positioned under KarigorHaat's **Women's Empowerment & Heritage Preservation Grant**.

---

## 4. Verification & Anti-Misuse Controls

To ensure subsidized fees strictly benefit verified women artisans and women-led craft collectives:

1. **Schema Fields (`src/model/User.ts`):**
   - `commissionTier`: `"standard" | "women_subsidized"` (default `"standard"`)
   - `isVerifiedWomanArtisan`: `boolean` (default `false`)
   - `payoutAccountName`: registered MFS/bank account holder name
2. **Payout Identity Matching & Admin Approval:**
   - The artisan's bKash/Nagad/bank `payoutAccountName` is checked against the verified NID registration (`nidInfo`) before subsidy activation.
   - Subsidized status is granted only through Admin / Cooperative Lead approval via `PATCH /api/admin/artisans/[id]/tier` (protected by NextAuth `ADMIN` RBAC).

---

## 5. Transparent Earnings & Order Fee Breakdown

- **Order Calculation (`POST /api/orders` & `src/model/Order.ts`):** Every order records itemized fee snapshots (`grossAmount`, `appliedFeeRate`, `platformFeeAmount`, `netArtisanPayout`, alongside `totals.platformFee`).
- **Artisan Earnings Ledger (`src/app/(artisan)/artisan/earnings/page.tsx`):** Displays **Gross Price**, **Platform Fee** (labeled `"5% Women Artisan Discount"` for `women_subsidized` or `"10%"` for `standard`), and **Net Payout** per payout batch so artisans can audit every deduction before requesting disbursement.
