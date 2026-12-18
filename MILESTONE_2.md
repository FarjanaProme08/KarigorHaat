# KarigorHaat — Project Milestone 2 Guide

> **Platform:** KarigorHaat (Multi-Vendor Handicraft & Custom Order Marketplace)  
> **Branch:** `milestone-2`  
> **Milestone 2 Scope:** User Management (Auth & Profile), **Feature 1: Product Catalog & Cart**, and **Feature 2: Custom Order Request & Chat**. Navigation bars and sidebars isolate Milestone 2 flows by hiding unfinished Milestone 3 links (Finance/Earnings, Orders/Shipments, Support/Disputes, Coupons, Analytics).

---

## 1. User Management (Authentication, Verification & Profile)

### UI Routes
| Route | Role | Purpose |
| :--- | :--- | :--- |
| `/login` | Public | Email or Bangladesh mobile + password sign-in (`NextAuth` credentials) |
| `/signup` | Public | Buyer registration (email/mobile + password) |
| `/signup-artisan` | Public | Artisan registration (mobile, MFS account, craft categories, optional NID) |
| `/verify` | Public | Email 6-digit OTP verification |
| `/verify-phone` | Authenticated | Mobile SMS OTP verification |
| `/kyc-verification` | Artisan | National ID (NID) front/back image & number KYC submission |
| `/forgot-password` & `/reset-password` | Public | OTP-based password recovery |
| `/dashboard` | Authenticated | Role-based redirect (`/buyer`, `/artisan`, or `/admin`) |
| `/buyer/profile` & `/buyer/profile/edit` | Buyer | View & update buyer profile, address, mobile, and password |
| `/artisan/profile` & `/artisan/profile/edit` | Artisan | View & update artisan bio, display name, craft categories, and availability |
| `/admin/users`, `/admin/users/[id]`, `/admin/kyc-verification` | Admin | Manage users and approve/reject artisan KYC submissions |

### API Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/signup` | Create Buyer account (`PENDING_VERIFICATION`) and send email OTP |
| `POST` | `/api/auth/signup-artisan` | Create/upgrade Artisan account with MFS & craftsmanship metadata |
| `GET \| POST` | `/api/auth/[...nextauth]` | NextAuth session & credentials sign-in (`email` or BD `mobile` variants) |
| `POST` | `/api/auth/mobile-login` | Issue JWT token for mobile/WebSocket clients |
| `POST` | `/api/auth/verify` | Verify email OTP (`isEmailVerified = true`) |
| `POST \| PUT` | `/api/auth/phone-verify` | Send (`POST`) and verify (`PUT`) 6-digit phone OTP |
| `POST` | `/api/auth/kyc-verification` | Submit artisan NID number and front/back images |
| `POST` | `/api/auth/forgot-password` | Send password-reset OTP to email or mobile |
| `POST` | `/api/auth/reset-password` | Verify reset OTP and update `passwordHash` |
| `GET \| PATCH` | `/api/profile` | Fetch or update user profile fields, mobile, and password |

### Test Steps — User Management
1. **Buyer Registration & Login:** Open `/signup`, register a buyer with email/mobile and password, verify email OTP at `/verify` (or sign in at `/login`), and confirm redirect to `/buyer`.
2. **Artisan Registration & KYC:** Open `/signup-artisan`, register with a valid BD mobile, MFS provider (`BKASH`/`NAGAD`/`ROCKET`/`UPAY`), and at least one craft category. Submit NID details on `/kyc-verification` and confirm redirect to `/artisan`.
3. **Profile Update:** Visit `/buyer/profile/edit` or `/artisan/profile/edit`, update name/address/craft metadata, save, and reload `/buyer/profile` or `/artisan/profile` to confirm persistence via `GET /api/profile`.

---

## 2. Feature 1: Product Catalog & Shopping Cart

### UI Routes
| Route | Role | Purpose |
| :--- | :--- | :--- |
| `/products` | Public | Browse catalog with search, category, district, price range, in-stock filter, and sort |
| `/products/[productId]` | Public | View product gallery, pricing, stock status, artisan info, and add to cart |
| `/cart` | Buyer / Public | Persistent Zustand cart (`useCartStore`) with quantity updates and item removal |
| `/artisan/products` | Artisan | List artisan's own products filtered by status (`ALL`, `DRAFT`, `ACTIVE`, `INACTIVE`, `ARCHIVED`) and title |
| `/artisan/products/new` | Artisan | Create a new ready-made product listing |
| `/artisan/products/[productId]/edit` | Artisan | Edit existing product details, pricing, stock, or status |
| `/admin/products` & `/admin/categories` | Admin | Moderate products and manage product/artisan categories |

### API Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/products` | List/filter products (`status`, `category`, `district`, `search`, `minPrice`, `maxPrice`, `inStock`, `my`, `page`, `limit`) |
| `POST` | `/api/products` | Create a new product (Artisan role required, validated with `CreateProductSchema`) |
| `GET` | `/api/products/[productId]` | Fetch single product details (`ACTIVE` public; non-active restricted to owner) |
| `PATCH` | `/api/products/[productId]` | Update product owned by authenticated artisan (`UpdateProductSchema`) |
| `DELETE` | `/api/products/[productId]` | Soft-delete/archive product owned by authenticated artisan |
| `GET` | `/api/categories` | Public lookup for active categories (`?type=PRODUCT\|ARTISAN&parentId=...`) |

### Test Steps — Product Catalog & Cart
1. **Artisan Product CRUD:** Sign in as an Artisan, go to `/artisan/products/new`, create a product with `ACTIVE` status, price, and stock > 0. Confirm it appears on `/artisan/products`, edit its price/stock on `/artisan/products/[productId]/edit`, and verify the updated values persist.
2. **Catalog Search & Filters:** Open `/products`, search by keyword, filter by category, district, price range (`minPrice`/`maxPrice`), and `In Stock` toggle, and verify matching results render cleanly.
3. **Product Detail & Cart:** Open `/products/[productId]`, click **Add to Cart**, navigate to `/cart`, increment/decrement item quantity (capped at `maxQuantity`), remove an item, and confirm the navbar cart badge updates and persists across page reloads.

---

## 3. Feature 2: Custom Order Request & Chat

### UI Routes
| Route | Role | Purpose |
| :--- | :--- | :--- |
| `/artisans` | Public | Discover artisans accepting custom orders (searchable & filterable) |
| `/buyer/custom-orders` | Buyer | View custom orders by status tabs (`All`, `Pending`, `Negotiation`, `Active`, `Completed`, `Cancelled`) |
| `/buyer/custom-orders/create` | Buyer | Submit custom order request with title, description, design uploads, budget range, and delivery date |
| `/buyer/custom-orders/[orderId]` | Buyer | Inspect custom order details, review artisan proposals (accept/reject), and negotiate via chat |
| `/artisan/custom-orders` | Artisan | View targeted/broadcast custom requests and active negotiations |
| `/artisan/custom-orders/[orderId]` | Artisan | Submit price/delivery proposals, chat with buyer, and update production stages (`DESIGN_APPROVED` → `IN_PRODUCTION` → `COMPLETED`) |
| `/buyer/messages` & `/buyer/chat/new` | Buyer | Direct messaging inbox and start-conversation redirect |
| `/artisan/messages` | Artisan | Artisan messaging inbox |
| `/chat/[threadId]` | Authenticated | Standalone conversation thread view |
| `/admin/custom-orders` & `/admin/chats` | Admin | Oversight of custom orders and chat threads |

### API Endpoints
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET \| POST` | `/api/custom-orders` | List role-scoped custom orders (`GET`) or create a custom order request (`POST`, Buyer only) |
| `GET` | `/api/custom-orders/counts` | Return status counts for buyer/artisan tabs |
| `GET \| PATCH` | `/api/custom-orders/[orderId]` | Fetch order details (`GET`) or cancel / update production stage (`PATCH`) |
| `POST \| PATCH` | `/api/custom-orders/[orderId]/proposals` | Artisan submits quote proposal (`POST`); Buyer accepts/rejects proposal (`PATCH`) |
| `GET \| POST` | `/api/chat` | List user chat threads (`GET`) or get/create thread (`POST`) |
| `GET \| POST` | `/api/chat/[threadId]` | Fetch paginated thread messages (`GET`) or send message with optional attachments (`POST`) |
| `POST` | `/api/chat/[threadId]/custom-offer` | Create a custom order directly inside an active chat thread |

### Test Steps — Custom Order Request & Chat
1. **Create Custom Order Request:** Sign in as a Buyer, open `/buyer/custom-orders/create` (or click from `/artisans`), enter title, description, optional reference design upload, budget, and target artisan, then submit. Confirm redirect to `/buyer/custom-orders/[orderId]`.
2. **Artisan Proposal & Chat Negotiation:** Sign in as the targeted Artisan, open `/artisan/custom-orders`, select the request, submit a quote via the proposal form (`POST /api/custom-orders/[orderId]/proposals`), and exchange messages in the order chat or `/artisan/messages` ↔ `/buyer/messages`.
3. **Buyer Acceptance:** Return to `/buyer/custom-orders/[orderId]` as the Buyer, accept the artisan's proposal (`PATCH /api/custom-orders/[orderId]/proposals` with `action: "accept"`), and verify the order moves to `ACTIVE` status with the accepted artisan assigned.
