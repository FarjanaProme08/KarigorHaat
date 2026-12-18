import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { ShipmentModel } from "@/model/Shipment";
import { errorResponse, successResponse, requireAuth, validateObjectId } from "@/lib/api-utils";

// GET /api/orders/[id] - Get order details
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await requireAuth(request);
        await dbConnect();

        if (!validateObjectId(id)) {
            return errorResponse("Invalid order ID", 400);
        }

        const order = await OrderModel.findOne({ _id: id, isDeleted: false })
            .populate("buyerId", "firstName lastName email mobile")
            .populate("items.artisanId", "firstName lastName email artisanMetadata")
            .lean() as any;

        if (!order) {
            return errorResponse("Order not found", 404);
        }

        // Check access permissions
        const isOwner = order.buyerId._id.toString() === session.user.id;
        const isArtisan = order.items.some(
            (item: any) => item.artisanId._id.toString() === session.user.id
        );
        const isAdmin = session.user.role === "ADMIN";

        if (!isOwner && !isArtisan && !isAdmin) {
            return errorResponse("You don't have permission to view this order", 403);
        }

        // Get shipments for this order
        const shipments = await ShipmentModel.find({ orderId: id }).lean();

        return successResponse({
            order,
            shipments,
        });
    } catch (error: any) {
        console.error("Get order error:", error);
        return errorResponse(error.message || "Failed to fetch order", 500);
    }
}
