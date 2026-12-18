import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { SHIPMENT_STATUS, ShipmentStatus } from "./shared";

/* =========================================================
 * Logistics & Shipment
 * =======================================================*/

export interface ShipmentStatusHistoryItem {
  status: ShipmentStatus;
  description?: string;
  locationText?: string;
  changedAt: Date;
}
const ShipmentStatusHistoryItemSchema = new Schema<ShipmentStatusHistoryItem>(
  {
    status: {
      type: String,
      enum: SHIPMENT_STATUS,
      required: true,
    },
    description: String,
    locationText: String,
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

export interface IShipment {
  orderId: Types.ObjectId;
  artisanId?: Types.ObjectId; // if per-seller shipment
  courierName: string; // e.g., Sundarban, RedX
  trackingNumber: string;
  trackingUrl?: string;

  status: ShipmentStatus;
  statusHistory: ShipmentStatusHistoryItem[];

  estimatedDeliveryAt?: Date;
  deliveredAt?: Date;

  meta?: Record<string, unknown>; // courier-specific payload
}

export type ShipmentDocument = HydratedDocument<IShipment>;

const ShipmentSchema = new Schema<IShipment>(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    artisanId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    courierName: { type: String, required: true },
    trackingNumber: { type: String, required: true, index: true },
    trackingUrl: String,
    status: {
      type: String,
      enum: SHIPMENT_STATUS,
      default: "CREATED",
      index: true,
    },
    statusHistory: {
      type: [ShipmentStatusHistoryItemSchema],
      default: [],
    },
    estimatedDeliveryAt: Date,
    deliveredAt: Date,
    meta: Schema.Types.Mixed,
  },
  { timestamps: true }
);

export const ShipmentModel =
  models.Shipment || model<IShipment>("Shipment", ShipmentSchema);
