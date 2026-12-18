import { Schema, model, models, Types, HydratedDocument, Model } from "mongoose";
import { ImageAsset, ImageAssetSchema } from "./shared";

/* =========================================================
 * Artisan Portfolio
 * =======================================================*/

export interface PortfolioItem {
  title: string;
  description?: string;
  category?: string;
  images: ImageAsset[];
  createdAt?: Date;
}
const PortfolioItemSchema = new Schema<PortfolioItem>(
  {
    title: { type: String, required: true },
    description: String,
    category: String,
    images: { type: [ImageAssetSchema], default: [] },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

export interface IPortfolio {
  artisan: Types.ObjectId;
  slug: string; // /artisan/<slug>
  title?: string;
  summary?: string;
  bio?: { en: string; bn?: string };
  metaTitle?: string;
  metaDescription?: string;
  heroImage?: ImageAsset;
  items: PortfolioItem[];
  skills?: string[];
  isPublic: boolean;

  averageRating: number; // denormalized
  reviewCount: number; // denormalized
  ratingDistribution?: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  viewCount?: number;
  clickCount?: number;
}

export type PortfolioDocument = HydratedDocument<IPortfolio>;

const PortfolioSchema = new Schema<IPortfolio>(
  {
    artisan: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    slug: { type: String, required: true, unique: true },
    title: String,
    summary: String,
    bio: {
      en: String,
      bn: String
    },
    metaTitle: String,
    metaDescription: String,
    heroImage: ImageAssetSchema,
    items: { type: [PortfolioItemSchema], default: [] },
    skills: [{ type: String }],
    isPublic: { type: Boolean, default: true },
    averageRating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    ratingDistribution: {
      type: {
        1: { type: Number, default: 0 },
        2: { type: Number, default: 0 },
        3: { type: Number, default: 0 },
        4: { type: Number, default: 0 },
        5: { type: Number, default: 0 },
      },
      default: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    },
    viewCount: { type: Number, default: 0 },
    clickCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

PortfolioSchema.index({ artisan: 1 }, { unique: true });

export const PortfolioModel =
  (models.Portfolio as Model<IPortfolio>) ||
  model<IPortfolio>("Portfolio", PortfolioSchema);