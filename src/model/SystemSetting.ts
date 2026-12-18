import { Schema, model, models, HydratedDocument } from "mongoose";

/* =========================================================
 * System Settings (Singleton)
 * =======================================================*/

export interface ISystemSetting {
    platformFeePercent: number; // e.g., 5.0 for 5%
    maintenanceMode: boolean;
    announcement?: {
        enabled: boolean;
        message: string;
        type: "INFO" | "WARNING" | "CRITICAL";
    };
    featuredArtisanIds: string[]; // List of curated artisans
    bannerImages: { url: string; link?: string }[];
}

export type SystemSettingDocument = HydratedDocument<ISystemSetting>;

const SystemSettingSchema = new Schema<ISystemSetting>(
    {
        platformFeePercent: { type: Number, default: 5.0 },
        maintenanceMode: { type: Boolean, default: false },
        announcement: {
            enabled: { type: Boolean, default: false },
            message: String,
            type: {
                type: String,
                enum: ["INFO", "WARNING", "CRITICAL"],
                default: "INFO",
            },
        },
        featuredArtisanIds: [{ type: String }],
        bannerImages: [
            {
                url: { type: String, required: true },
                link: String,
            },
        ],
    },
    { timestamps: true }
);

// Ensure only one document exists
export const SystemSettingModel =
    models.SystemSetting ||
    model<ISystemSetting>("SystemSetting", SystemSettingSchema);
