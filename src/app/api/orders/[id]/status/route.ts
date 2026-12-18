import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { NotificationModel } from "@/model/Notification";
import { PayoutModel } from "@/model/Payout";
import { errorResponse, successResponse, requireRole, validateObjectId } from "@/lib/api-utils";
import { z } from "zod";

const PLATFORM_FEE_PERCENTAGE = 0.10;

const UpdateStatusSchema = z.object({
    status: z.enum([
        "PENDING_PAYMENT",
        "PAYMENT_CONFIRMED",
        "PROCESSING",
        "SHIPPED",
        "DELIVERED",
        "CANCELLED",
        "REFUNDED",
    ]).optional(),
    paymentStatus: z.enum(["PENDING", "PAID"]).optional(),
    note: z.string().optional(),
});

// PATCH /api/orders/[id]/status - Admin or Artisan update order status
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
        await dbConnect();

        if (!validateObjectId(id)) {
            return errorResponse("Invalid order ID", 400);
        }

        const body = await request.json();
        const validated = UpdateStatusSchema.parse(body);

        if (!validated.status && !validated.paymentStatus) {
            return errorResponse("At least one of status or paymentStatus is required", 400);
        }

        const order = await OrderModel.findOne({ _id: id, isDeleted: false });

        if (!order) {
            return errorResponse("Order not found", 404);
        }

        const isAdmin = session.user.role === "ADMIN";
        const isArtisan = session.user.role === "ARTISAN";

        // If artisan, verify they have items in this order and can only change PENDING → PROCESSING
        if (isArtisan) {
            const hasItems = order.items.some(
                (item: any) => item.artisanId.toString() === session.user.id
            );
            if (!hasItems) {
                return errorResponse("You don't have items in this order", 403);
            }

            // Artisans can only change PENDING → PROCESSING
            if (validated.status && validated.status !== "PROCESSING") {
                return errorResponse("Artisans can only change order status to PROCESSING", 403);
            }
            if (validated.status === "PROCESSING" && order.status !== "PENDING") {
                return errorResponse("Can only process PENDING orders", 400);
            }
            // Artisans cannot change payment status
            if (validated.paymentStatus) {
                return errorResponse("Artisans cannot change payment status", 403);
            }
        }

        const updates: string[] = [];
        const previousStatus = order.status;
        const previousPaymentStatus = order.paymentStatus;

        // Update order status
        if (validated.status && validated.status !== order.status) {
            order.status = validated.status;
            order.statusHistory.push({
                status: validated.status,
                changedAt: new Date(),
                changedBy: session.user.id,
                note: validated.note || `Status changed by ${isAdmin ? "admin" : "artisan"}`,
            });
            updates.push(`Order status: ${previousStatus} → ${validated.status}`);
        }

        // Update payment status
        if (validated.paymentStatus && validated.paymentStatus !== order.paymentStatus) {
            order.paymentStatus = validated.paymentStatus;
            updates.push(`Payment status: ${previousPaymentStatus} → ${validated.paymentStatus}`);

            // If marking as paid AND delivered, process artisan payouts
            if (validated.paymentStatus === "PAID" && order.status === "DELIVERED") {
                await processArtisanPayouts(order);
            }
        }

        await order.save();

        // Notify buyer
        await NotificationModel.create({
            userId: order.buyerId,
            type: "STATUS_UPDATED",
            title: "Order Status Updated",
            message: `Order ${order.code}: ${updates.join(", ")}`,
            orderId: order._id,
            isRead: false,
        });

        // Notify artisans
        const artisanIds = [...new Set(order.items.map((item: any) => item.artisanId.toString()))];
        for (const artisanId of artisanIds) {
            await NotificationModel.create({
                userId: artisanId,
                type: "STATUS_UPDATED",
                title: "Order Status Updated",
                message: `Order ${order.code}: ${updates.join(", ")}`,
                orderId: order._id,
                isRead: false,
            });
        }

        return successResponse(
            { order, updates },
            "Order status updated successfully"
        );
    } catch (error: any) {
        console.error("Update status error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to update status", 500);
    }
}

// Helper function to process artisan payouts
async function processArtisanPayouts(order: any) {
    const artisanTotals = new Map<string, number>();

    for (const item of order.items) {
        const artisanId = item.artisanId.toString();
        const current = artisanTotals.get(artisanId) || 0;
        artisanTotals.set(artisanId, current + item.subtotal.amount);
    }

    for (const [artisanId, orderTotal] of artisanTotals) {
        const platformFee = Math.round(orderTotal * PLATFORM_FEE_PERCENTAGE);
        const artisanEarning = orderTotal - platformFee;

        let payout = await PayoutModel.findOne({
            artisanId,
            status: "PENDING",
        });

        if (payout) {
            // Check if this order is already added
            const exists = payout.orders.some((o: any) => o.orderId.toString() === order._id.toString());
            if (!exists) {
                payout.orders.push({
                    orderId: order._id,
                    orderCode: order.code,
                    orderTotal: { amount: orderTotal, currency: "BDT" },
                    platformFee: { amount: platformFee, currency: "BDT" },
                    artisanEarning: { amount: artisanEarning, currency: "BDT" },
                    deliveredAt: new Date(),
                });
                payout.totalEarnings.amount += orderTotal;
                payout.totalPlatformFee.amount += platformFee;
                payout.netAmount.amount += artisanEarning;
                await payout.save();
            }
        } else {
            await PayoutModel.create({
                artisanId,
                orders: [
                    {
                        orderId: order._id,
                        orderCode: order.code,
                        orderTotal: { amount: orderTotal, currency: "BDT" },
                        platformFee: { amount: platformFee, currency: "BDT" },
                        artisanEarning: { amount: artisanEarning, currency: "BDT" },
                        deliveredAt: new Date(),
                    },
                ],
                totalEarnings: { amount: orderTotal, currency: "BDT" },
                totalPlatformFee: { amount: platformFee, currency: "BDT" },
                netAmount: { amount: artisanEarning, currency: "BDT" },
                status: "PENDING",
            });
        }
    }
}
