import { Schema, model, models, Types, HydratedDocument, Model } from "mongoose";
import { ImageAsset, ImageAssetSchema } from "./shared";

export interface IPortfolioWork {
    portfolio: Types.ObjectId;
    artisan: Types.ObjectId;
    title: { en: string; bn?: string };
    description?: { en?: string; bn?: string };
    images: ImageAsset[];
    category?: string;
    isPublished: boolean;
    displayOrder: number;
    createdAt?: Date;
    updatedAt?: Date;
}

export type PortfolioWorkDocument = HydratedDocument<IPortfolioWork>;

const PortfolioWorkSchema = new Schema<IPortfolioWork>(
    {
        portfolio: {
            type: Schema.Types.ObjectId,
            ref: "Portfolio",
            required: true,
            index: true,
        },
        artisan: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        title: {
            en: { type: String, required: true },
            bn: String,
        },
        description: {
            en: String,
            bn: String,
        },
        images: { type: [ImageAssetSchema], default: [] },
        category: String,
        isPublished: { type: Boolean, default: true },
        displayOrder: { type: Number, default: 0 },
    },
    { timestamps: true }
);

// Compound index for efficient querying of works within a portfolio
PortfolioWorkSchema.index({ portfolio: 1, isPublished: 1, displayOrder: 1 });

export const PortfolioWork =
    (models.PortfolioWork as Model<IPortfolioWork>) ||
    model<IPortfolioWork>("PortfolioWork", PortfolioWorkSchema);
