import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  SUPPORT_TICKET_STATUS,
  SupportTicketStatus,
  SUPPORT_TICKET_PRIORITY,
  SupportTicketPriority,
  SUPPORT_TICKET_CATEGORY,
  SupportTicketCategory,
} from "./shared";

/* =========================================================
 * Customer Service / Support Tickets
 * =======================================================*/

export interface ISupportTicket {
  code: string; // human-readable ticket ID: e.g. ST-2025-0001

  subject: string;
  description: string;

  status: SupportTicketStatus;
  priority: SupportTicketPriority;
  category: SupportTicketCategory;

  openedById: Types.ObjectId;
  openedForUserId?: Types.ObjectId; // if reporting another user
  assignedToId?: Types.ObjectId; // support agent

  relatedOrderId?: Types.ObjectId;
  relatedCustomOrderId?: Types.ObjectId;

  relatedShipmentId?: Types.ObjectId;
  relatedPaymentId?: Types.ObjectId;

  participantIds: Types.ObjectId[]; // buyer, artisan, admin, etc.

  attachments?: {
    url: string;
    filename?: string;
    mimeType?: string;
    sizeBytes?: number;
  }[];

  conversationThreadId?: Types.ObjectId; // ChatThread
}

export type SupportTicketDocument = HydratedDocument<ISupportTicket>;

const SupportTicketSchema = new Schema<ISupportTicket>(
  {
    code: { type: String, required: true, unique: true, index: true },
    subject: { type: String, required: true },
    description: { type: String, required: true },

    status: {
      type: String,
      enum: SUPPORT_TICKET_STATUS,
      default: "OPEN",
      index: true,
    },
    priority: {
      type: String,
      enum: SUPPORT_TICKET_PRIORITY,
      default: "MEDIUM",
      index: true,
    },
    category: {
      type: String,
      enum: SUPPORT_TICKET_CATEGORY,
      default: "OTHER",
      index: true,
    },

    openedById: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    openedForUserId: { type: Schema.Types.ObjectId, ref: "User" },
    assignedToId: { type: Schema.Types.ObjectId, ref: "User", index: true },

    relatedOrderId: { type: Schema.Types.ObjectId, ref: "Order" },
    relatedCustomOrderId: {
      type: Schema.Types.ObjectId,
      ref: "CustomOrder",
    },

    relatedShipmentId: { type: Schema.Types.ObjectId, ref: "Shipment" },
    relatedPaymentId: { type: Schema.Types.ObjectId, ref: "Payment" },

    participantIds: [
      { type: Schema.Types.ObjectId, ref: "User", required: true },
    ],

    attachments: {
      type: [
        {
          url: { type: String, required: true },
          filename: String,
          mimeType: String,
          sizeBytes: Number,
          _id: false,
        },
      ],
      default: [],
    },

    conversationThreadId: {
      type: Schema.Types.ObjectId,
      ref: "ChatThread",
      index: true,
    },
  },
  { timestamps: true },
);

SupportTicketSchema.index({ status: 1, priority: 1 });
SupportTicketSchema.index({ openedById: 1, createdAt: -1 });

export const SupportTicketModel =
  models.SupportTicket ||
  model<ISupportTicket>("SupportTicket", SupportTicketSchema);
