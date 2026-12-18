import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  ImageAsset,
  ImageAssetSchema,
  REVIEW_SUBJECT_TYPE,
  ReviewSubjectType,
} from "./shared";

/* =========================================================
 * Reviews (Products, Custom Orders, Artisan Portfolio)
 * =======================================================*/

export interface IReview {
  reviewerId: Types.ObjectId;
  subjectType: ReviewSubjectType;
  subjectId: Types.ObjectId; // Product / CustomOrder / Artisan(User)

  orderId?: Types.ObjectId; // verify purchase
  customOrderId?: Types.ObjectId;

  rating: number; // 1–5
  title?: { en: string; bn?: string };
  comment?: { en: string; bn?: string };
  photos?: ImageAsset[];

  isPublic: boolean;

  // Custom Order Review specific fields
  isCustomOrderReview?: boolean;
  customOrderTitle?: string;
}
export type ReviewDocument = HydratedDocument<IReview>;

const ReviewSchema = new Schema<IReview>(
  {
    reviewerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    subjectType: {
      type: String,
      enum: REVIEW_SUBJECT_TYPE,
      required: true,
    },
    subjectId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    customOrderId: { type: Schema.Types.ObjectId, ref: "CustomOrder" },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: Schema.Types.Mixed, // Supports String (legacy) or { en: String, bn: String }
    comment: Schema.Types.Mixed, // Supports String (legacy) or { en: String, bn: String }
    photos: { type: [ImageAssetSchema], default: [] },
    isPublic: { type: Boolean, default: true },
    isCustomOrderReview: { type: Boolean, default: false },
    customOrderTitle: { type: String },
  },
  { timestamps: true }
);

ReviewSchema.index({ subjectType: 1, subjectId: 1, createdAt: -1 });

export const ReviewModel =
  models.Review || model<IReview>("Review", ReviewSchema);
