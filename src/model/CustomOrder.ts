import { Schema, model, models, Types, HydratedDocument } from "mongoose";
import {
  CUSTOM_ORDER_STATUS,
  CustomOrderStatus,
  CUSTOM_ORDER_PRODUCTION_STAGE,
  CustomOrderProductionStage,
  FileAsset,
  FileAssetSchema,
  Money,
  MoneySchema,
} from "./shared";

/* =========================================================
 * Custom Order & 3D Customization
 * =======================================================*/

export interface DesignPreview3D {
  modelUrl?: string; // 3D model file
  configJson?: unknown; // viewer configuration, camera, textures
}
const DesignPreview3DSchema = new Schema<DesignPreview3D>(
  {
    modelUrl: String,
    configJson: Schema.Types.Mixed,
  },
  { _id: false }
);

export interface DesignLayer {
  name: "base" | "stitching" | "border";
  fill?: string; // color hex
  stroke?: string; // outline color
  strokeWidth?: number;
  pattern?: string; // pattern file URL
  opacity?: number;
  visible?: boolean;
}

export interface DesignState {
  productType?: string; // e.g., "nakshi-kantha", "jamdani-saree", "shokher-hari"
  layers: DesignLayer[];
  uploadedDesigns?: {
    url: string;
    publicId?: string;
    position: { x: number; y: number };
    scale: number;
    rotation: number;
  }[];
  canvasWidth?: number;
  canvasHeight?: number;
}
const DesignStateSchema = new Schema<DesignState>(
  {
    productType: String,
    layers: [
      {
        name: {
          type: String,
          enum: ["base", "stitching", "border"],
          required: true,
        },
        fill: String,
        stroke: String,
        strokeWidth: Number,
        pattern: String,
        opacity: Number,
        visible: { type: Boolean, default: true },
      },
    ],
    uploadedDesigns: [
      {
        url: { type: String, required: true },
        publicId: String,
        position: {
          x: { type: Number, required: true },
          y: { type: Number, required: true },
        },
        scale: { type: Number, default: 1 },
        rotation: { type: Number, default: 0 },
      },
    ],
    canvasWidth: Number,
    canvasHeight: Number,
  },
  { _id: false }
);

export interface AIConversationMessage {
  role: "user" | "assistant";
  message: string;
  timestamp: Date;
  appliedAction?: unknown; // The design action that was applied
}
const AIConversationMessageSchema = new Schema<AIConversationMessage>(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    message: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    appliedAction: Schema.Types.Mixed,
  },
  { _id: false }
);

export interface GigRequirementAnswer {
  question: string;
  type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
  answer?: string; // for TEXT and MULTIPLE_CHOICE
  files?: FileAsset[]; // for FILE type
  required: boolean;
}
const GigRequirementAnswerSchema = new Schema<GigRequirementAnswer>(
  {
    question: { type: String, required: true },
    type: {
      type: String,
      enum: ["TEXT", "FILE", "MULTIPLE_CHOICE"],
      required: true,
    },
    answer: String,
    files: { type: [FileAssetSchema], default: [] },
    required: { type: Boolean, default: true },
  },
  { _id: false }
);

export const SOURCE_TYPES = ["GIG", "PRODUCT", "DIRECT"] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export interface CustomizationDetail {
  textDescription?: string;
  designFiles?: FileAsset[];
  designState?: DesignState; // AI-powered design layers
  snapshotUrl?: string; // Final rendered image
  aiConversation?: AIConversationMessage[]; // Chat history with AI
  preview3D?: DesignPreview3D;
}
const CustomizationDetailSchema = new Schema<CustomizationDetail>(
  {
    textDescription: String,
    designFiles: { type: [FileAssetSchema], default: [] },
    designState: DesignStateSchema,
    snapshotUrl: String,
    aiConversation: { type: [AIConversationMessageSchema], default: [] },
    preview3D: DesignPreview3DSchema,
  },
  { _id: false }
);

export interface CustomOrderProposal {
  _id: Types.ObjectId;
  artisanId: Types.ObjectId;
  price: Money;
  estimatedDeliveryAt?: Date;
  message?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  createdAt: Date;
  updatedAt?: Date;
}
const CustomOrderProposalSchema = new Schema<CustomOrderProposal>(
  {
    artisanId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    price: { type: MoneySchema, required: true },
    estimatedDeliveryAt: Date,
    message: String,
    status: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REJECTED", "EXPIRED"],
      default: "PENDING",
    },
    createdAt: { type: Date, default: Date.now },
    updatedAt: Date,
  },
  { _id: true }
);

export interface CustomOrderMilestone {
  _id: Types.ObjectId;
  title: string;
  description?: string;
  status: "PENDING" | "IN_PROGRESS" | "COMPLETED";
  dueAt?: Date;
  completedAt?: Date;
}
const CustomOrderMilestoneSchema = new Schema<CustomOrderMilestone>(
  {
    title: { type: String, required: true },
    description: String,
    status: {
      type: String,
      enum: ["PENDING", "IN_PROGRESS", "COMPLETED"],
      default: "PENDING",
    },
    dueAt: Date,
    completedAt: Date,
  },
  { _id: true }
);

export interface CustomOrderDelivery {
  _id: Types.ObjectId;
  message: string;
  files: FileAsset[];
  deliveredAt: Date;
  isAccepted?: boolean;
  acceptedAt?: Date;
}
const CustomOrderDeliverySchema = new Schema<CustomOrderDelivery>(
  {
    message: { type: String, required: true },
    files: { type: [FileAssetSchema], default: [] },
    deliveredAt: { type: Date, default: Date.now },
    isAccepted: Boolean,
    acceptedAt: Date,
  },
  { _id: true },
);

export interface CustomOrderRevision {
  _id: Types.ObjectId;
  message: string;
  files?: FileAsset[];
  requestedAt: Date;
}
const CustomOrderRevisionSchema = new Schema<CustomOrderRevision>(
  {
    message: { type: String, required: true },
    files: { type: [FileAssetSchema], default: [] },
    requestedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

export interface ICustomOrder {
  buyerId: Types.ObjectId;
  /** When broadcast, buyer can invite multiple artisans to propose */
  isBroadcast: boolean;
  targetArtisanIds?: Types.ObjectId[];

  title: string;
  description: string;
  referenceCategory?: string; // e.g., 'Nakshi Kantha'
  referenceProductId?: Types.ObjectId;
  referenceGigId?: Types.ObjectId; // link to Gig if custom order originated from a gig

  /** How this order was initiated */
  sourceType: SourceType;

  /** Structured answers to gig requirements (when sourceType is GIG) */
  gigRequirementAnswers?: GigRequirementAnswer[];

  customization: CustomizationDetail;

  budgetMin?: Money;
  budgetMax?: Money;
  desiredDeliveryAt?: Date;

  status: CustomOrderStatus;

  proposals: CustomOrderProposal[];
  selectedProposalId?: Types.ObjectId;

  /** Once accepted, this is the definitive artisan for the order */
  activeArtisanId?: Types.ObjectId;

  milestones: CustomOrderMilestone[];

  deliveries: CustomOrderDelivery[];
  revisions: CustomOrderRevision[];
  revisionsUsed: number;

  /** Production stage tracking after quote accepted */
  productionStage?: CustomOrderProductionStage;
  productionStageHistory?: {
    stage: CustomOrderProductionStage;
    updatedBy: Types.ObjectId;
    updatedAt: Date;
    note?: string;
  }[];

  orderId?: Types.ObjectId; // link to Order for payment / logistics

  reviewId?: Types.ObjectId; // link to Review

  negotiationThreadIds?: Types.ObjectId[]; // chat threads for this custom order
}

export type CustomOrderDocument = HydratedDocument<ICustomOrder>;

const CustomOrderSchema = new Schema<ICustomOrder>(
  {
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    isBroadcast: { type: Boolean, default: false },
    targetArtisanIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    title: { type: String, required: true },
    description: { type: String, required: true },
    referenceCategory: String,
    referenceProductId: { type: Schema.Types.ObjectId, ref: "Product" },
    referenceGigId: { type: Schema.Types.ObjectId, ref: "Gig", index: true },
    sourceType: {
      type: String,
      enum: SOURCE_TYPES,
      default: "DIRECT",
    },
    gigRequirementAnswers: { type: [GigRequirementAnswerSchema], default: undefined },
    customization: { type: CustomizationDetailSchema, required: true },
    budgetMin: MoneySchema,
    budgetMax: MoneySchema,
    desiredDeliveryAt: Date,
    status: {
      type: String,
      enum: CUSTOM_ORDER_STATUS,
      default: "WAITING_FOR_QUOTES",
      index: true,
    },
    proposals: { type: [CustomOrderProposalSchema], default: [] },
    selectedProposalId: { type: Schema.Types.ObjectId },
    activeArtisanId: { type: Schema.Types.ObjectId, ref: "User" },
    milestones: { type: [CustomOrderMilestoneSchema], default: [] },
    deliveries: { type: [CustomOrderDeliverySchema], default: [] },
    revisions: { type: [CustomOrderRevisionSchema], default: [] },
    revisionsUsed: { type: Number, default: 0 },
    productionStage: {
      type: String,
      enum: CUSTOM_ORDER_PRODUCTION_STAGE,
    },
    productionStageHistory: [{
      stage: { type: String, enum: CUSTOM_ORDER_PRODUCTION_STAGE, required: true },
      updatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
      updatedAt: { type: Date, default: Date.now },
      note: String,
    }],
    orderId: { type: Schema.Types.ObjectId, ref: "Order" },
    reviewId: { type: Schema.Types.ObjectId, ref: "Review" },
    negotiationThreadIds: [{ type: Schema.Types.ObjectId, ref: "ChatThread" }],
  },
  { timestamps: true }
);

CustomOrderSchema.index({ buyerId: 1, status: 1 });
CustomOrderSchema.index({ activeArtisanId: 1, status: 1 });

export const CustomOrderModel =
  models.CustomOrder || model<ICustomOrder>("CustomOrder", CustomOrderSchema);
