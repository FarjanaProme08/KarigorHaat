import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { ShipmentModel } from "@/model/Shipment";
import { NotificationModel } from "@/model/Notification";
import { PayoutModel } from "@/model/Payout";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse, requireAuth, validateObjectId } from "@/lib/api-utils";

const PLATFORM_FEE_PERCENTAGE = 0.10; // 10% platform fee

// POST /api/orders/[id]/deliver - Confirm order delivery
export async function POST(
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

        const order = await OrderModel.findOne({ _id: id, isDeleted: false });

        if (!order) {
            return errorResponse("Order not found", 404);
        }

        // Check permissions - ADMIN ONLY can confirm delivery
        const isAdmin = session.user.role === "ADMIN";

        if (!isAdmin) {
            return errorResponse("Only administrators can confirm order delivery", 403);
        }

        // Check if order can be marked as delivered
        if (order.status !== "SHIPPED") {
            return errorResponse(
                `Cannot mark as delivered. Current status: ${order.status}`,
                400
            );
        }

        // Update shipment status
        await ShipmentModel.updateMany(
            { orderId: order._id },
            {
                $set: {
                    status: "DELIVERED",
                    deliveredAt: new Date(),
                },
                $push: {
                    statusHistory: {
                        status: "DELIVERED",
                        description: "Package delivered",
                        changedAt: new Date(),
                    },
                },
            }
        );

        // Update order status
        order.status = "DELIVERED";
        order.statusHistory.push({
            status: "DELIVERED",
            changedAt: new Date(),
            changedBy: session.user.id,
            note: "Confirmed by administrator",
        });
        await order.save();

        // Calculate and create payout entries for artisans (only if order is also paid)
        if (order.paymentStatus === "PAID") {
            await processArtisanPayouts(order);
        }

        // Notify buyer
        await NotificationModel.create({
            userId: order.buyerId,
            type: "ORDER_DELIVERED",
            title: "Your Order Has Been Delivered",
            message: `Order ${order.code} has been marked as delivered.`,
            orderId: order._id,
            isRead: false,
        });

        // Notify artisans
        const artisanIds = [...new Set(order.items.map((item: any) => item.artisanId.toString()))];
        for (const artisanId of artisanIds) {
            if (artisanId !== session.user.id) {
                await NotificationModel.create({
                    userId: artisanId,
                    type: "ORDER_DELIVERED",
                    title: "Order Delivered",
                    message: `Order ${order.code} has been delivered.${order.paymentStatus === "PAID" ? " Earnings added to your payout balance." : ""}`,
                    orderId: order._id,
                    isRead: false,
                });
            }
        }

        return successResponse(
            { order },
            "Order marked as delivered successfully"
        );
    } catch (error: any) {
        console.error("Deliver order error:", error);
        return errorResponse(error.message || "Failed to confirm delivery", 500);
    }
}

// Helper function to process artisan payouts
async function processArtisanPayouts(order: any) {
    // Group items by artisan
    const artisanTotals = new Map<string, number>();

    for (const item of order.items) {
        const artisanId = item.artisanId.toString();
        const current = artisanTotals.get(artisanId) || 0;
        artisanTotals.set(artisanId, current + item.subtotal.amount);
    }

    // Create or update payout entries for each artisan
    for (const [artisanId, orderTotal] of artisanTotals) {
        // 1. Calculate Platform Fee
        const platformFee = Math.round(orderTotal * PLATFORM_FEE_PERCENTAGE);

        // Initial artisan earning
        let artisanEarning = orderTotal - platformFee;

        // Find existing pending payout or create new one
        let payout = await PayoutModel.findOne({
            artisanId,
            status: "PENDING",
        });

        if (payout) {
            // Add to existing payout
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
        } else {
            // Create new payout
            const newPayoutData: any = {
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
            };

            await PayoutModel.create(newPayoutData);
        }
    }
}
