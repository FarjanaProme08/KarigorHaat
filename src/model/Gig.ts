import { Schema, model, models, Types, HydratedDocument, Model } from "mongoose";
import {
  ImageAsset,
  ImageAssetSchema,
  FileAsset,
  FileAssetSchema,
  Money,
  MoneySchema,
} from "./shared";

/* =========================================================
 * Gig — Fiverr-style service listing by Artisans
 * =======================================================*/

export const GIG_STATUS = [
  "DRAFT",
  "PENDING_REVIEW",
  "PUBLISHED",
  "PAUSED",
  "BANNED",
] as const;
export type GigStatus = (typeof GIG_STATUS)[number];

/* ---------- Sub-documents ---------- */

export interface GigFAQ {
  question: string;
  answer: string;
}
const GigFAQSchema = new Schema<GigFAQ>(
  {
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { _id: false },
);

export interface GigRequirement {
  question: string;
  type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
  required: boolean;
  options?: string[]; // for MULTIPLE_CHOICE
}
const GigRequirementSchema = new Schema<GigRequirement>(
  {
    question: { type: String, required: true },
    type: {
      type: String,
      enum: ["TEXT", "FILE", "MULTIPLE_CHOICE"],
      default: "TEXT",
    },
    required: { type: Boolean, default: true },
    options: [{ type: String }],
  },
  { _id: false },
);

/* ---------- Price Range ---------- */

export interface GigPriceRange {
  min: Money;
  max: Money;
}
const GigPriceRangeSchema = new Schema<GigPriceRange>(
  {
    min: { type: MoneySchema, required: true },
    max: { type: MoneySchema, required: true },
  },
  { _id: false },
);

/* ---------- Main Gig interface ---------- */

export interface IGig {
  artisan: Types.ObjectId;

  title: string;
  slug: string;
  description: string;

  category: Types.ObjectId; // ref → Category (top-level)
  subcategories: Types.ObjectId[]; // ref → Category (children) — multiple allowed
  tags: string[];

  priceRange: GigPriceRange;
  deliveryDays: number; // estimated delivery in days

  requirements: GigRequirement[];
  faqs: GigFAQ[];

  // Media — multiple images supported
  images: ImageAsset[];
  videoUrl?: string;

  // SEO
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords: string[];

  // Analytics
  impressionCount: number;
  clickCount: number;
  contactCount: number; // how many buyers messaged

  // Metrics (denormalized)
  ordersInQueue: number;
  completedOrders: number;
  averageRating: number;
  reviewCount: number;

  // Ranking — computed quality score (0-100)
  qualityScore: number;

  status: GigStatus;
  adminNote?: string; // filled when BANNED

  isFeatured: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

export type GigDocument = HydratedDocument<IGig>;

const GigSchema = new Schema<IGig>(
  {
    artisan: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    slug: { type: String, required: true },
    description: { type: String, required: true },
    category: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    subcategories: [
      {
        type: Schema.Types.ObjectId,
        ref: "Category",
        index: true,
      },
    ],
    tags: [{ type: String }],

    priceRange: { type: GigPriceRangeSchema, required: true },
    deliveryDays: { type: Number, required: true, min: 1, default: 7 },

    requirements: { type: [GigRequirementSchema], default: [] },
    faqs: { type: [GigFAQSchema], default: [] },

    images: { type: [ImageAssetSchema], default: [] },
    videoUrl: String,

    // SEO
    seoTitle: String,
    seoDescription: String,
    seoKeywords: [{ type: String }],

    // Analytics
    impressionCount: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
    contactCount: { type: Number, default: 0 },

    // Metrics
    ordersInQueue: { type: Number, default: 0 },
    completedOrders: { type: Number, default: 0 },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },

    // Ranking
    qualityScore: { type: Number, default: 0, index: true },

    status: {
      type: String,
      enum: GIG_STATUS,
      default: "DRAFT",
      index: true,
    },
    adminNote: String,

    isFeatured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

// Unique slug per artisan
GigSchema.index({ artisan: 1, slug: 1 }, { unique: true });

// Full-text search
GigSchema.index(
  { title: "text", description: "text", tags: "text", seoKeywords: "text" },
  {
    weights: { title: 5, tags: 3, seoKeywords: 2, description: 1 },
    name: "GigFullTextIndex",
  },
);

// Search & filter
GigSchema.index({ category: 1, status: 1, "priceRange.min.amount": 1 });
GigSchema.index({ status: 1, isFeatured: 1, qualityScore: -1 });
GigSchema.index({ category: 1, status: 1, qualityScore: -1 });
GigSchema.index({ subcategories: 1, status: 1, qualityScore: -1 });

/* ---------- Quality Score Computation ---------- */
// Called before save to recompute the score
GigSchema.pre("save", function () {
  let score = 0;

  // Title quality (max 15 pts)
  const titleLen = (this.title || "").length;
  if (titleLen >= 60) score += 15;
  else if (titleLen >= 40) score += 10;
  else if (titleLen >= 20) score += 5;

  // Description quality (max 15 pts)
  const descLen = (this.description || "").length;
  if (descLen >= 500) score += 15;
  else if (descLen >= 200) score += 10;
  else if (descLen >= 100) score += 5;

  // Images (max 15 pts, 3pts each up to 5)
  score += Math.min((this.images || []).length * 3, 15);

  // FAQs (max 10 pts, 2.5pts each up to 4)
  score += Math.min((this.faqs || []).length * 2.5, 10);

  // Tags (max 5 pts, 1pt each up to 5)
  score += Math.min((this.tags || []).length, 5);

  // SEO fields (max 10 pts)
  if (this.seoTitle && this.seoTitle.length >= 20) score += 5;
  if (this.seoDescription && this.seoDescription.length >= 50) score += 5;

  // Rating (max 15 pts)
  if (this.averageRating > 0) {
    score += Math.round(this.averageRating * 3); // 5 stars = 15 pts
  }

  // Completion rate (max 15 pts)
  const total = this.completedOrders + this.ordersInQueue;
  if (total > 0) {
    const completionRate = this.completedOrders / total;
    score += Math.round(completionRate * 10);
    // bonus for volume
    if (this.completedOrders >= 10) score += 5;
    else if (this.completedOrders >= 5) score += 3;
  }

  this.qualityScore = Math.min(score, 100);
});

export const GigModel =
  (models.Gig as Model<IGig>) || model<IGig>("Gig", GigSchema);
