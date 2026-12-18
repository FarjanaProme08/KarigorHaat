import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { NotificationModel } from "@/model/Notification";
import {
  errorResponse,
  successResponse,
  requireAuth,
  validateObjectId,
} from "@/lib/api-utils";
import { batchReleaseStock } from "@/lib/inventory.service";

// POST /api/orders/[id]/cancel - Cancel an order
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireAuth(request);
    const { id } = await params;

    if (!validateObjectId(id)) {
      return errorResponse("Invalid order ID", 400);
    }

    await dbConnect();

    const order = (await OrderModel.findById(id)
      .populate("buyerId", "firstName lastName")
      .populate("items.artisanId", "firstName lastName")
      .lean()) as any;

    if (!order) {
      return errorResponse("Order not found", 404);
    }

    const userRole = session.user.role;
    const userId = session.user.id;

    // Check authorization
    const isBuyer = order.buyerId._id.toString() === userId;
    const isArtisan = order.items.some(
      (item: any) => item.artisanId._id.toString() === userId,
    );
    const isAdmin = userRole === "ADMIN";

    if (!isBuyer && !isArtisan && !isAdmin) {
      return errorResponse("You are not authorized to cancel this order", 403);
    }

    // Check if order can be cancelled based on status and role
    const currentStatus = order.status;

    if (currentStatus === "CANCELED") {
      return errorResponse("Order is already cancelled", 400);
    }

    if (currentStatus === "DELIVERED") {
      return errorResponse("Cannot cancel a delivered order", 400);
    }

    // Buyer can only cancel if status is PENDING
    if (isBuyer && !isAdmin) {
      if (currentStatus !== "PENDING") {
        return errorResponse(
          "You can only cancel orders that are pending. Once processing starts, please contact the artisan.",
          400,
        );
      }
    }

    // Artisan can cancel PENDING or PROCESSING
    if (isArtisan && !isAdmin && !isBuyer) {
      if (!["PENDING", "PROCESSING"].includes(currentStatus)) {
        return errorResponse(
          "You can only cancel orders that are pending or processing.",
          400,
        );
      }
    }

    // Admin can cancel any order except delivered
    // (already handled above)

    // Parse request body for cancellation reason
    let reason = "No reason provided";
    try {
      const body = await request.json();
      reason = body.reason || reason;
    } catch {
      // Body parsing is optional
    }

    // Update order status
    const updatedOrder = await OrderModel.findByIdAndUpdate(
      id,
      {
        $set: { status: "CANCELED" },
        $push: {
          statusHistory: {
            status: "CANCELED",
            changedAt: new Date(),
            changedBy: userId,
            note: `Cancelled by ${userRole.toLowerCase()}: ${reason}`,
          },
        },
      },
      { new: true },
    );

    // Release reserved stock back to available stock
    try {
      await batchReleaseStock(
        order.items.map((item: any) => ({
          productId: item.productId.toString(),
          quantity: item.quantity,
        })),
      );
    } catch (stockError) {
      console.error("Failed to release stock on cancel:", stockError);
      // Don't fail the cancel — stock release is best-effort
    }

    // Notify buyer if cancelled by artisan/admin
    if (!isBuyer || isAdmin) {
      await NotificationModel.create({
        userId: order.buyerId._id,
        type: "STATUS_UPDATED",
        title: "Order Cancelled",
        message: `Your order ${order.code} has been cancelled. Reason: ${reason}`,
        orderId: order._id,
        isRead: false,
      });
    }

    // Notify artisans if cancelled by buyer/admin
    if (!isArtisan || isAdmin || isBuyer) {
      const artisanIds = new Set(
        order.items.map((item: any) => item.artisanId._id.toString()),
      );
      for (const artisanId of artisanIds) {
        if (artisanId !== userId) {
          await NotificationModel.create({
            userId: artisanId,
            type: "STATUS_UPDATED",
            title: "Order Cancelled",
            message: `Order ${order.code} has been cancelled. Reason: ${reason}`,
            orderId: order._id,
            isRead: false,
          });
        }
      }
    }

    return successResponse(
      { order: updatedOrder },
      "Order cancelled successfully",
    );
  } catch (error: any) {
    console.error("Cancel order error:", error);
    return errorResponse(error.message || "Failed to cancel order", 500);
  }
}
