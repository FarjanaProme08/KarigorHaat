import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { resolveProductImage } from "@/lib/media";
import { requireAuth } from "@/lib/api-utils";

/**
 * GET /api/orders/[id]/items
 * Fetch order items to restore cart from failed order
 */
export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth(req);
        await dbConnect();

        const { id } = await params;
        const order = await OrderModel.findById(id);

        if (!order) {
            return NextResponse.json(
                { error: "Order not found" },
                { status: 404 }
            );
        }

        // Verify order belongs to user
        if (order.buyerId.toString() !== session.user.id) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 403 }
            );
        }

        // Return cart-formatted items
        const cartItems = order.items.map((item: any) => ({
            id: item.productId.toString(),
            productId: item.productId.toString(),
            title: item.productTitle,
            price: item.unitPrice.amount,
            currency: item.unitPrice.currency,
            quantity: item.quantity,
            image: resolveProductImage(item.productImage, item.productCategory, item.productTitle),
            artisanName: item.artisanName || "Unknown Artisan",
        }));

        return NextResponse.json({
            success: true,
            items: cartItems,
            orderCode: order.code,
        });
    } catch (error: any) {
        console.error("Error fetching order items:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch order items" },
            { status: 500 }
        );
    }
}
