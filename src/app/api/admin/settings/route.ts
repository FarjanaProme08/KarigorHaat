import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { SystemSettingModel } from "@/model/SystemSetting";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/admin/settings
 * Fetch current system settings
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        await dbConnect();

        // Fetch singular settings document
        let settings = await SystemSettingModel.findOne({});

        // Initialize defaults if not exists
        if (!settings) {
            settings = await SystemSettingModel.create({
                platformFeePercent: 5.0,
                maintenanceMode: false,
                announcement: { enabled: false },
                featuredArtisanIds: [],
                bannerImages: [],
            });
        }

        return successResponse({ settings });
    } catch (error: any) {
        console.error("Fetch settings error:", error);
        return errorResponse(error.message || "Failed to fetch settings", 500);
    }
}

/**
 * PUT /api/admin/settings
 * Update system settings
 */
export async function PUT(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const body = await request.json();

        await dbConnect();

        // Update the singular document (upsert)
        const settings = await SystemSettingModel.findOneAndUpdate({}, body, {
            new: true,
            upsert: true,
            setDefaultsOnInsert: true,
        });

        return successResponse({
            settings,
            message: "Settings updated successfully",
        });
    } catch (error: any) {
        console.error("Update settings error:", error);
        return errorResponse(error.message || "Failed to update settings", 500);
    }
}
