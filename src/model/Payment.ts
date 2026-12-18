import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  Money,
  MoneySchema,
  PAYMENT_STATUS,
  PAYMENT_TYPE,
  PaymentStatus,
  PaymentType,
} from "./shared";

/* =========================================================
 * Payments (Gateway + MFS)
 * =======================================================*/

export interface IPayment {
  type: PaymentType;
  status: PaymentStatus;

  amount: Money;

  payerId?: Types.ObjectId; // buyer / artisan
  payeeId?: Types.ObjectId; // platform / artisan

  orderId?: Types.ObjectId;


  gateway: "BKASH" | "NAGAD" | "SSLCOMMERZ" | "STRIPE" | "PAYPAL" | "MANUAL";
  gatewayPaymentId?: string;
  gatewaySessionId?: string;
  gatewayRawPayload?: unknown; // store JSON from gateway, if needed

  mfsProvider?: "BKASH" | "NAGAD" | "ROCKET" | "UPAY" | "OTHER";
  mfsPhoneNumber?: string;

  isRefund: boolean;
  refundedPaymentId?: Types.ObjectId;
}

export type PaymentDocument = HydratedDocument<IPayment>;

const PaymentSchema = new Schema<IPayment>(
  {
    type: { type: String, enum: PAYMENT_TYPE, required: true, index: true },
    status: {
      type: String,
      enum: PAYMENT_STATUS,
      required: true,
      index: true,
    },
    amount: { type: MoneySchema, required: true },
    payerId: { type: Schema.Types.ObjectId, ref: "User" },
    payeeId: { type: Schema.Types.ObjectId, ref: "User" },
    orderId: { type: Schema.Types.ObjectId, ref: "Order", index: true },

    gateway: {
      type: String,
      enum: ["BKASH", "NAGAD", "SSLCOMMERZ", "STRIPE", "PAYPAL", "MANUAL"],
      required: true,
    },
    gatewayPaymentId: { type: String, index: true },
    gatewaySessionId: String,
    gatewayRawPayload: Schema.Types.Mixed,
    mfsProvider: {
      type: String,
      enum: ["BKASH", "NAGAD", "ROCKET", "UPAY", "OTHER"],
    },
    mfsPhoneNumber: String,
    isRefund: { type: Boolean, default: false },
    refundedPaymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
  },
  { timestamps: true }
);

PaymentSchema.index({ type: 1, status: 1 });

export const PaymentModel =
  models.Payment || model<IPayment>("Payment", PaymentSchema);
