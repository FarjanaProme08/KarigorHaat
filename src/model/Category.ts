import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { ImageAsset, ImageAssetSchema } from "./shared";

/* =========================================================
 * Category — admin-managed category tree
 * Covers: Products, Artisans, T-Shirts, Stores
 * Subcategories: set `parent` to the parent category's _id
 * =======================================================*/

export type CategoryType = "PRODUCT" | "ARTISAN" | "TSHIRT" | "STORE" | "GIG";
export const CATEGORY_TYPES: CategoryType[] = [
  "PRODUCT",
  "ARTISAN",
  "TSHIRT",
  "STORE",
  "GIG",
];

export interface ICategory {
  name: string;
  slug: string;
  type: CategoryType;
  parent?: Types.ObjectId; // null = top-level; set = subcategory
  description?: string;
  icon?: string; // optional emoji or icon name
  image?: ImageAsset; // cover image for category card
  pattern?: string; // CSS gradient/pattern fallback when no image
  isActive: boolean;
  sortOrder: number;
  createdBy?: Types.ObjectId;
}

export type CategoryDocument = HydratedDocument<ICategory>;

const CategorySchema = new Schema<ICategory>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    type: {
      type: String,
      enum: CATEGORY_TYPES,
      required: true,
      index: true,
    },
    parent: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
      index: true,
    },
    description: String,
    icon: String,
    image: { type: ImageAssetSchema },
    pattern: { type: String, default: null },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true },
);

// Unique slug per type + parent combination
CategorySchema.index({ slug: 1, type: 1, parent: 1 }, { unique: true });
CategorySchema.index({ type: 1, isActive: 1, sortOrder: 1 });

export const CategoryModel =
  models.Category || model<ICategory>("Category", CategorySchema);
