import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { FraudAlertModel } from "@/model/FraudAlert";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/fraud-alerts
 * Fetch fraud alerts with filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const status = searchParams.get("status");

        const query: FilterQuery<any> = {};

        if (status && status !== "all") {
            query.status = status;
        }

        const skip = (page - 1) * limit;

        const alerts = await FraudAlertModel.find(query)
            .populate("assignedToId", "firstName lastName")
            .sort({ riskScore: -1, createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const total = await FraudAlertModel.countDocuments(query);

        return successResponse({
            alerts,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Fetch fraud alerts error:", error);
        return errorResponse(error.message || "Failed to fetch alerts", 500);
    }
}

/**
 * PATCH /api/admin/fraud-alerts
 * Resolve or dismiss a fraud alert
 */
export async function PATCH(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const body = await request.json();
        const { alertId, action, note } = body;

        if (!alertId || !action) {
            return errorResponse("Missing required fields", 400);
        }

        await dbConnect();

        let update: any = {
            resolutionNote: note,
            resolvedAt: new Date(),
            assignedToId: session.user.id,
        };

        switch (action) {
            case "dismiss":
                update.status = "DISMISSED";
                break;
            case "confirm_fraud":
                update.status = "CONFIRMED_FRAUD";
                break;
            case "investigate":
                update.status = "INVESTIGATING";
                delete update.resolvedAt; // Still open
                break;
            default:
                return errorResponse("Invalid action", 400);
        }

        const alert = await FraudAlertModel.findByIdAndUpdate(alertId, update, {
            new: true,
        }).populate("assignedToId", "firstName lastName");

        if (!alert) {
            return errorResponse("Alert not found", 404);
        }

        return successResponse({
            alert,
            message: "Alert updated successfully",
        });
    } catch (error: any) {
        console.error("Update fraud alert error:", error);
        return errorResponse(error.message || "Failed to update alert", 500);
    }
}
