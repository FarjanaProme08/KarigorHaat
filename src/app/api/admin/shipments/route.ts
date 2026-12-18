import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ShipmentModel } from "@/model/Shipment";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/shipments
 * Fetch shipments with filtering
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
        const search = searchParams.get("search");

        const query: FilterQuery<any> = {};

        if (status && status !== "all") {
            query.status = status;
        }

        if (search) {
            query.trackingNumber = { $regex: search, $options: "i" };
        }

        const skip = (page - 1) * limit;

        const shipments = await ShipmentModel.find(query)
            .populate("orderId", "code")
            .populate("artisanId", "firstName lastName")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const total = await ShipmentModel.countDocuments(query);

        return successResponse({
            shipments,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Fetch shipments error:", error);
        return errorResponse(error.message || "Failed to fetch shipments", 500);
    }
}

/**
 * PATCH /api/admin/shipments
 * Update shipment status or tracking
 */
export async function PATCH(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const body = await request.json();
        const { shipmentId, status, trackingUrl, description, locationText } = body;

        if (!shipmentId) {
            return errorResponse("Missing shipment ID", 400);
        }

        await dbConnect();

        const update: any = {};
        const historyItem: any = {
            changedAt: new Date(),
        };

        if (status) {
            update.status = status;
            historyItem.status = status;
            if (status === "DELIVERED") {
                update.deliveredAt = new Date();
            }
        }

        if (trackingUrl) update.trackingUrl = trackingUrl;
        if (description) historyItem.description = description;
        if (locationText) historyItem.locationText = locationText;

        const shipment = await ShipmentModel.findByIdAndUpdate(
            shipmentId,
            {
                $set: update,
                $push: { statusHistory: historyItem },
            },
            { new: true }
        )
            .populate("orderId", "code")
            .populate("artisanId", "firstName lastName");

        if (!shipment) {
            return errorResponse("Shipment not found", 404);
        }

        return successResponse({
            shipment,
            message: "Shipment updated successfully",
        });
    } catch (error: any) {
        console.error("Update shipment error:", error);
        return errorResponse(error.message || "Failed to update shipment", 500);
    }
}
