import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { ShipmentModel } from "@/model/Shipment";
import { NotificationModel } from "@/model/Notification";
import { errorResponse, successResponse, requireArtisan, validateObjectId } from "@/lib/api-utils";
import { z } from "zod";

const ShipOrderSchema = z.object({
    courierName: z.string().min(1, "Courier name is required"),
    trackingNumber: z.string().min(1, "Tracking number is required"),
    trackingUrl: z.string().url().optional(),
    estimatedDeliveryAt: z.string().optional(),
});

// POST /api/orders/[id]/ship - Mark order as shipped
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await requireArtisan(request);
        await dbConnect();

        if (!validateObjectId(id)) {
            return errorResponse("Invalid order ID", 400);
        }

        const body = await request.json();
        const validated = ShipOrderSchema.parse(body);

        const order = await OrderModel.findOne({ _id: id, isDeleted: false });

        if (!order) {
            return errorResponse("Order not found", 404);
        }

        // Check if artisan has items in this order
        const artisanItems = order.items.filter(
            (item: any) => item.artisanId.toString() === session.user.id
        );

        if (artisanItems.length === 0) {
            return errorResponse("You don't have items in this order", 403);
        }

        // Check if order can be shipped
        if (!["PROCESSING", "PAYMENT_CONFIRMED"].includes(order.status)) {
            return errorResponse(
                `Cannot ship order with status: ${order.status}`,
                400
            );
        }

        // Create shipment record
        const shipment = await ShipmentModel.create({
            orderId: order._id,
            artisanId: session.user.id,
            courierName: validated.courierName,
            trackingNumber: validated.trackingNumber,
            trackingUrl: validated.trackingUrl,
            status: "IN_TRANSIT",
            statusHistory: [
                {
                    status: "CREATED",
                    description: "Shipment created",
                    changedAt: new Date(),
                },
                {
                    status: "IN_TRANSIT",
                    description: "Package handed to courier",
                    changedAt: new Date(),
                },
            ],
            estimatedDeliveryAt: validated.estimatedDeliveryAt
                ? new Date(validated.estimatedDeliveryAt)
                : undefined,
        });

        // Update order status
        order.status = "SHIPPED";
        order.statusHistory.push({
            status: "SHIPPED",
            changedAt: new Date(),
            changedBy: session.user.id,
            note: `Shipped via ${validated.courierName} - ${validated.trackingNumber}`,
        });
        order.shipmentIds = order.shipmentIds || [];
        order.shipmentIds.push(shipment._id);
        await order.save();

        // Notify buyer
        await NotificationModel.create({
            userId: order.buyerId,
            type: "ORDER_SHIPPED",
            title: "Your Order Has Been Shipped",
            message: `Order ${order.code} has been shipped via ${validated.courierName}. Tracking: ${validated.trackingNumber}`,
            orderId: order._id,
            isRead: false,
        });

        return successResponse(
            { order, shipment },
            "Order marked as shipped successfully"
        );
    } catch (error: any) {
        console.error("Ship order error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to ship order", 500);
    }
}
