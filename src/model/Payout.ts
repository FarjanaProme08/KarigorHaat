import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { Money, MoneySchema } from "./shared";

/* =========================================================
 * Artisan Payouts
 * =======================================================*/

export const ARTISAN_PAYOUT_STATUS = [
    "PENDING",      // Earnings accumulated, not yet requested
    "REQUESTED",    // Artisan requested payout
    "PROCESSING",   // Admin processing
    "COMPLETED",    // Payout sent
    "REJECTED",     // Request rejected
] as const;
export type ArtisanPayoutStatus = (typeof ARTISAN_PAYOUT_STATUS)[number];

export interface IPayoutOrder {
    orderId: Types.ObjectId;
    orderCode: string;
    orderTotal: Money;
    platformFee: Money;
    artisanEarning: Money;
    deliveredAt: Date;
}

const PayoutOrderSchema = new Schema<IPayoutOrder>(
    {
        orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true },
        orderCode: { type: String, required: true },
        orderTotal: { type: MoneySchema, required: true },
        platformFee: { type: MoneySchema, required: true },
        artisanEarning: { type: MoneySchema, required: true },
        deliveredAt: { type: Date, required: true },
    },
    { _id: false }
);

export interface IPayout {
    artisanId: Types.ObjectId;
    orders: IPayoutOrder[];
    totalEarnings: Money;
    totalPlatformFee: Money;
    netAmount: Money;
    status: ArtisanPayoutStatus;
    requestedAt?: Date;
    processedAt?: Date;
    completedAt?: Date;
    adminNote?: string;
    transactionRef?: string;

}

export type PayoutDocument = HydratedDocument<IPayout>;

const PayoutSchema = new Schema<IPayout>(
    {
        artisanId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        orders: { type: [PayoutOrderSchema], default: [] },
        totalEarnings: { type: MoneySchema, required: true },
        totalPlatformFee: { type: MoneySchema, required: true },
        netAmount: { type: MoneySchema, required: true },
        status: {
            type: String,
            enum: ARTISAN_PAYOUT_STATUS,
            default: "PENDING",
            index: true,
        },
        requestedAt: Date,
        processedAt: Date,
        completedAt: Date,
        adminNote: String,
        transactionRef: String,

    },
    { timestamps: true }
);

// Find pending payouts for artisan
PayoutSchema.index({ artisanId: 1, status: 1 });

export const PayoutModel =
    models.Payout || model<IPayout>("Payout", PayoutSchema);
