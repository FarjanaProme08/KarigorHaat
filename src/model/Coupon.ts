import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { COUPON_TYPE, CouponType, COUPON_SCOPE, CouponScope, COUPON_COST_BEARER, CouponCostBearer } from "./shared";

/* =========================================================
 * Coupon / Discount Codes
 * =======================================================*/

export interface CouponUsageEntry {
  userId: Types.ObjectId;
  usedAt: Date;
  orderId?: Types.ObjectId;
}
const CouponUsageEntrySchema = new Schema<CouponUsageEntry>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    usedAt: { type: Date, default: Date.now },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
  },
  { _id: false },
);

export interface ICoupon {
  code: string; // e.g. "SAVE20", "ARTISAN10" — always uppercase
  type: CouponType; // "PERCENTAGE" | "FIXED"
  value: number; // percentage (0-100) or fixed amount in BDT

  minOrderAmount?: number; // minimum subtotal to qualify
  maxDiscount?: number; // cap for percentage discounts (in BDT)

  validFrom: Date;
  validUntil: Date;

  usageLimit?: number; // total uses allowed (null = unlimited)
  usedCount: number; // how many times used
  perUserLimit: number; // max uses per buyer (default 1)

  scope: "PLATFORM" | "ARTISAN"; // "PLATFORM" | "ARTISAN"
  artisanId?: Types.ObjectId; // set when scope = ARTISAN
  costBearer: CouponCostBearer; // "PLATFORM" = platform absorbs cost | "SELLER" = deducted from seller

  applicableCategories?: string[]; // restrict to categories
  applicableProducts?: Types.ObjectId[]; // restrict to specific products

  isActive: boolean;
  description?: string; // buyer-facing text

  usedBy: CouponUsageEntry[]; // per-user usage tracking

  isDeleted: boolean;
}

export type CouponDocument = HydratedDocument<ICoupon>;

const CouponSchema = new Schema<ICoupon>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    type: { type: String, enum: COUPON_TYPE, required: true },
    value: { type: Number, required: true, min: 0 },

    minOrderAmount: { type: Number, min: 0 },
    maxDiscount: { type: Number, min: 0 },

    validFrom: { type: Date, required: true },
    validUntil: { type: Date, required: true },

    usageLimit: { type: Number, min: 1 },
    usedCount: { type: Number, default: 0 },
    perUserLimit: { type: Number, default: 1, min: 1 },

    scope: { type: String, enum: COUPON_SCOPE, required: true },
    artisanId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    costBearer: { type: String, enum: COUPON_COST_BEARER, default: "SELLER" },

    applicableCategories: [{ type: String }],
    applicableProducts: [{ type: Schema.Types.ObjectId, ref: "Product" }],

    isActive: { type: Boolean, default: true },
    description: { type: String },

    usedBy: { type: [CouponUsageEntrySchema], default: [] },

    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Compound index for validation lookups
CouponSchema.index({ code: 1, isActive: 1, isDeleted: 1 });
CouponSchema.index({ artisanId: 1, isDeleted: 1 });

export const CouponModel =
  models.Coupon || model<ICoupon>("Coupon", CouponSchema);
