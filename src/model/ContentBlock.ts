import { Schema, model, models, HydratedDocument } from "mongoose";
import { ImageAsset, ImageAssetSchema } from "./shared";

/* =========================================================
 * Content Block — CMS building blocks for marketplace pages
 * =======================================================*/

export const CONTENT_BLOCK_TYPES = [
  "HERO_CAROUSEL",
  "SECTION_PRODUCTS",
  "SECTION_ARTISANS",
  "CATEGORY_GRID",
  "ARTISAN_STORY",
  "BANNER",
  "HTML_BLOCK",
  "POPUP",
] as const;
export type ContentBlockType = (typeof CONTENT_BLOCK_TYPES)[number];

export const CONTENT_BLOCK_PAGES = [
  "homepage",
  "artisans-page",
  "products-page",

  "stores-page",
] as const;
export type ContentBlockPage = (typeof CONTENT_BLOCK_PAGES)[number];

export const VIEW_TYPES = ["GRID", "CAROUSEL"] as const;
export type ViewType = (typeof VIEW_TYPES)[number];

/* ---- Sub-document types ---- */

export interface CarouselSlide {
  title?: string;
  subtitle?: string;
  image?: ImageAsset;
  link?: string;
  buttonText?: string;
  htmlContent?: string;
}
const CarouselSlideSchema = new Schema<CarouselSlide>(
  {
    title: String,
    subtitle: String,
    image: ImageAssetSchema,
    link: String,
    buttonText: String,
    htmlContent: String,
  },
  { _id: false },
);

export interface CategoryItem {
  name: string;
  slug: string;
  image?: ImageAsset;
  icon?: string; // lucide icon name or emoji
  description?: string;
}
const CategoryItemSchema = new Schema<CategoryItem>(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true },
    image: ImageAssetSchema,
    icon: String,
    description: String,
  },
  { _id: false },
);

/* ---- Config interface ---- */

export interface ContentBlockConfig {
  // HERO_CAROUSEL / BANNER / POPUP
  slides?: CarouselSlide[];
  autoPlayInterval?: number; // ms, default 5000

  // SECTION_PRODUCTS / SECTION_ARTISANS
  viewType?: ViewType;
  limit?: number;
  queryFilter?: string; // e.g. "top_rated", "newest", "best_selling", "featured"
  categoryFilter?: string[];
  productIds?: string[]; // manually curated product IDs
  artisanIds?: string[]; // manually curated artisan IDs

  // CATEGORY_GRID
  categories?: CategoryItem[];
  columns?: number; // grid columns, default 4

  // ARTISAN_STORY
  artisanId?: string;
  storyText?: string;
  quote?: string;
  storyImage?: ImageAsset;

  // HTML_BLOCK
  htmlContent?: string;

  // BANNER
  backgroundColor?: string;
  textColor?: string;
  layoutVariant?: "full-width" | "contained" | "split";

  // POPUP
  frequency?: "ALWAYS" | "ONCE_PER_SESSION" | "ONCE_EVER";
}

/* ---- Main interface ---- */

export interface IContentBlock {
  identifier: string; // unique slug, e.g. "homepage-hero"
  type: ContentBlockType;
  page: ContentBlockPage;
  title: string;
  subtitle?: string;
  isActive: boolean;
  sortOrder: number;
  config: ContentBlockConfig;
  startDate?: Date;
  endDate?: Date;
}

export type ContentBlockDocument = HydratedDocument<IContentBlock>;

const ContentBlockSchema = new Schema<IContentBlock>(
  {
    identifier: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    type: {
      type: String,
      enum: CONTENT_BLOCK_TYPES,
      required: true,
    },
    page: {
      type: String,
      enum: CONTENT_BLOCK_PAGES,
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    subtitle: String,
    isActive: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    config: {
      slides: [CarouselSlideSchema],
      autoPlayInterval: { type: Number, default: 5000 },
      viewType: { type: String, enum: VIEW_TYPES, default: "GRID" },
      limit: { type: Number, default: 8 },
      queryFilter: String,
      categoryFilter: [String],
      productIds: [String],
      artisanIds: [String],
      categories: [CategoryItemSchema],
      columns: { type: Number, default: 4 },
      artisanId: String,
      storyText: String,
      quote: String,
      storyImage: ImageAssetSchema,
      htmlContent: String,
      backgroundColor: String,
      textColor: String,
      layoutVariant: {
        type: String,
        enum: ["full-width", "contained", "split"],
        default: "contained",
      },
      frequency: {
        type: String,
        enum: ["ALWAYS", "ONCE_PER_SESSION", "ONCE_EVER"],
        default: "ONCE_PER_SESSION",
      },
    },
    startDate: Date,
    endDate: Date,
  },
  { timestamps: true },
);

ContentBlockSchema.index({ page: 1, sortOrder: 1 });
ContentBlockSchema.index({ isActive: 1, page: 1 });

export const ContentBlockModel =
  models.ContentBlock ||
  model<IContentBlock>("ContentBlock", ContentBlockSchema);
