import { Schema } from "mongoose";

/* =========================================================
 * Shared Enums & Types
 * =======================================================*/

export const USER_ROLES = ["BUYER", "ARTISAN", "ADMIN", "COURIER_PARTNER", "SUPPORT_AGENT"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type LanguageCode = "BN" | "EN" | "BN_EN";

export const ORDER_STATUS = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
] as const;
export type OrderStatus = (typeof ORDER_STATUS)[number];

export const ORDER_PAYMENT_METHOD = ["COD", "ONLINE"] as const;
export type OrderPaymentMethod = (typeof ORDER_PAYMENT_METHOD)[number];

export const PAYMENT_STATUS = [
  "PENDING",
  "PROCESSING",
  "PAID",
  "FAILED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUS)[number];

// Legacy - keeping for backward compatibility
export const COD_PAYMENT_STATUS = [
  "PENDING",
  "PAID",
  "FAILED",
  "REFUNDED",
] as const;
export type CodPaymentStatus = (typeof COD_PAYMENT_STATUS)[number];

export const PAYOUT_STATUS = ["PENDING", "PARTIALLY_PAID", "PAID"] as const;
export type PayoutStatus = (typeof PAYOUT_STATUS)[number];

export const CUSTOM_ORDER_STATUS = [
  "DRAFT",
  "WAITING_FOR_QUOTES",
  "NEGOTIATION",
  "ACTIVE",
  "IN_PROGRESS",
  "DELIVERED",
  "REVISION_REQUESTED",
  "COMPLETED",
  "CANCELLED",
  "DISPUTED",
] as const;
export type CustomOrderStatus = (typeof CUSTOM_ORDER_STATUS)[number];

export const CUSTOM_ORDER_PRODUCTION_STAGE = [
  "DESIGN_REVIEW",
  "DESIGN_APPROVED",
  "IN_PRODUCTION",
  "COMPLETED",
] as const;
export type CustomOrderProductionStage =
  (typeof CUSTOM_ORDER_PRODUCTION_STAGE)[number];



export const SHIPMENT_STATUS = [
  "CREATED",
  "IN_TRANSIT",
  "DELIVERED",
  "RETURNED",
  "LOST",
  "CANCELLED",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUS)[number];

export const SUPPORT_TICKET_STATUS = [
  "OPEN",
  "IN_PROGRESS",
  "ON_HOLD",
  "RESOLVED",
  "CLOSED",
] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUS)[number];

export const SUPPORT_TICKET_PRIORITY = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
] as const;
export type SupportTicketPriority = (typeof SUPPORT_TICKET_PRIORITY)[number];

export const SUPPORT_TICKET_CATEGORY = [
  "ORDER",
  "PAYMENT",
  "DELIVERY",
  "ACCOUNT",
  "CUSTOM_ORDER",
  "TECHNICAL",
  "OTHER",
] as const;
export type SupportTicketCategory = (typeof SUPPORT_TICKET_CATEGORY)[number];

// PAYMENT_STATUS moved to top of file with ORDER_STATUS

export const PAYMENT_TYPE = [
  "ORDER_PAYMENT",
  "ARTISAN_PAYOUT",
] as const;
export type PaymentType = (typeof PAYMENT_TYPE)[number];

export const CHAT_THREAD_TYPE = [
  "CUSTOM_ORDER_NEGOTIATION",
  "SUPPORT_TICKET",
  "ORDER",
  "GENERAL",
] as const;
export type ChatThreadType = (typeof CHAT_THREAD_TYPE)[number];

export const FRAUD_ENTITY_TYPE = ["ORDER", "PAYMENT"] as const;
export type FraudEntityType = (typeof FRAUD_ENTITY_TYPE)[number];

export const REVIEW_SUBJECT_TYPE = [
  "PRODUCT",
  "CUSTOM_ORDER",
  "ARTISAN",
  "GIG",
] as const;
export type ReviewSubjectType = (typeof REVIEW_SUBJECT_TYPE)[number];

export const COUPON_TYPE = ["PERCENTAGE", "FIXED"] as const;
export type CouponType = (typeof COUPON_TYPE)[number];

export const COUPON_SCOPE = ["PLATFORM", "ARTISAN"] as const;
export type CouponScope = (typeof COUPON_SCOPE)[number];

export const COUPON_COST_BEARER = ["PLATFORM", "SELLER"] as const;
export type CouponCostBearer = (typeof COUPON_COST_BEARER)[number];



/* =========================================================
 * Shared Subdocuments
 * =======================================================*/

export interface Money {
  /** Amount in minor units (e.g. paisa for BDT) */
  amount: number;
  currency: "BDT" | "USD";
}
export const MoneySchema = new Schema<Money>(
  {
    amount: { type: Number, required: true, min: 0 },
    currency: {
      type: String,
      required: true,
      enum: ["BDT", "USD"],
      default: "BDT",
    },
  },
  { _id: false },
);

export interface Address {
  label?: string; // e.g., "Home", "Workshop"
  line1: string;
  line2?: string;
  city?: string;
  district: string; // For filter & search
  postalCode?: string;
  country: string; // Default: Bangladesh
}
export const AddressSchema = new Schema<Address>(
  {
    label: String,
    line1: { type: String, required: true },
    line2: String,
    city: String,
    district: { type: String, required: true, index: true },
    postalCode: String,
    country: { type: String, required: true, default: "Bangladesh" },
  },
  { _id: false },
);

export interface ImageAsset {
  url: string;
  thumbnailUrl?: string;
  mediumUrl?: string;
  publicId?: string;
  alt?: string;
  width?: number;
  height?: number;
}
export const ImageAssetSchema = new Schema<ImageAsset>(
  {
    url: { type: String, required: true },
    thumbnailUrl: String,
    mediumUrl: String,
    publicId: String,
    alt: String,
    width: Number,
    height: Number,
  },
  { _id: false },
);

export interface FileAsset {
  url: string;
  filename?: string;
  mimeType?: string;
  sizeBytes?: number;
}
export const FileAssetSchema = new Schema<FileAsset>(
  {
    url: { type: String, required: true },
    filename: String,
    mimeType: String,
    sizeBytes: Number,
  },
  { _id: false },
);

export interface TwoFactorSettings {
  isEnabled: boolean;
  phoneNumber?: string; // E.164
  /**
   * Store hashed OTP / tokens (or keep them off-DB).
   * Here we just keep some metadata.
   */
  lastOtpSentAt?: Date;
  lastOtpExpiresAt?: Date;
}
export const TwoFactorSettingsSchema = new Schema<TwoFactorSettings>(
  {
    isEnabled: { type: Boolean, default: false },
    phoneNumber: String,
    lastOtpSentAt: Date,
    lastOtpExpiresAt: Date,
  },
  { _id: false },
);

export interface NidInfo {
  nidNumber: string;
  frontImage?: ImageAsset;
  backImage?: ImageAsset;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
  verifiedAt?: Date;
}
export const NidInfoSchema = new Schema<NidInfo>(
  {
    nidNumber: { type: String, required: true },
    frontImage: { type: ImageAssetSchema },
    backImage: { type: ImageAssetSchema },
    verificationStatus: {
      type: String,
      enum: ["PENDING", "VERIFIED", "REJECTED"],
      default: "PENDING",
    },
    verifiedAt: Date,
  },
  { _id: false },
);

export interface MfsAccount {
  provider: "BKASH" | "NAGAD" | "ROCKET" | "UPAY" | "OTHER";
  accountNumberMasked: string;
  isPrimary: boolean;
  verificationStatus: "UNVERIFIED" | "PENDING" | "VERIFIED";
}
export const MfsAccountSchema = new Schema<MfsAccount>(
  {
    provider: {
      type: String,
      enum: ["BKASH", "NAGAD", "ROCKET", "UPAY", "OTHER"],
      required: true,
    },
    accountNumberMasked: { type: String, required: true },
    isPrimary: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ["UNVERIFIED", "PENDING", "VERIFIED"],
      default: "UNVERIFIED",
    },
  },
  { _id: false },
);
