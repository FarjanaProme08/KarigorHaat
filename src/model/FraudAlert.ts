import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import { FRAUD_ENTITY_TYPE, FraudEntityType } from "./shared";

/* =========================================================
 * Fraud Detection Flags
 * =======================================================*/

export interface IFraudAlert {
  entityType: FraudEntityType;
  entityId: Types.ObjectId; // Order / Payment

  riskScore: number; // 0–100
  reasonCodes: string[]; // e.g. ['MULTIPLE_FAILED_PAYMENTS']
  description?: string;

  status: "OPEN" | "INVESTIGATING" | "DISMISSED" | "CONFIRMED_FRAUD";
  assignedToId?: Types.ObjectId; // admin / trust team
  resolvedAt?: Date;
  resolutionNote?: string;
}

export type FraudAlertDocument = HydratedDocument<IFraudAlert>;

const FraudAlertSchema = new Schema<IFraudAlert>(
  {
    entityType: {
      type: String,
      enum: FRAUD_ENTITY_TYPE,
      required: true,
      index: true,
    },
    entityId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    reasonCodes: [{ type: String }],
    description: String,
    status: {
      type: String,
      enum: ["OPEN", "INVESTIGATING", "DISMISSED", "CONFIRMED_FRAUD"],
      default: "OPEN",
      index: true,
    },
    assignedToId: { type: Schema.Types.ObjectId, ref: "User" },
    resolvedAt: Date,
    resolutionNote: String,
  },
  { timestamps: true }
);

FraudAlertSchema.index({ entityType: 1, entityId: 1 });

export const FraudAlertModel =
  models.FraudAlert || model<IFraudAlert>("FraudAlert", FraudAlertSchema);
