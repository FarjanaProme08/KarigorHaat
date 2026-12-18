import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { ProductModel } from "@/model/Product";
import { requireAuth } from "@/lib/api-utils";

/**
 * One-time cleanup endpoint to release reserved stock from failed/cancelled orders
 * DELETE THIS FILE after running once
 *
 * To use: Visit /api/admin/cleanup-stock in your browser (must be logged in as admin)
 */
export async function GET(req: NextRequest) {
    try {
        // Require admin authentication
        const session = await requireAuth(req);
        if (session.user.role !== "ADMIN") {
            return NextResponse.json({ error: "Admin access required" }, { status: 403 });
        }

        await dbConnect();

        console.log("🔍 Finding failed/cancelled orders with unreleased stock...");

        // Find all orders with PENDING or FAILED payment status
        const failedOrders = await OrderModel.find({
            paymentStatus: { $in: ["PENDING", "FAILED"] },
            isDeleted: false,
        });

        console.log(`📋 Found ${failedOrders.length} failed/pending orders`);

        let totalProductsUpdated = 0;
        let totalStockReleased = 0;
        const updates: any[] = [];

        for (const order of failedOrders) {
            console.log(`🔄 Processing order ${order.code}...`);

            for (const item of order.items) {
                const product = await ProductModel.findById(item.productId);

                if (!product || !product.manageStock) {
                    continue;
                }

                const reservedQty = product.reservedQuantity || 0;

                if (reservedQty >= item.quantity) {
                    const oldStock = product.stockQuantity;
                    const oldReserved = reservedQty;

                    // Release the stock
                    product.stockQuantity += item.quantity;
                    product.reservedQuantity = Math.max(0, reservedQty - item.quantity);

                    await product.save();

                    totalProductsUpdated++;
                    totalStockReleased += item.quantity;

                    updates.push({
                        order: order.code,
                        product: item.productTitle,
                        released: item.quantity,
                        stockBefore: oldStock,
                        stockAfter: product.stockQuantity,
                        reservedBefore: oldReserved,
                        reservedAfter: product.reservedQuantity,
                    });

                    console.log(`✅ ${item.productTitle}: Released ${item.quantity} units`);
                }
            }
        }

        return NextResponse.json({
            success: true,
            message: "Stock cleanup completed successfully",
            summary: {
                ordersProcessed: failedOrders.length,
                productsUpdated: totalProductsUpdated,
                totalStockReleased,
            },
            updates,
        });

    } catch (error: any) {
        console.error("❌ Error during stock cleanup:", error);
        return NextResponse.json(
            { error: error.message || "Cleanup failed" },
            { status: 500 }
        );
    }
}
