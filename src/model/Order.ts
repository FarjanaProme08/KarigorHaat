import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  Address,
  AddressSchema,
  Money,
  MoneySchema,
  ORDER_STATUS,
  OrderStatus,
  ORDER_PAYMENT_METHOD,
  OrderPaymentMethod,
  COD_PAYMENT_STATUS,
  CodPaymentStatus,
  PAYOUT_STATUS,
  PayoutStatus,
} from "./shared";

/* =========================================================
 * Order, Order Lifecycle & Payouts
 * =======================================================*/

export interface OrderItem {
  productId: Types.ObjectId;
  artisanId: Types.ObjectId;

  // Snapshot fields for history
  productTitle: string;
  productCategory: string;

  unitPrice: Money;
  quantity: number;
  subtotal: Money;
}
const OrderItemSchema = new Schema<OrderItem>(
  {
    productId: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    artisanId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    productTitle: { type: String, required: true },
    productCategory: { type: String, required: true },
    unitPrice: { type: MoneySchema, required: true },
    quantity: { type: Number, required: true, min: 1 },
    subtotal: { type: MoneySchema, required: true },
  },
  { _id: false },
);

export interface OrderStatusHistory {
  status: OrderStatus;
  changedAt: Date;
  changedBy?: Types.ObjectId; // admin / system user
  note?: string;
}
const OrderStatusHistorySchema = new Schema<OrderStatusHistory>(
  {
    status: { type: String, enum: ORDER_STATUS, required: true },
    changedAt: { type: Date, default: Date.now },
    changedBy: { type: Schema.Types.ObjectId, ref: "User" },
    note: String,
  },
  { _id: false },
);

export interface ArtisanPayoutSummary {
  artisanId: Types.ObjectId;
  amount: Money;
  status: PayoutStatus;
  releasedAt?: Date;
  paymentId?: Types.ObjectId; // reference to Payment doc
}
const ArtisanPayoutSummarySchema = new Schema<ArtisanPayoutSummary>(
  {
    artisanId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: { type: MoneySchema, required: true },
    status: { type: String, enum: PAYOUT_STATUS, default: "PENDING" },
    releasedAt: Date,
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
  },
  { _id: false },
);

export interface IOrder {
  code: string; // human-readable order code e.g. SP-241213-000001

  buyerId: Types.ObjectId;
  buyerName: string;
  buyerPhone: string;
  items: OrderItem[];

  status: OrderStatus;
  statusHistory: OrderStatusHistory[];

  paymentMethod: OrderPaymentMethod;
  paymentStatus: CodPaymentStatus;

  totals: {
    itemsTotal: Money;
    shippingFee?: Money;
    platformFee?: Money;
    discount?: Money;
    grandTotal: Money;
  };

  grossAmount?: number;
  appliedFeeRate?: number;
  platformFeeAmount?: number;
  netArtisanPayout?: number;

  shippingAddress: Address;

  paymentIds?: Types.ObjectId[];
  shipmentIds?: Types.ObjectId[];

  artisanPayouts?: ArtisanPayoutSummary[];

  customOrderId?: Types.ObjectId; // if this order is for a custom project



  couponId?: Types.ObjectId; // reference to Coupon doc
  couponCode?: string; // snapshot of the coupon code used

  isDeleted: boolean;
}

export type OrderDocument = HydratedDocument<IOrder>;

const OrderSchema = new Schema<IOrder>(
  {
    code: { type: String, required: true, unique: true, index: true },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    buyerName: { type: String, required: true },
    buyerPhone: { type: String, required: true },
    items: { type: [OrderItemSchema], required: true },
    status: {
      type: String,
      enum: ORDER_STATUS,
      default: "PROCESSING",
      index: true,
    },
    statusHistory: { type: [OrderStatusHistorySchema], default: [] },
    paymentMethod: {
      type: String,
      enum: ORDER_PAYMENT_METHOD,
      default: "COD",
    },
    paymentStatus: {
      type: String,
      enum: COD_PAYMENT_STATUS,
      default: "PENDING",
      index: true,
    },
    totals: {
      itemsTotal: { type: MoneySchema, required: true },
      shippingFee: MoneySchema,
      platformFee: MoneySchema,
      discount: MoneySchema,
      grandTotal: { type: MoneySchema, required: true },
    },
    grossAmount: { type: Number },
    appliedFeeRate: { type: Number },
    platformFeeAmount: { type: Number },
    netArtisanPayout: { type: Number },
    shippingAddress: { type: AddressSchema, required: true },
    paymentIds: [{ type: Schema.Types.ObjectId, ref: "Payment" }],
    shipmentIds: [{ type: Schema.Types.ObjectId, ref: "Shipment" }],
    artisanPayouts: [ArtisanPayoutSummarySchema],
    customOrderId: { type: Schema.Types.ObjectId, ref: "CustomOrder" },

    couponId: { type: Schema.Types.ObjectId, ref: "Coupon" },
    couponCode: { type: String },
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Buyer order history
OrderSchema.index({ buyerId: 1, createdAt: -1 });

export const OrderModel = models.Order || model<IOrder>("Order", OrderSchema);
