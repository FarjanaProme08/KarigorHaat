import mongoose from "mongoose";

export interface UserInteractionDocument extends mongoose.Document {
  userId?: mongoose.Types.ObjectId;
  sessionId?: string;
  actionType: "SEARCH" | "VIEW_PRODUCT" | "VIEW_CATEGORY" | "VIEW_ARTISAN";
  targetId?: mongoose.Types.ObjectId;
  metadata?: {
    searchTerm?: string;
    category?: string;
    productTitle?: string;
    artisanName?: string;
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

const userInteractionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    sessionId: {
      type: String,
      required: false,
      index: true,
    },
    actionType: {
      type: String,
      enum: ["SEARCH", "VIEW_PRODUCT", "VIEW_CATEGORY", "VIEW_ARTISAN"],
      required: true,
      index: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: false,
      index: true,
    },
    metadata: {
      searchTerm: { type: String, required: false },
      category: { type: String, required: false },
      productTitle: { type: String, required: false },
      artisanName: { type: String, required: false },
    },
  },
  {
    timestamps: true,
  },
);

// Indexes for faster querying of recommendations and analytics
userInteractionSchema.index({ userId: 1, actionType: 1, createdAt: -1 });
userInteractionSchema.index({ sessionId: 1, actionType: 1, createdAt: -1 });
userInteractionSchema.index({ actionType: 1, createdAt: -1 });

export const UserInteractionModel =
  mongoose.models.UserInteraction ||
  mongoose.model<UserInteractionDocument>(
    "UserInteraction",
    userInteractionSchema,
  );
