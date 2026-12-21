import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { PaymentModel } from "@/model/Payment";
import { sslCommerz } from "@/lib/sslcommerz";
import { z } from "zod";
import {
    generateSecureTransactionId,
    sanitizeSSLCommerzResponse
} from "@/lib/sslcommerz-security";

const initPaymentSchema = z.object({
    orderId: z.string().min(1, "Order ID is required"),
});

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const body = await req.json();
        const { orderId } = initPaymentSchema.parse(body);

        await dbConnect();

        // Find the order
        const order = await OrderModel.findById(orderId);

        if (!order) {
            return NextResponse.json(
                { message: "Order not found" },
                { status: 404 }
            );
        }

        // Verify the order belongs to the current user
        if (order.buyerId.toString() !== session.user.id) {
            return NextResponse.json(
                { message: "Unauthorized - Order does not belong to you" },
                { status: 403 }
            );
        }

        // Check if order is already paid
        if (order.paymentStatus === "PAID") {
            return NextResponse.json(
                { message: "Order is already paid" },
                { status: 400 }
            );
        }

        // Check if order is cancelled
        if (order.status === "CANCELLED") {
            return NextResponse.json(
                { message: "Cannot process payment for cancelled orders" },
                { status: 400 }
            );
        }

        // Check if payment method is online
        if (order.paymentMethod !== "ONLINE") {
            return NextResponse.json(
                { message: "Order payment method is not ONLINE" },
                { status: 400 }
            );
        }

        // Generate cryptographically secure transaction ID
        const tranId = generateSecureTransactionId('SP-PAY');

        // Get app URL from environment
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        // SECURITY: In production, enforce HTTPS for callback URLs
        if (process.env.NODE_ENV === 'production' && !appUrl.startsWith('https://')) {
            console.error("❌ CRITICAL: Production callback URLs must use HTTPS!");
            return NextResponse.json(
                { message: "Invalid production configuration: APP_URL must use HTTPS" },
                { status: 500 }
            );
        }

        // Create payment record in database
        const payment = await PaymentModel.create({
            type: "ORDER_PAYMENT",
            status: "PENDING",
            amount: {
                amount: order.totals.grandTotal.amount,
                currency: order.totals.grandTotal.currency,
            },
            payerId: order.buyerId,
            orderId: order._id,
            gateway: "SSLCOMMERZ",
            gatewaySessionId: tranId,
            isRefund: false,
        });

        // Amount is stored in taka (not paisa)
        const amountInTaka = order.totals.grandTotal.amount;

        // Initialize SSLCommerz payment
        const sslCommerzResponse = await sslCommerz.initPayment({
            total_amount: amountInTaka,
            currency: order.totals.grandTotal.currency,
            tran_id: tranId,
            success_url: `${appUrl}/api/payment/success`,
            fail_url: `${appUrl}/api/payment/fail`,
            cancel_url: `${appUrl}/api/payment/cancel`,
            ipn_url: `${appUrl}/api/payment/ipn`,

            // Customer info
            cus_name: order.buyerName || session.user.name || "Customer",
            cus_email: session.user.email || "customer@karigorhaat.com",
            cus_add1: order.shippingAddress.line1,
            cus_add2: order.shippingAddress.line2,
            cus_city: order.shippingAddress.city || order.shippingAddress.district,
            cus_state: order.shippingAddress.district,
            cus_postcode: order.shippingAddress.postalCode || "0000",
            cus_country: order.shippingAddress.country,
            cus_phone: order.buyerPhone,

            // Product info
            product_name: `Order ${order.code}`,
            product_category: "Artisan Products",
            product_profile: "general",

            // Shipping info (required by SSLCommerz)
            shipping_method: "YES",
            num_of_item: order.items.length,
            ship_name: order.buyerName || session.user.name || "Customer",
            ship_add1: order.shippingAddress.line1,
            ship_add2: order.shippingAddress.line2 || "",
            ship_city: order.shippingAddress.city || order.shippingAddress.district,
            ship_state: order.shippingAddress.district,
            ship_postcode: order.shippingAddress.postalCode || "0000",
            ship_country: order.shippingAddress.country || "Bangladesh",
        });

        // Update payment record with gateway response
        payment.gatewayRawPayload = sslCommerzResponse;
        await payment.save();

        // Add payment ID to order
        if (!order.paymentIds) {
            order.paymentIds = [];
        }
        order.paymentIds.push(payment._id);
        await order.save();

        // Sanitize response before logging (security)
        console.log("🚀 SSLCommerz response:", sanitizeSSLCommerzResponse(sslCommerzResponse));

        if (sslCommerzResponse.status !== "SUCCESS") {
            return NextResponse.json(
                {
                    message: "Payment initialization failed",
                    reason: sslCommerzResponse.failedreason,
                    // Sanitize to avoid leaking sensitive data
                    details: sanitizeSSLCommerzResponse(sslCommerzResponse)
                },
                { status: 400 }
            );
        }

        if (!sslCommerzResponse.GatewayPageURL) {
            return NextResponse.json(
                {
                    message: "Payment gateway URL missing from response",
                    details: sanitizeSSLCommerzResponse(sslCommerzResponse)
                },
                { status: 500 }
            );
        }

        return NextResponse.json({
            success: true,
            paymentId: payment._id,
            gatewayUrl: sslCommerzResponse.GatewayPageURL,
        });
    } catch (error) {
        console.error("💥 Payment init error:", error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { message: "Validation error", errors: error.issues },
                { status: 400 }
            );
        }

        return NextResponse.json(
            { message: error instanceof Error ? error.message : "Payment initialization failed" },
            { status: 500 }
        );
    }
}
