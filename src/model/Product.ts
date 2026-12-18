import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  ImageAsset,
  ImageAssetSchema,
  LanguageCode,
  Money,
  MoneySchema,
} from "./shared";

/* =========================================================
 * Product & Inventory
 * =======================================================*/

export const PRODUCT_TYPE = ["READY_MADE", "CUSTOM"] as const;
export type ProductType = (typeof PRODUCT_TYPE)[number];

export interface ProductLocation {
  district: string;
  city?: string;
}
const ProductLocationSchema = new Schema<ProductLocation>(
  {
    district: { type: String, required: true, index: true },
    city: String,
  },
  { _id: false },
);

export interface IProduct {
  artisan: Types.ObjectId;
  type: ProductType;

  title: string;
  description: string;

  /** Free-form, but you can standardize values in app-level code */
  category: string; // e.g., 'Jamdani','Shital Pati','Nakshi Kantha'
  subcategory?: string; // subcategory slug for finer filtering
  tags?: string[];

  language?: LanguageCode; // BN / EN / mixed

  price: Money;

  stockQuantity: number; // available
  reservedQuantity: number; // in open orders
  soldQuantity: number; // total sold
  manageStock: boolean;

  images: ImageAsset[];

  status: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
  isCustomOrderEnabled: boolean; // override artisan-level flag
  isDeleted: boolean;

  location: ProductLocation;

  averageRating?: number;
  reviewCount?: number;

  attributes?: Record<string, unknown>; // e.g., size, color, material


}

export type ProductDocument = HydratedDocument<IProduct>;

const ProductSchema = new Schema<IProduct>(
  {
    artisan: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: { type: String, enum: PRODUCT_TYPE, default: "READY_MADE" },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true, index: true },
    subcategory: { type: String, index: true },
    tags: [{ type: String }],
    language: { type: String, enum: ["BN", "EN", "BN_EN"] },
    price: { type: MoneySchema, required: true },
    stockQuantity: { type: Number, default: 0 },
    reservedQuantity: { type: Number, default: 0 },
    soldQuantity: { type: Number, default: 0 },
    manageStock: { type: Boolean, default: true },
    images: { type: [ImageAssetSchema], default: [] },
    status: {
      type: String,
      enum: ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"],
      default: "DRAFT",
      index: true,
    },
    isCustomOrderEnabled: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    location: { type: ProductLocationSchema, required: true },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    attributes: { type: Schema.Types.Mixed, default: {} },

  },
  { timestamps: true },
);

// Text search (supports Bengali / English content)
ProductSchema.index(
  { title: "text", description: "text", tags: "text" },
  {
    weights: { title: 5, tags: 3, description: 1 },
    name: "ProductFullTextIndex",
  },
);

// For search & filters
ProductSchema.index({
  "price.amount": 1,
  "location.district": 1,
  category: 1,
});

export const ProductModel =
  models.Product || model<IProduct>("Product", ProductSchema);
