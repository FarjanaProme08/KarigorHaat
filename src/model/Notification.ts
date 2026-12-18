import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { Money, MoneySchema } from "./shared";

/* =========================================================
 * Notification System
 * =======================================================*/

export const NOTIFICATION_TYPE = [
    "ORDER_PLACED",
    "ORDER_SHIPPED",
    "ORDER_DELIVERED",
    "PAYMENT_RECEIVED",
    "PAYOUT_REQUESTED",
    "PAYOUT_COMPLETED",
    "STATUS_UPDATED",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPE)[number];

export interface INotification {
    userId: Types.ObjectId;
    type: NotificationType;
    title: string;
    message: string;
    orderId?: Types.ObjectId;
    payoutId?: Types.ObjectId;
    isRead: boolean;
}

export type NotificationDocument = HydratedDocument<INotification>;

const NotificationSchema = new Schema<INotification>(
    {
        userId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        type: {
            type: String,
            enum: NOTIFICATION_TYPE,
            required: true,
        },
        title: { type: String, required: true },
        message: { type: String, required: true },
        orderId: { type: Schema.Types.ObjectId, ref: "Order" },
        payoutId: { type: Schema.Types.ObjectId, ref: "Payout" },
        isRead: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// User's unread notifications
NotificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const NotificationModel =
    models.Notification || model<INotification>("Notification", NotificationSchema);
