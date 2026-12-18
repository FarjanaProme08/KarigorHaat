import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  CHAT_THREAD_TYPE,
  ChatThreadType,
  FileAsset,
  FileAssetSchema,
} from "./shared";

/* =========================================================
 * Chat (Custom Order Negotiation & Support)
 * =======================================================*/

export interface IChatThread {
  type: ChatThreadType;
  participantIds: Types.ObjectId[]; // Buyer, Artisan, Admin, etc.
  customOrderId?: Types.ObjectId;
  supportTicketId?: Types.ObjectId;
  orderId?: Types.ObjectId;
  productId?: Types.ObjectId; // Context for product-specific negotiation

  lastMessageAt?: Date;
  lastReadAt?: Map<string, Date>;
  isClosed: boolean;
}

export type ChatThreadDocument = HydratedDocument<IChatThread>;

const ChatThreadSchema = new Schema<IChatThread>(
  {
    type: {
      type: String,
      enum: CHAT_THREAD_TYPE,
      required: true,
      index: true,
    },
    participantIds: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],
    customOrderId: {
      type: Schema.Types.ObjectId,
      ref: "CustomOrder",
      index: true,
    },
    supportTicketId: {
      type: Schema.Types.ObjectId,
      ref: "SupportTicket",
      index: true,
    },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", index: true },
    productId: { type: Schema.Types.ObjectId, ref: "Product", index: true },

    lastMessageAt: { type: Date, index: true },
    lastReadAt: {
      type: Map,
      of: Date,
      default: {},
    },
    isClosed: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ChatThreadSchema.index({ participantIds: 1 });

export const ChatThreadModel =
  models.ChatThread || model<IChatThread>("ChatThread", ChatThreadSchema);

export interface IChatMessage {
  threadId: Types.ObjectId;
  senderId: Types.ObjectId;
  content: string;
  attachments?: FileAsset[];
  isSystem: boolean;
}

export type ChatMessageDocument = HydratedDocument<IChatMessage>;

const ChatMessageSchema = new Schema<IChatMessage>(
  {
    threadId: {
      type: Schema.Types.ObjectId,
      ref: "ChatThread",
      required: true,
      index: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    content: { type: String, required: true },
    attachments: { type: [FileAssetSchema], default: [] },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ChatMessageSchema.index({ threadId: 1, createdAt: 1 });

export const ChatMessageModel =
  models.ChatMessage || model<IChatMessage>("ChatMessage", ChatMessageSchema);
