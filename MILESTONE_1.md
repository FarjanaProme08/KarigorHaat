# KarigorHaat — Project Milestone 1 Deliverables

> **Platform:** KarigorHaat (Empowering Rural Artisans Through E-Commerce & Custom Craft Freelancing)  
> **Scope:** Complete MongoDB/Mongoose Database Schema (`src/model/`) and Low-Fidelity UI Wireframes & Navigation Flows (`src/app/`)

---

## 1. Database Schema Diagram (MongoDB Collections & Mongoose Models)

All **22 MongoDB collections** defined across `src/model/` are modeled below, including shared subdocuments from `src/model/shared.ts` (`Money`, `Address`, `ImageAsset`, `FileAsset`, `NidInfo`, `MfsAccount`, `TwoFactorSettings`).

### 1.1 Complete Mermaid ER Diagram

```mermaid
erDiagram
    USER ||--o| PORTFOLIO : "owns (artisan)"
    PORTFOLIO ||--o{ PORTFOLIO_WORK : "showcases"
    USER ||--o{ PORTFOLIO_WORK : "creates"
    USER ||--o{ PRODUCT : "lists (artisan)"
    USER ||--o{ GIG : "offers (artisan)"
    CATEGORY ||--o{ CATEGORY : "parent-child"
    CATEGORY ||--o{ GIG : "categorizes"
    USER ||--o{ ORDER : "places (buyerId)"
    PRODUCT ||--o{ ORDER : "ordered in (items)"
    COUPON ||--o{ ORDER : "applied to"
    USER ||--o{ COUPON : "creates (ARTISAN scope)"
    ORDER ||--o{ PAYMENT : "settled via"
    ORDER ||--o{ SHIPMENT : "tracked via"
    USER ||--o{ PAYOUT : "receives (artisanId)"
    ORDER ||--o{ PAYOUT : "settled in"
    USER ||--o{ CUSTOM_ORDER : "requests (buyerId)"
    USER ||--o{ CUSTOM_ORDER : "fulfills (activeArtisanId)"
    PRODUCT ||--o{ CUSTOM_ORDER : "referenced by"
    GIG ||--o{ CUSTOM_ORDER : "originates from"
    CUSTOM_ORDER ||--o| ORDER : "converts to (orderId)"
    CUSTOM_ORDER ||--o{ CHAT_THREAD : "negotiates in"
    ORDER ||--o{ CHAT_THREAD : "discusses"
    PRODUCT ||--o{ CHAT_THREAD : "inquires about"
    SUPPORT_TICKET ||--o| CHAT_THREAD : "resolved in"
    CHAT_THREAD ||--o{ CHAT_MESSAGE : "contains"
    USER ||--o{ CHAT_MESSAGE : "sends"
    USER ||--o{ REVIEW : "writes (reviewerId)"
    ORDER ||--o{ REVIEW : "verified by"
    CUSTOM_ORDER ||--o| REVIEW : "reviewed via"
    USER ||--o{ NOTIFICATION : "receives"
    ORDER ||--o{ NOTIFICATION : "triggers"
    PAYOUT ||--o{ NOTIFICATION : "triggers"
    USER ||--o{ SUPPORT_TICKET : "opens / assigned"
    ORDER ||--o{ SUPPORT_TICKET : "relates to"
    CUSTOM_ORDER ||--o{ SUPPORT_TICKET : "relates to"
    ORDER ||--o{ FRAUD_ALERT : "flagged as (ORDER)"
    PAYMENT ||--o{ FRAUD_ALERT : "flagged as (PAYMENT)"
    USER ||--o{ FRAUD_ALERT : "investigates (assignedToId)"
    USER ||--o{ USER_INTERACTION : "tracks behavior"

    USER {
        ObjectId _id PK
        string firstName "required"
        string lastName "required"
        string email UK "sparse, lowercase"
        string mobile UK "sparse"
        string passwordHash "optional (OAuth/credentials)"
        array roles "BUYER, ARTISAN, ADMIN, COURIER_PARTNER, SUPPORT_AGENT"
        string status "PENDING_VERIFICATION, ACTIVE, SUSPENDED, DELETED"
        object profile "avatar, bio, languages, primaryAddress, addresses[], socialLinks"
        object artisanMetadata "displayName, craftsmanshipCategories[], isCustomOrderAvailable, availabilityStatus, portfolioId FK"
        object nidInfo "nidNumber, frontImage, backImage, verificationStatus (KYC)"
        array mfsAccounts "provider (BKASH|NAGAD|ROCKET|UPAY), accountNumberMasked, verificationStatus"
        object twoFactor "isEnabled, phoneNumber, lastOtpSentAt, lastOtpExpiresAt"
        boolean isEmailVerified
        boolean isMobileVerified
        boolean isBlocked
        date lastSeen
        date createdAt
        date updatedAt
    }

    PORTFOLIO {
        ObjectId _id PK
        ObjectId artisan FK "unique -> User"
        string slug UK "public URL slug"
        string title
        string summary
        object bio "en, bn"
        string metaTitle
        string metaDescription
        object heroImage "ImageAsset"
        array items "PortfolioItem[]"
        array skills "string[]"
        boolean isPublic
        number averageRating
        number reviewCount
        object ratingDistribution "1..5 star counts"
        number viewCount
        number clickCount
    }

    PORTFOLIO_WORK {
        ObjectId _id PK
        ObjectId portfolio FK "-> Portfolio"
        ObjectId artisan FK "-> User"
        object title "en, bn"
        object description "en, bn"
        array images "ImageAsset[]"
        string category
        boolean isPublished
        number displayOrder
    }

    CATEGORY {
        ObjectId _id PK
        string name "required"
        string slug "unique per type+parent"
        string type "PRODUCT, ARTISAN, TSHIRT, STORE, GIG"
        ObjectId parent FK "nullable self-ref -> Category"
        string description
        string icon
        object image "ImageAsset"
        string pattern
        boolean isActive
        number sortOrder
        ObjectId createdBy FK "-> User"
    }

    PRODUCT {
        ObjectId _id PK
        ObjectId artisan FK "-> User"
        string type "READY_MADE, CUSTOM"
        string title "full-text indexed"
        string description "full-text indexed"
        string category "indexed"
        string subcategory "indexed"
        array tags "string[]"
        string language "BN, EN, BN_EN"
        object price "Money {amount, currency}"
        number stockQuantity "available"
        number reservedQuantity "in open orders"
        number soldQuantity "total sold"
        boolean manageStock
        array images "ImageAsset[]"
        string status "DRAFT, ACTIVE, INACTIVE, ARCHIVED"
        boolean isCustomOrderEnabled
        boolean isDeleted
        object location "district, city"
        number averageRating
        number reviewCount
        object attributes "Mixed (size, color, material)"
    }

    GIG {
        ObjectId _id PK
        ObjectId artisan FK "-> User"
        string title "required"
        string slug "unique per artisan"
        string description "required"
        ObjectId category FK "-> Category"
        array subcategories FK "ObjectId[] -> Category"
        array tags "string[]"
        object priceRange "min Money, max Money"
        number deliveryDays
        array requirements "GigRequirement[]"
        array faqs "GigFAQ[]"
        array images "ImageAsset[]"
        string videoUrl
        string seoTitle
        string seoDescription
        array seoKeywords "string[]"
        number impressionCount
        number clickCount
        number contactCount
        number ordersInQueue
        number completedOrders
        number averageRating
        number reviewCount
        number qualityScore "0-100 computed pre-save"
        string status "DRAFT, PENDING_REVIEW, PUBLISHED, PAUSED, BANNED"
        string adminNote
        boolean isFeatured
    }

    ORDER {
        ObjectId _id PK
        string code UK "e.g. KH-241213-000001"
        ObjectId buyerId FK "-> User"
        string buyerName
        string buyerPhone
        array items "OrderItem[] (productId, artisanId, unitPrice, quantity, subtotal)"
        string status "PENDING, PROCESSING, SHIPPED, DELIVERED, CANCELED"
        array statusHistory "OrderStatusHistory[]"
        string paymentMethod "COD, ONLINE"
        string paymentStatus "PENDING, PAID, FAILED, REFUNDED"
        object totals "itemsTotal, shippingFee, platformFee, discount, grandTotal"
        object shippingAddress "Address"
        array paymentIds FK "ObjectId[] -> Payment"
        array shipmentIds FK "ObjectId[] -> Shipment"
        array artisanPayouts "ArtisanPayoutSummary[]"
        ObjectId customOrderId FK "-> CustomOrder"
        ObjectId couponId FK "-> Coupon"
        string couponCode
        boolean isDeleted
    }

    PAYMENT {
        ObjectId _id PK
        string type "ORDER_PAYMENT, ARTISAN_PAYOUT"
        string status "PENDING, PROCESSING, PAID, FAILED, REFUNDED"
        object amount "Money"
        ObjectId payerId FK "-> User"
        ObjectId payeeId FK "-> User"
        ObjectId orderId FK "-> Order"
        string gateway "BKASH, NAGAD, SSLCOMMERZ, STRIPE, PAYPAL, MANUAL"
        string gatewayPaymentId
        string gatewaySessionId
        object gatewayRawPayload "Mixed"
        string mfsProvider "BKASH, NAGAD, ROCKET, UPAY, OTHER"
        string mfsPhoneNumber
        boolean isRefund
        ObjectId refundedPaymentId FK "-> Payment"
    }

    PAYOUT {
        ObjectId _id PK
        ObjectId artisanId FK "-> User"
        array orders "IPayoutOrder[] (orderId, orderCode, orderTotal, platformFee, artisanEarning)"
        object totalEarnings "Money"
        object totalPlatformFee "Money"
        object netAmount "Money"
        string status "PENDING, REQUESTED, PROCESSING, COMPLETED, REJECTED"
        date requestedAt
        date processedAt
        date completedAt
        string adminNote
        string transactionRef
    }

    SHIPMENT {
        ObjectId _id PK
        ObjectId orderId FK "-> Order"
        ObjectId artisanId FK "-> User"
        string courierName "Sundarban, RedX, etc."
        string trackingNumber
        string trackingUrl
        string status "CREATED, IN_TRANSIT, DELIVERED, RETURNED, LOST, CANCELLED"
        array statusHistory "ShipmentStatusHistoryItem[]"
        date estimatedDeliveryAt
        date deliveredAt
        object meta "Mixed courier payload"
    }

    CUSTOM_ORDER {
        ObjectId _id PK
        ObjectId buyerId FK "-> User"
        boolean isBroadcast
        array targetArtisanIds FK "ObjectId[] -> User"
        string title
        string description
        string referenceCategory
        ObjectId referenceProductId FK "-> Product"
        ObjectId referenceGigId FK "-> Gig"
        string sourceType "GIG, PRODUCT, DIRECT"
        array gigRequirementAnswers "GigRequirementAnswer[]"
        object customization "textDescription, designFiles[], designState, snapshotUrl, aiConversation[], preview3D"
        object budgetMin "Money"
        object budgetMax "Money"
        date desiredDeliveryAt
        string status "DRAFT, WAITING_FOR_QUOTES, NEGOTIATION, ACTIVE, IN_PROGRESS, DELIVERED, REVISION_REQUESTED, COMPLETED, CANCELLED, DISPUTED"
        array proposals "CustomOrderProposal[]"
        ObjectId selectedProposalId
        ObjectId activeArtisanId FK "-> User"
        array milestones "CustomOrderMilestone[]"
        array deliveries "CustomOrderDelivery[]"
        array revisions "CustomOrderRevision[]"
        number revisionsUsed
        string productionStage "DESIGN_REVIEW, DESIGN_APPROVED, IN_PRODUCTION, COMPLETED"
        array productionStageHistory
        ObjectId orderId FK "-> Order"
        ObjectId reviewId FK "-> Review"
        array negotiationThreadIds FK "ObjectId[] -> ChatThread"
    }

    CHAT_THREAD {
        ObjectId _id PK
        string type "CUSTOM_ORDER_NEGOTIATION, SUPPORT_TICKET, ORDER, GENERAL"
        array participantIds FK "ObjectId[] -> User"
        ObjectId customOrderId FK "-> CustomOrder"
        ObjectId supportTicketId FK "-> SupportTicket"
        ObjectId orderId FK "-> Order"
        ObjectId productId FK "-> Product"
        date lastMessageAt
        map lastReadAt "userId -> Date"
        boolean isClosed
    }

    CHAT_MESSAGE {
        ObjectId _id PK
        ObjectId threadId FK "-> ChatThread"
        ObjectId senderId FK "-> User"
        string content
        array attachments "FileAsset[]"
        boolean isSystem
        date createdAt
    }

    REVIEW {
        ObjectId _id PK
        ObjectId reviewerId FK "-> User"
        string subjectType "PRODUCT, CUSTOM_ORDER, ARTISAN, GIG"
        ObjectId subjectId "polymorphic ref"
        ObjectId orderId FK "-> Order"
        ObjectId customOrderId FK "-> CustomOrder"
        number rating "1..5"
        object title "en, bn"
        object comment "en, bn"
        array photos "ImageAsset[]"
        boolean isPublic
        boolean isCustomOrderReview
        string customOrderTitle
    }

    COUPON {
        ObjectId _id PK
        string code UK "uppercase"
        string type "PERCENTAGE, FIXED"
        number value
        number minOrderAmount
        number maxDiscount
        date validFrom
        date validUntil
        number usageLimit
        number usedCount
        number perUserLimit
        string scope "PLATFORM, ARTISAN"
        ObjectId artisanId FK "-> User"
        string costBearer "PLATFORM, SELLER"
        array applicableCategories
        array applicableProducts FK "ObjectId[] -> Product"
        boolean isActive
        string description
        array usedBy "CouponUsageEntry[]"
        boolean isDeleted
    }

    NOTIFICATION {
        ObjectId _id PK
        ObjectId userId FK "-> User"
        string type "ORDER_PLACED, ORDER_SHIPPED, ORDER_DELIVERED, PAYMENT_RECEIVED, PAYOUT_REQUESTED, PAYOUT_COMPLETED, STATUS_UPDATED"
        string title
        string message
        ObjectId orderId FK "-> Order"
        ObjectId payoutId FK "-> Payout"
        boolean isRead
    }

    FRAUD_ALERT {
        ObjectId _id PK
        string entityType "ORDER, PAYMENT"
        ObjectId entityId "polymorphic ref -> Order|Payment"
        number riskScore "0..100"
        array reasonCodes "string[]"
        string description
        string status "OPEN, INVESTIGATING, DISMISSED, CONFIRMED_FRAUD"
        ObjectId assignedToId FK "-> User"
        date resolvedAt
        string resolutionNote
    }

    SUPPORT_TICKET {
        ObjectId _id PK
        string code UK "e.g. ST-2025-0001"
        string subject
        string description
        string status "OPEN, IN_PROGRESS, ON_HOLD, RESOLVED, CLOSED"
        string priority "LOW, MEDIUM, HIGH, URGENT"
        string category "ORDER, PAYMENT, DELIVERY, ACCOUNT, CUSTOM_ORDER, TECHNICAL, OTHER"
        ObjectId openedById FK "-> User"
        ObjectId openedForUserId FK "-> User"
        ObjectId assignedToId FK "-> User"
        ObjectId relatedOrderId FK "-> Order"
        ObjectId relatedCustomOrderId FK "-> CustomOrder"
        ObjectId relatedShipmentId FK "-> Shipment"
        ObjectId relatedPaymentId FK "-> Payment"
        array participantIds FK "ObjectId[] -> User"
        array attachments "FileAsset[]"
        ObjectId conversationThreadId FK "-> ChatThread"
    }

    OTP {
        ObjectId _id PK
        string identifier "email or phone"
        string otp
        string type "EMAIL, PHONE, PASSWORD_RESET"
        date expiresAt "TTL index (expireAfterSeconds: 0)"
    }

    CONTENT_BLOCK {
        ObjectId _id PK
        string identifier UK "e.g. homepage-hero"
        string type "HERO_CAROUSEL, SECTION_PRODUCTS, SECTION_ARTISANS, CATEGORY_GRID, ARTISAN_STORY, BANNER, HTML_BLOCK, POPUP"
        string page "homepage, artisans-page, products-page, stores-page"
        string title
        string subtitle
        boolean isActive
        number sortOrder
        object config "slides, viewType, limit, queryFilter, categories, etc."
        date startDate
        date endDate
    }

    SYSTEM_SETTING {
        ObjectId _id PK
        number platformFeePercent "default 5.0"
        boolean maintenanceMode
        object announcement "enabled, message, type"
        array featuredArtisanIds "string[]"
        array bannerImages "url, link"
    }

    USER_INTERACTION {
        ObjectId _id PK
        ObjectId userId FK "-> User (optional)"
        string sessionId "anonymous tracking"
        string actionType "SEARCH, VIEW_PRODUCT, VIEW_CATEGORY, VIEW_ARTISAN"
        ObjectId targetId
        object metadata "searchTerm, category, productTitle, artisanName"
        date createdAt
    }
```

---

### 1.2 Complete `dbdiagram.io` DBML Specification

Paste the code block below directly into [dbdiagram.io](https://dbdiagram.io) to render the interactive relational/document schema.

```dbml
Project KarigorHaat {
  database_type: 'MongoDB'
  Note: 'KarigorHaat Mongoose Collections Schema (derived from src/model/)'
}

// =========================================================
// Enums (src/model/shared.ts & individual models)
// =========================================================

Enum user_status {
  PENDING_VERIFICATION
  ACTIVE
  SUSPENDED
  DELETED
}

Enum availability_status {
  AVAILABLE
  UNAVAILABLE
  AVAILABLE_SOON
}

Enum product_type {
  READY_MADE
  CUSTOM
}

Enum product_status {
  DRAFT
  ACTIVE
  INACTIVE
  ARCHIVED
}

Enum gig_status {
  DRAFT
  PENDING_REVIEW
  PUBLISHED
  PAUSED
  BANNED
}

Enum category_type {
  PRODUCT
  ARTISAN
  TSHIRT
  STORE
  GIG
}

Enum order_status {
  PENDING
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELED
}

Enum order_payment_method {
  COD
  ONLINE
}

Enum payment_status {
  PENDING
  PROCESSING
  PAID
  FAILED
  REFUNDED
}

Enum payment_type {
  ORDER_PAYMENT
  ARTISAN_PAYOUT
}

Enum payout_status {
  PENDING
  REQUESTED
  PROCESSING
  COMPLETED
  REJECTED
}

Enum custom_order_status {
  DRAFT
  WAITING_FOR_QUOTES
  NEGOTIATION
  ACTIVE
  IN_PROGRESS
  DELIVERED
  REVISION_REQUESTED
  COMPLETED
  CANCELLED
  DISPUTED
}

Enum production_stage {
  DESIGN_REVIEW
  DESIGN_APPROVED
  IN_PRODUCTION
  COMPLETED
}

Enum source_type {
  GIG
  PRODUCT
  DIRECT
}

Enum shipment_status {
  CREATED
  IN_TRANSIT
  DELIVERED
  RETURNED
  LOST
  CANCELLED
}

Enum chat_thread_type {
  CUSTOM_ORDER_NEGOTIATION
  SUPPORT_TICKET
  ORDER
  GENERAL
}

Enum review_subject_type {
  PRODUCT
  CUSTOM_ORDER
  ARTISAN
  GIG
}

Enum coupon_type {
  PERCENTAGE
  FIXED
}

Enum coupon_scope {
  PLATFORM
  ARTISAN
}

Enum coupon_cost_bearer {
  PLATFORM
  SELLER
}

Enum notification_type {
  ORDER_PLACED
  ORDER_SHIPPED
  ORDER_DELIVERED
  PAYMENT_RECEIVED
  PAYOUT_REQUESTED
  PAYOUT_COMPLETED
  STATUS_UPDATED
}

Enum fraud_entity_type {
  ORDER
  PAYMENT
}

Enum fraud_status {
  OPEN
  INVESTIGATING
  DISMISSED
  CONFIRMED_FRAUD
}

Enum support_status {
  OPEN
  IN_PROGRESS
  ON_HOLD
  RESOLVED
  CLOSED
}

Enum support_priority {
  LOW
  MEDIUM
  HIGH
  URGENT
}

Enum support_category {
  ORDER
  PAYMENT
  DELIVERY
  ACCOUNT
  CUSTOM_ORDER
  TECHNICAL
  OTHER
}

Enum otp_type {
  EMAIL
  PHONE
  PASSWORD_RESET
}

Enum interaction_action {
  SEARCH
  VIEW_PRODUCT
  VIEW_CATEGORY
  VIEW_ARTISAN
}

// =========================================================
// Core Collections
// =========================================================

Table users {
  _id ObjectId [pk]
  firstName varchar [not null]
  lastName varchar [not null]
  email varchar [unique, note: 'sparse lowercase']
  mobile varchar [unique, note: 'sparse']
  passwordHash varchar
  roles json [not null, note: 'BUYER | ARTISAN | ADMIN | COURIER_PARTNER | SUPPORT_AGENT']
  status user_status [default: 'PENDING_VERIFICATION']
  profile json [note: 'avatar, bio, languages, dateOfBirth, gender, primaryAddress, addresses[], socialLinks']
  artisanMetadata json [note: 'displayName, craftsmanshipCategories[], isCustomOrderAvailable, availabilityStatus, portfolioId->portfolios._id']
  nidInfo json [note: 'nidNumber, frontImage, backImage, verificationStatus (PENDING|VERIFIED|REJECTED)']
  mfsAccounts json [note: '[{ provider (BKASH|NAGAD|ROCKET|UPAY|OTHER), accountNumberMasked, isPrimary, verificationStatus }]']
  twoFactor json [note: '{ isEnabled, phoneNumber, lastOtpSentAt, lastOtpExpiresAt }']
  isEmailVerified boolean [default: false]
  isMobileVerified boolean [default: false]
  isBlocked boolean [default: false]
  lastSeen timestamp
  createdAt timestamp
  updatedAt timestamp
}

Table portfolios {
  _id ObjectId [pk]
  artisan ObjectId [unique, not null, ref: - users._id]
  slug varchar [unique, not null]
  title varchar
  summary varchar
  bio json [note: '{ en, bn }']
  metaTitle varchar
  metaDescription varchar
  heroImage json
  items json [note: 'PortfolioItem[]']
  skills json
  isPublic boolean [default: true]
  averageRating float [default: 0]
  reviewCount int [default: 0]
  ratingDistribution json [note: '{ 1, 2, 3, 4, 5 }']
  viewCount int [default: 0]
  clickCount int [default: 0]
  createdAt timestamp
  updatedAt timestamp
}

Table portfolio_works {
  _id ObjectId [pk]
  portfolio ObjectId [not null, ref: > portfolios._id]
  artisan ObjectId [not null, ref: > users._id]
  title json [not null, note: '{ en, bn }']
  description json [note: '{ en, bn }']
  images json
  category varchar
  isPublished boolean [default: true]
  displayOrder int [default: 0]
  createdAt timestamp
  updatedAt timestamp
}

Table categories {
  _id ObjectId [pk]
  name varchar [not null]
  slug varchar [not null, note: 'unique per (slug, type, parent)']
  type category_type [not null]
  parent ObjectId [ref: > categories._id]
  description varchar
  icon varchar
  image json
  pattern varchar
  isActive boolean [default: true]
  sortOrder int [default: 0]
  createdBy ObjectId [ref: > users._id]
  createdAt timestamp
  updatedAt timestamp
}

Table products {
  _id ObjectId [pk]
  artisan ObjectId [not null, ref: > users._id]
  type product_type [default: 'READY_MADE']
  title varchar [not null, note: 'Full-text indexed (BN/EN)']
  description text [not null]
  category varchar [not null]
  subcategory varchar
  tags json
  language varchar [note: 'BN | EN | BN_EN']
  price json [not null, note: 'Money { amount, currency }']
  stockQuantity int [default: 0]
  reservedQuantity int [default: 0]
  soldQuantity int [default: 0]
  manageStock boolean [default: true]
  images json
  status product_status [default: 'DRAFT']
  isCustomOrderEnabled boolean [default: false]
  isDeleted boolean [default: false]
  location json [not null, note: '{ district, city }']
  averageRating float [default: 0]
  reviewCount int [default: 0]
  attributes json
  createdAt timestamp
  updatedAt timestamp
}

Table gigs {
  _id ObjectId [pk]
  artisan ObjectId [not null, ref: > users._id]
  title varchar [not null]
  slug varchar [not null, note: 'unique per (artisan, slug)']
  description text [not null]
  category ObjectId [not null, ref: > categories._id]
  subcategories json [note: 'ObjectId[] -> categories._id']
  tags json
  priceRange json [not null, note: '{ min: Money, max: Money }']
  deliveryDays int [not null, default: 7]
  requirements json [note: 'GigRequirement[]']
  faqs json [note: 'GigFAQ[]']
  images json
  videoUrl varchar
  seoTitle varchar
  seoDescription varchar
  seoKeywords json
  impressionCount int [default: 0]
  clickCount int [default: 0]
  contactCount int [default: 0]
  ordersInQueue int [default: 0]
  completedOrders int [default: 0]
  averageRating float [default: 0]
  reviewCount int [default: 0]
  qualityScore int [default: 0, note: '0-100 computed pre-save']
  status gig_status [default: 'DRAFT']
  adminNote varchar
  isFeatured boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table orders {
  _id ObjectId [pk]
  code varchar [unique, not null, note: 'e.g. KH-241213-000001']
  buyerId ObjectId [not null, ref: > users._id]
  buyerName varchar [not null]
  buyerPhone varchar [not null]
  items json [not null, note: '[{ productId->products._id, artisanId->users._id, productTitle, unitPrice, quantity, subtotal }]']
  status order_status [default: 'PROCESSING']
  statusHistory json
  paymentMethod order_payment_method [default: 'COD']
  paymentStatus payment_status [default: 'PENDING']
  totals json [not null, note: '{ itemsTotal, shippingFee, platformFee, discount, grandTotal }']
  shippingAddress json [not null, note: 'Address { line1, city, district, postalCode, country }']
  paymentIds json [note: 'ObjectId[] -> payments._id']
  shipmentIds json [note: 'ObjectId[] -> shipments._id']
  artisanPayouts json [note: '[{ artisanId->users._id, amount, status, releasedAt, paymentId }]']
  customOrderId ObjectId [ref: - custom_orders._id]
  couponId ObjectId [ref: > coupons._id]
  couponCode varchar
  isDeleted boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table payments {
  _id ObjectId [pk]
  type payment_type [not null]
  status payment_status [not null]
  amount json [not null, note: 'Money { amount, currency }']
  payerId ObjectId [ref: > users._id]
  payeeId ObjectId [ref: > users._id]
  orderId ObjectId [ref: > orders._id]
  gateway varchar [not null, note: 'BKASH | NAGAD | SSLCOMMERZ | STRIPE | PAYPAL | MANUAL']
  gatewayPaymentId varchar
  gatewaySessionId varchar
  gatewayRawPayload json
  mfsProvider varchar
  mfsPhoneNumber varchar
  isRefund boolean [default: false]
  refundedPaymentId ObjectId [ref: > payments._id]
  createdAt timestamp
  updatedAt timestamp
}

Table payouts {
  _id ObjectId [pk]
  artisanId ObjectId [not null, ref: > users._id]
  orders json [note: '[{ orderId->orders._id, orderCode, orderTotal, platformFee, artisanEarning, deliveredAt }]']
  totalEarnings json [not null]
  totalPlatformFee json [not null]
  netAmount json [not null]
  status payout_status [default: 'PENDING']
  requestedAt timestamp
  processedAt timestamp
  completedAt timestamp
  adminNote varchar
  transactionRef varchar
  createdAt timestamp
  updatedAt timestamp
}

Table shipments {
  _id ObjectId [pk]
  orderId ObjectId [not null, ref: > orders._id]
  artisanId ObjectId [ref: > users._id]
  courierName varchar [not null]
  trackingNumber varchar [not null]
  trackingUrl varchar
  status shipment_status [default: 'CREATED']
  statusHistory json
  estimatedDeliveryAt timestamp
  deliveredAt timestamp
  meta json
  createdAt timestamp
  updatedAt timestamp
}

Table custom_orders {
  _id ObjectId [pk]
  buyerId ObjectId [not null, ref: > users._id]
  isBroadcast boolean [default: false]
  targetArtisanIds json [note: 'ObjectId[] -> users._id']
  title varchar [not null]
  description text [not null]
  referenceCategory varchar
  referenceProductId ObjectId [ref: > products._id]
  referenceGigId ObjectId [ref: > gigs._id]
  sourceType source_type [default: 'DIRECT']
  gigRequirementAnswers json
  customization json [not null, note: 'textDescription, designFiles[], designState, snapshotUrl, aiConversation[], preview3D']
  budgetMin json
  budgetMax json
  desiredDeliveryAt timestamp
  status custom_order_status [default: 'WAITING_FOR_QUOTES']
  proposals json [note: '[{ _id, artisanId->users._id, price, estimatedDeliveryAt, message, status }]']
  selectedProposalId ObjectId
  activeArtisanId ObjectId [ref: > users._id]
  milestones json [note: '[{ _id, title, description, status, dueAt, completedAt }]']
  deliveries json
  revisions json
  revisionsUsed int [default: 0]
  productionStage production_stage
  productionStageHistory json
  orderId ObjectId [ref: - orders._id]
  reviewId ObjectId [ref: - reviews._id]
  negotiationThreadIds json [note: 'ObjectId[] -> chat_threads._id']
  createdAt timestamp
  updatedAt timestamp
}

Table chat_threads {
  _id ObjectId [pk]
  type chat_thread_type [not null]
  participantIds json [not null, note: 'ObjectId[] -> users._id']
  customOrderId ObjectId [ref: > custom_orders._id]
  supportTicketId ObjectId [ref: > support_tickets._id]
  orderId ObjectId [ref: > orders._id]
  productId ObjectId [ref: > products._id]
  lastMessageAt timestamp
  lastReadAt json [note: 'Map<userId, Date>']
  isClosed boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table chat_messages {
  _id ObjectId [pk]
  threadId ObjectId [not null, ref: > chat_threads._id]
  senderId ObjectId [not null, ref: > users._id]
  content text [not null]
  attachments json [note: 'FileAsset[]']
  isSystem boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table reviews {
  _id ObjectId [pk]
  reviewerId ObjectId [not null, ref: > users._id]
  subjectType review_subject_type [not null]
  subjectId ObjectId [not null, note: 'Polymorphic: Product | CustomOrder | User(Artisan) | Gig']
  orderId ObjectId [ref: > orders._id]
  customOrderId ObjectId [ref: > custom_orders._id]
  rating int [not null, note: '1 to 5']
  title json [note: '{ en, bn }']
  comment json [note: '{ en, bn }']
  photos json
  isPublic boolean [default: true]
  isCustomOrderReview boolean [default: false]
  customOrderTitle varchar
  createdAt timestamp
  updatedAt timestamp
}

Table coupons {
  _id ObjectId [pk]
  code varchar [unique, not null]
  type coupon_type [not null]
  value float [not null]
  minOrderAmount float
  maxDiscount float
  validFrom timestamp [not null]
  validUntil timestamp [not null]
  usageLimit int
  usedCount int [default: 0]
  perUserLimit int [default: 1]
  scope coupon_scope [not null]
  artisanId ObjectId [ref: > users._id]
  costBearer coupon_cost_bearer [default: 'SELLER']
  applicableCategories json
  applicableProducts json [note: 'ObjectId[] -> products._id']
  isActive boolean [default: true]
  description varchar
  usedBy json [note: '[{ userId->users._id, usedAt, orderId->orders._id }]']
  isDeleted boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table notifications {
  _id ObjectId [pk]
  userId ObjectId [not null, ref: > users._id]
  type notification_type [not null]
  title varchar [not null]
  message text [not null]
  orderId ObjectId [ref: > orders._id]
  payoutId ObjectId [ref: > payouts._id]
  isRead boolean [default: false]
  createdAt timestamp
  updatedAt timestamp
}

Table fraud_alerts {
  _id ObjectId [pk]
  entityType fraud_entity_type [not null]
  entityId ObjectId [not null, note: 'Polymorphic -> orders._id | payments._id']
  riskScore int [not null, note: '0 to 100']
  reasonCodes json
  description text
  status fraud_status [default: 'OPEN']
  assignedToId ObjectId [ref: > users._id]
  resolvedAt timestamp
  resolutionNote text
  createdAt timestamp
  updatedAt timestamp
}

Table support_tickets {
  _id ObjectId [pk]
  code varchar [unique, not null, note: 'e.g. ST-2025-0001']
  subject varchar [not null]
  description text [not null]
  status support_status [default: 'OPEN']
  priority support_priority [default: 'MEDIUM']
  category support_category [default: 'OTHER']
  openedById ObjectId [not null, ref: > users._id]
  openedForUserId ObjectId [ref: > users._id]
  assignedToId ObjectId [ref: > users._id]
  relatedOrderId ObjectId [ref: > orders._id]
  relatedCustomOrderId ObjectId [ref: > custom_orders._id]
  relatedShipmentId ObjectId [ref: > shipments._id]
  relatedPaymentId ObjectId [ref: > payments._id]
  participantIds json [note: 'ObjectId[] -> users._id']
  attachments json
  conversationThreadId ObjectId [ref: - chat_threads._id]
  createdAt timestamp
  updatedAt timestamp
}

Table otps {
  _id ObjectId [pk]
  identifier varchar [not null]
  otp varchar [not null]
  type otp_type [not null]
  expiresAt timestamp [not null, note: 'TTL expireAfterSeconds: 0']
  createdAt timestamp
  updatedAt timestamp
}

Table content_blocks {
  _id ObjectId [pk]
  identifier varchar [unique, not null]
  type varchar [not null]
  page varchar [not null]
  title varchar [not null]
  subtitle varchar
  isActive boolean [default: true]
  sortOrder int [default: 0]
  config json
  startDate timestamp
  endDate timestamp
  createdAt timestamp
  updatedAt timestamp
}

Table system_settings {
  _id ObjectId [pk]
  platformFeePercent float [default: 5.0]
  maintenanceMode boolean [default: false]
  announcement json
  featuredArtisanIds json
  bannerImages json
  createdAt timestamp
  updatedAt timestamp
}

Table user_interactions {
  _id ObjectId [pk]
  userId ObjectId [ref: > users._id]
  sessionId varchar
  actionType interaction_action [not null]
  targetId ObjectId
  metadata json
  createdAt timestamp
  updatedAt timestamp
}
```

---

## 2. Wireframe & User Flow Diagrams (`src/app/`)

### 2.1 Implemented Route Architecture Summary

| Area | Route Group | Key Pages Inspected |
| :--- | :--- | :--- |
| **Public & Marketplace** | `src/app/(main)/` | `/`, `/products`, `/products/[productId]`, `/gigs`, `/gigs/[id]`, `/artisans`, `/portfolio/[slug]`, `/[slug]`, `/cart`, `/checkout`, `/chat/[threadId]`, `/about` |
| **Auth & Onboarding** | `src/app/(auth)/` | `/login`, `/signup`, `/signup-artisan`, `/verify`, `/verify-phone`, `/kyc-verification`, `/forgot-password`, `/reset-password` |
| **Buyer Workspace** | `src/app/(buyer)/` | `/buyer`, `/buyer/orders`, `/buyer/orders/[id]`, `/buyer/custom-orders`, `/buyer/custom-orders/create`, `/buyer/custom-orders/[orderId]`, `/buyer/messages`, `/buyer/profile`, `/buyer/support` |
| **Seller (Artisan) Workspace** | `src/app/(artisan)/` | `/artisan`, `/artisan/products`, `/artisan/products/new`, `/artisan/gigs`, `/artisan/gigs/create`, `/artisan/orders`, `/artisan/custom-orders`, `/artisan/inventory`, `/artisan/coupons`, `/artisan/earnings`, `/artisan/messages`, `/artisan/reviews`, `/artisan/portfolio`, `/artisan/profile` |
| **Admin Moderation** | `src/app/(admin)/` | `/admin`, `/admin/users`, `/admin/kyc-verification`, `/admin/fraud-alerts`, `/admin/reviews`, `/admin/gigs`, `/admin/products`, `/admin/portfolios`, `/admin/orders`, `/admin/custom-orders`, `/admin/payments`, `/admin/shipments`, `/admin/payouts`, `/admin/coupons`, `/admin/chats`, `/admin/support-tickets`, `/admin/content-management`, `/admin/settings` |

---

### 2.2 End-to-End User & Role Navigation Flow

```mermaid
flowchart LR
    LAND["01. Landing Page<br/>(/)"] -->|"Browse Crafts"| MKT["03. Marketplace Catalog<br/>(/products, /gigs, /artisans)"]
    LAND -->|"Sign In / Register"| AUTH["02. Auth & Registration<br/>(/login, /signup, /signup-artisan)"]

    AUTH -->|"Buyer OTP (/verify, /verify-phone)"| BUYER["Buyer Dashboard (/buyer)"]
    AUTH -->|"Artisan OTP + NID (/kyc-verification)"| SELLER["05. Seller Dashboard<br/>(/artisan)"]
    AUTH -->|"Admin Role"| ADMIN["06. Admin Moderation<br/>(/admin)"]

    MKT -->|"Add Ready-Made Item"| CART["Cart & SSLCommerz Checkout<br/>(/cart -> /checkout)"]
    MKT -->|"Request Custom Craft / Gig"| CUST["Create Custom Order<br/>(/buyer/custom-orders/create)"]
    BUYER --> CUST

    CUST -->|"Auto-creates ChatThread"| CHAT["04. Custom Order Chat<br/>(/chat/[threadId])"]
    SELLER <-->|"Negotiate & Send Offer"| CHAT
    CHAT -->|"Accept Quote -> Activate Order"| CART

    SELLER -->|"Manage Catalog & Orders"| S_OPS["Products / Gigs / Inventory /<br/>Milestones / Earnings"]
    ADMIN -->|"Moderate & Verify"| A_MOD["KYC Queue / Fraud Alerts /<br/>Gig & Review Moderation"]
    A_MOD -.->|"Approves KYC"| SELLER
    A_MOD -.->|"Flags Order/Payment"| CART
```

---

### 2.3 Low-Fidelity Wireframes (Main Screens)

#### Screen 1: Landing Page (`/`)
Source: `src/app/(main)/page.tsx`, `src/components/home/HomePageClient.tsx`, `src/components/home/StaticSections.tsx`

```text
+-----------------------------------------------------------------------------+
| [LOGO: KarigorHaat]    Products   Artisans   Gigs   About   [Login] [SignUp]|
+-----------------------------------------------------------------------------+
|                                                                             |
|                  HERO BANNER (DynamicHero / DefaultHero)                    |
|              "Empowering rural women through digital craft"                 |
|         Connect traditional artisans with global markets worldwide          |
|                        [  Explore Marketplace ->  ]                         |
|                                                                             |
+-----------------------------------------------------------------------------+
| CATEGORY GRID (CategoryGrid / ContentBlock)                                 |
|  +---------------+  +---------------+  +---------------+  +---------------+ |
|  |   Jamdani     |  | Nakshi Kantha |  |  Shital Pati  |  |  Terracotta   | |
|  +---------------+  +---------------+  +---------------+  +---------------+ |
+-----------------------------------------------------------------------------+
| MISSION & FEATURE BLOCKS (StaticSections / ContentSection)                  |
|  +--------------------------+   WHO WE ARE / FEATURE                        |
|  |                          |   Handmade Craft Marketplace                  |
|  |   [Artisan Craft Photo]  |   ==========================================  |
|  |                          |   [ Browse Crafts ]   [ Join as Artisan -> ]  |
|  +--------------------------+                                               |
+-----------------------------------------------------------------------------+
| FOOTER: KarigorHaat Links | Artisan Stories | Support | Terms & Privacy     |
+-----------------------------------------------------------------------------+
```

#### Screen 2: Auth & Registration (`/login`, `/signup`, `/signup-artisan`, `/kyc-verification`)
Source: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/signup/page.tsx`, `src/app/(auth)/signup-artisan/page.tsx`

```text
+--------------------------------------+--------------------------------------+
|       LOGIN (/login)                 |   BUYER & ARTISAN SIGNUP             |
+--------------------------------------+--------------------------------------+
| Welcome back                         | [Tab/Link: Buyer /signup |           |
|                                      |            Artisan /signup-artisan]  |
| [ Continue with Google   ]           |                                      |
| [ Continue with Facebook ]           | ! Artisan Notice: MFS-linked mobile  |
| -------- Or continue with ---------- |   (bKash/Nagad) required for payouts |
|                                      |                                      |
| Email or Phone Number                | First Name         Last Name         |
| [ you@example.com / 017xxxx       ]  | [ Priya          ] [ Sen           ] |
|                                      |                                      |
| Password              Forgot pass?   | Mobile Number (MFS-linked) *         |
| [ ••••••••••••••••                ]  | [ 017xxxxxxxx                      ] |
|                                      |                                      |
| [           Sign In ->            ]  | Email (Optional for Artisan)         |
|                                      | [ you@example.com                  ] |
| Role Redirect on Login:              |                                      |
|  - ARTISAN -> /artisan               | Password           Confirm Password  |
|  - ADMIN   -> /admin                 | [ ••••••••       ] [ ••••••••      ] |
|  - BUYER   -> /buyer                 |                                      |
|                                      | [ Create Account -> ]                |
|                                      | -> /verify or /verify-phone (OTP)    |
|                                      | -> /kyc-verification (Artisan NID)   |
+--------------------------------------+--------------------------------------+
```

#### Screen 3: Marketplace Catalog (`/products`, `/gigs`)
Source: `src/app/(main)/products/page.tsx`, `src/components/products/ProductBrowseCard.tsx`, `src/app/(main)/gigs/page.tsx`

```text
+-----------------------------------------------------------------------------+
| [ Search products (BN / EN keywords)... ]   [ Sort: Newest v ]  [Grid|List] |
| Active Chips:  [ Jamdani x ]  [ Dhaka x ]  [ In Stock x ]   Clear all       |
+---------------------+-------------------------------------------------------+
| FILTERS SIDEBAR     | PRODUCT GRID (2-4 Columns Responsive)                 |
|                     |  +------------------------+ +-----------------------+ |
| Category            |  | [   Product Image    ] | | [   Product Image   ] | |
| [ All Categories v] |  | Handwoven Jamdani      | | Nakshi Kantha Quilt   | |
|                     |  | Narayanganj • Stock: 6 | | Rajshahi • Custom OK  | |
| Subcategory         |  | ৳4,500      [ + Cart ] | | ৳3,200     [ + Cart ] | |
| [ All Subcats    v] |  +------------------------+ +-----------------------+ |
|                     |                                                       |
| BD Geo Location     |  +------------------------+ +-----------------------+ |
| Division [ Select ] |  | [   Product Image    ] | | [   Product Image   ] | |
| District [ Select ] |  | Shital Pati Mat        | | Terracotta Vase Set   | |
|                     |  | Sylhet • Stock: 12     | | Bogura • Stock: 4     | |
| Price Range (৳)     |  | ৳1,450      [ + Cart ] | | ৳950       [ + Cart ] | |
| [ Min ]   [ Max ]   |  +------------------------+ +-----------------------+ |
|                     |                                                       |
| [x] In Stock Only   |                 <  1  2  3  4  >                      |
+---------------------+-------------------------------------------------------+
```

#### Screen 4: Custom Order Chat (`/chat/[threadId]`, `/buyer/messages`, `/artisan/messages`)
Source: `src/app/(main)/chat/[threadId]/page.tsx`, `src/components/chat/ChatWindow.tsx`, `src/components/custom-orders/QuoteCard.tsx`

```text
+-----------------------------------------------------------------------------+
| <- Back | [Avatar] Artisan / Buyer Name • Custom Order Title  [Live Socket] |
+-----------------------+-----------------------------------------------------+
| ORDER & THREAD INFO   | MESSAGE STREAM (Auto-scroll + Socket.IO / 3s Poll)  |
|                       |                                                     |
| Custom Nakshi Saree   |      (System): Custom order negotiation started     |
| Status: NEGOTIATION   |                                                     |
| Budget: ৳3,500-৳5,000 |                    +------------------------------+ |
|                       |                    | Buyer: Need red border motif | |
| Reference Files:      |                    | with cotton base by 25th.    | |
| +-------+  +-------+  |                    +------------------------------+ |
| | Ref 1 |  | Ref 2 |  |                                                     |
| +-------+  +-------+  |  +-------------------------------+                  |
|                       |  | Artisan: I can weave this in  |                  |
| Artisan Card:         |  | 14 days. Formal quote below:  |                  |
|  * 4.9 | Tangail      |  +-------------------------------+                  |
|  [ View Portfolio -> ]|  | QUOTE PROPOSAL CARD  [PENDING]|                  |
|                       |  | Price: ৳4,200 | Delivery: 14d |                  |
| Thread List (Inbox):  |  | [Accept & Activate] [Revise]  |                  |
| > Thread #1 (Active)  |  +-------------------------------+                  |
|   Thread #2           +-----------------------------------------------------+
|                       | [📎] [ Type your message... ] [Send Offer] [Send >] |
+-----------------------+-----------------------------------------------------+
```

#### Screen 5: Seller (Artisan) Dashboard (`/artisan`)
Source: `src/app/(artisan)/artisan/page.tsx`, `src/components/navigation/ArtisanSidebar.tsx`, `src/components/artisan/ArtisanAnalytics.tsx`

```text
+--------------------+--------------------------------------------------------+
| ARTISAN SIDEBAR    | Welcome back, Artisan!       [View Portfolio] [Profile]|
|                    +--------------------------------------------------------+
| [>] Dashboard      | ! KYC Banner: PENDING / VERIFIED / REJECTED [Verify ->]|
|  - Products        +-------------+-------------+-------------+--------------+
|  - Orders          | REVENUE     | ORDERS      | PRODUCTS    | PROFILE      |
|  - Custom Orders   | ৳48,500     | 26          | 14 active   | 4.9 *        |
|  - Inventory       | 4 payouts   | 3 pending   | 1 out-stock | 820 views    |
|  - Coupons         +-------------+-------------+-------------+--------------+
|  - My Earnings     | ARTISAN ANALYTICS CHART (Revenue & Orders Over Time)   |
|  - Messages        |  |        __             __                            |
|  - Reviews         |  |   __  |  |   __      |  |    __                     |
|  - My Portfolio    |  |__|  |_|  |__|  |_____|  |___|  |___________________ |
|  - Support         +---------------------------+----------------------------+
|  - Profile         | ACCOUNT STATUS            | RECENT REVIEWS             |
|                    | Email:       [Verified]   | ***** "Authentic Jamdani!" |
| [Role Switcher]    | Phone (MFS): [Verified]   | ***** "Great stitching."   |
| [Theme] [Sign Out] | KYC (NID):   [Verified]   |                            |
+--------------------+--------------------------------------------------------+
```

#### Screen 6: Admin Moderation (`/admin`, `/admin/kyc-verification`, `/admin/fraud-alerts`, `/admin/reviews`, `/admin/gigs`)
Source: `src/app/(admin)/admin/page.tsx`, `src/components/navigation/AdminNavbar.tsx`, `src/app/(admin)/admin/kyc-verification/page.tsx`, `src/app/(admin)/admin/fraud-alerts/page.tsx`

```text
+--------------------+--------------------------------------------------------+
| ADMIN NAVIGATION   | ADMIN OVERVIEW & MODERATION CONSOLE                    |
|                    +-------------+-------------+-------------+--------------+
| Overview           | TOTAL USERS | ORDERS      | REVENUE     | OPEN TICKETS |
|  [>] Dashboard     | 1,240 (+8%) | 412 (+12%)  | ৳685,000    | 6 (2 urgent) |
| User Management    +-------------+-------------+-------------+--------------+
|  - Users (All/Role)| PENDING MODERATION QUEUES:                             |
|  - KYC Verification|  [KYC Pending: 5] [Fraud Alerts: 2] [Custom Orders: 8] |
| Catalog            +--------------------------------------------------------+
|  - Portfolios      | MODERATION TABS: [KYC] [Fraud Alerts] [Gigs] [Reviews] |
|  - Products / Gigs +--------------------------------------------------------+
|  - Categories      | 1. KYC Queue (/admin/kyc-verification)                 |
| Orders & Payments  |    User | NID # | Front/Back Img | Status | [Approve/X]|
|  - Orders/Custom   |                                                        |
|  - Payments/Ship   | 2. Fraud Alerts (/admin/fraud-alerts)                  |
| Engagement         |    Entity (ORDER/PAY) | Score (0-100) | Reasons |Action|
|  - Review Mod.     |                                                        |
|  - Chat Threads    | 3. Gig & Review Moderation (/admin/gigs, /reviews)     |
| Support & Security |    Gig Status (PENDING/PUBLISHED/BANNED) | Hide Review |
|  - Support Tickets |                                                        |
|  - Fraud Alerts    | 4. Manual KYC & Audit Resolution Notes Modal           |
| System Settings    |    [ Inspect Evidence ]   [ Dismiss / Confirm / Ban ]  |
+--------------------+--------------------------------------------------------+
