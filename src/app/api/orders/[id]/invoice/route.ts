import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import {
    errorResponse,
    requireAuth,
    validateObjectId,
} from "@/lib/api-utils";

// GET /api/orders/[id]/invoice - Generate invoice for order
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAuth(request);
        const { id } = await params;

        if (!validateObjectId(id)) {
            return errorResponse("Invalid order ID", 400);
        }

        await dbConnect();

        const order = await OrderModel.findById(id)
            .populate("buyerId", "firstName lastName email mobile")
            .populate("items.artisanId", "firstName lastName email")
            .lean() as any;

        if (!order) {
            return errorResponse("Order not found", 404);
        }

        const userRole = session.user.role;
        const userId = session.user.id;

        // Only artisan (for their items) or admin can generate invoice
        // Buyers CANNOT generate invoices
        const isArtisan = order.items.some(
            (item: any) => item.artisanId._id.toString() === userId
        );
        const isAdmin = userRole === "ADMIN";

        if (!isArtisan && !isAdmin) {
            return errorResponse(
                "Only artisans and administrators can generate invoices",
                403
            );
        }

        // Generate invoice HTML
        const invoiceDate = new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        const orderDate = new Date(order.createdAt).toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
        });

        // Get artisan names for items
        const artisanNames = [...new Set(
            order.items.map((item: any) =>
                `${item.artisanId.firstName} ${item.artisanId.lastName}`
            )
        )].join(", ");

        const buyerName = order.buyerName ||
            `${order.buyerId?.firstName || ""} ${order.buyerId?.lastName || ""}`.trim() ||
            "Customer";

        const invoiceHTML = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice - ${order.code}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f5f5f5; padding: 20px; }
        .invoice { max-width: 800px; margin: 0 auto; background: white; padding: 40px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; border-bottom: 2px solid #10b981; padding-bottom: 20px; }
        .logo { font-size: 28px; font-weight: bold; color: #10b981; }
        .invoice-title { text-align: right; }
        .invoice-title h1 { font-size: 32px; color: #333; margin-bottom: 5px; }
        .invoice-title p { color: #666; }
        .info-section { display: flex; justify-content: space-between; margin-bottom: 30px; }
        .info-block { flex: 1; }
        .info-block h3 { color: #10b981; font-size: 14px; text-transform: uppercase; margin-bottom: 10px; }
        .info-block p { color: #333; line-height: 1.6; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background: #10b981; color: white; padding: 12px; text-align: left; }
        td { padding: 12px; border-bottom: 1px solid #eee; }
        .text-right { text-align: right; }
        .totals { margin-left: auto; width: 300px; }
        .totals-row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #eee; }
        .totals-row.grand { font-weight: bold; font-size: 18px; color: #10b981; border-top: 2px solid #10b981; border-bottom: none; padding-top: 15px; }
        .footer { margin-top: 40px; text-align: center; color: #666; font-size: 12px; border-top: 1px solid #eee; padding-top: 20px; }
        .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
        .status-pending { background: #fef3c7; color: #92400e; }
        .status-processing { background: #dbeafe; color: #1e40af; }
        .status-shipped { background: #e0e7ff; color: #3730a3; }
        .status-delivered { background: #d1fae5; color: #065f46; }
        .status-canceled { background: #fee2e2; color: #991b1b; }
        @media print { body { background: white; padding: 0; } .invoice { box-shadow: none; } }
    </style>
</head>
<body>
    <div class="invoice">
        <div class="header">
            <div class="logo">
                <img src="/logo.png" alt="Sampurna" style="height: 50px; margin-bottom: 8px;" onerror="this.style.display='none'">
                <div style="font-size: 12px; color: #666;">Sampurna Ltd.</div>
            </div>
            <div class="invoice-title">
                <h1>INVOICE</h1>
                <p style="font-size: 18px; font-weight: bold; color: #10b981; margin-bottom: 5px;">Order No: ${order.code}</p>
                <p>Invoice Date: ${invoiceDate}</p>
            </div>
        </div>

        <div class="info-section">
            <div class="info-block">
                <h3>Bill To</h3>
                <p><strong>${buyerName}</strong></p>
                <p>${order.shippingAddress?.line1 || ""}</p>
                <p>${order.shippingAddress?.city || ""}, ${order.shippingAddress?.district || ""}</p>
                <p>${order.shippingAddress?.country || "Bangladesh"}</p>
                <p>Phone: ${order.buyerPhone || order.buyerId?.mobile || "N/A"}</p>
            </div>
            <div class="info-block" style="text-align: right;">
                <h3>Order Details</h3>
                <p><strong>Order Date:</strong> ${orderDate}</p>
                <p><strong>Status:</strong> <span class="status-badge status-${order.status.toLowerCase()}">${order.status}</span></p>
                <p><strong>Payment:</strong> ${order.paymentMethod || "COD"} (${order.paymentStatus || "PENDING"})</p>
            </div>
        </div>

        <div class="info-section">
            <div class="info-block">
                <h3>Artisan(s)</h3>
                <p>${artisanNames}</p>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th class="text-right">Qty</th>
                    <th class="text-right">Unit Price</th>
                    <th class="text-right">Subtotal</th>
                </tr>
            </thead>
            <tbody>
                ${order.items.map((item: any) => `
                <tr>
                    <td>${item.productTitle}</td>
                    <td>${item.productCategory || "N/A"}</td>
                    <td class="text-right">${item.quantity}</td>
                    <td class="text-right">৳${item.unitPrice?.amount?.toLocaleString() || 0}</td>
                    <td class="text-right">৳${item.subtotal?.amount?.toLocaleString() || 0}</td>
                </tr>
                `).join("")}
            </tbody>
        </table>

        <div class="totals">
            <div class="totals-row">
                <span>Subtotal:</span>
                <span>৳${order.totals?.itemsTotal?.amount?.toLocaleString() || 0}</span>
            </div>
            <div class="totals-row">
                <span>Shipping:</span>
                <span>৳${order.totals?.shippingFee?.amount?.toLocaleString() || 0}</span>
            </div>
            <div class="totals-row grand">
                <span>Grand Total:</span>
                <span>৳${order.totals?.grandTotal?.amount?.toLocaleString() || 0}</span>
            </div>
        </div>

        <div class="footer">
            <p style="font-weight: bold; margin-bottom: 10px;">Thank you for shopping with Sampurna!</p>
            <p style="font-size: 11px; color: #888; margin-bottom: 5px;">
                <strong>Sampurna Ltd.</strong><br>
                BRAC University, Kha 224 Pragati Sarani, Merul Badda, Dhaka 1212, Bangladesh
            </p>
            <p style="font-size: 11px; color: #888;">support@sampurna.com</p>
            <p style="margin-top: 15px; font-size: 10px; color: #aaa;">This is a system-generated invoice.</p>
        </div>
    </div>
    <script>window.onload = function() { window.print(); }</script>
</body>
</html>
        `;

        return new Response(invoiceHTML, {
            headers: {
                "Content-Type": "text/html; charset=utf-8",
            },
        });
    } catch (error: any) {
        console.error("Invoice generation error:", error);
        return errorResponse(error.message || "Failed to generate invoice", 500);
    }
}
