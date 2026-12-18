import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { OrderModel } from "@/model/Order";
import {
    verifySSLCommerzSignature,
    getStorePassword,
} from "@/lib/sslcommerz-security";
import { batchReleaseStock } from "@/lib/inventory.service";

/**
 * Helper function to extract callback data from both GET and POST requests
 */
async function extractCallbackData(req: NextRequest) {
    const method = req.method;

    if (method === "POST") {
        const formData = await req.formData();
        return {
            tranId: formData.get("tran_id") as string,
            rawData: Object.fromEntries(formData),
        };
    } else {
        // GET request - extract from URL params
        const url = new URL(req.url);
        return {
            tranId: url.searchParams.get("tran_id") || "",
            rawData: Object.fromEntries(url.searchParams),
        };
    }
}

/**
 * Cancel Callback Handler
 * SSLCommerz redirects users here when payment is cancelled
 * Supports both GET and POST methods
 */
async function handleCancelCallback(req: NextRequest) {
    try {
        await dbConnect();

        // Extract callback data (works for both GET and POST)
        const { tranId, rawData } = await extractCallbackData(req);

        console.log("🚫 Cancel callback received:", {
            tran_id: tranId,
            method: req.method,
        });

        if (!tranId) {
            const cancelUrl = new URL("/checkout/payment-failure", req.url);
            cancelUrl.searchParams.set("error", "invalid_callback");
            return NextResponse.redirect(cancelUrl, { status: 303 });
        }

        // Find payment by transaction ID FIRST (before signature check)
        const payment = await PaymentModel.findOne({
            gatewaySessionId: tranId,
        });

        // SECURITY: Verify signature to ensure request is from SSLCommerz
        const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';

        try {
            const storePassword = getStorePassword();
            const isValidSignature = verifySSLCommerzSignature(rawData, storePassword);

            if (!isValidSignature) {
                if (isSandbox) {
                    console.warn("⚠️ Cancel callback: Invalid signature in SANDBOX mode - proceeding anyway");
                } else {
                    console.error("❌ Cancel callback: Invalid signature in PRODUCTION - REJECTING request!");
                    const cancelUrl = new URL("/checkout/payment-failure", req.url);
                    cancelUrl.searchParams.set("error", "invalid_signature");
                    if (payment?.orderId) {
                        cancelUrl.searchParams.set("order_id", payment.orderId.toString());
                    }
                    return NextResponse.redirect(cancelUrl, { status: 303 });
                }
            } else {
                console.log("✅ Cancel callback: Signature verified successfully");
            }
        } catch (signatureError) {
            console.error("❌ Cancel callback: Signature verification error:", signatureError);
            if (!isSandbox) {
                const cancelUrl = new URL("/checkout/payment-failure", req.url);
                cancelUrl.searchParams.set("error", "invalid_signature");
                if (payment?.orderId) {
                    cancelUrl.searchParams.set("order_id", payment.orderId.toString());
                }
                return NextResponse.redirect(cancelUrl, { status: 303 });
            }
        }

        if (payment) {
            // Update payment status to FAILED (cancelled by user)
            payment.status = "FAILED";
            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                cancelCallback: rawData,
                cancelledByUser: true,
            };
            await payment.save();

            console.log("💾 Cancel callback: Payment updated to FAILED:", payment._id);

            // Release reserved stock back to available stock
            if (payment.orderId) {
                try {
                    const order = await OrderModel.findById(payment.orderId);
                    if (order && order.paymentStatus !== "PAID") {
                        await batchReleaseStock(order.items.map((item: any) => ({
                            productId: item.productId.toString(),
                            quantity: item.quantity,
                        })));
                        console.log("🔓 Cancel callback: Released reserved stock for order:", order.code);
                    }
                } catch (stockError) {
                    console.error("❌ Cancel callback: Error releasing stock:", stockError);
                    // Don't fail the callback if stock release fails
                }
            }
        } else {
            console.warn("⚠️ Cancel callback: Payment not found:", tranId);
        }

        // Redirect to checkout cancelled page with friendly message
        const cancelUrl = new URL("/checkout/payment-cancelled", req.url);
        if (payment?.orderId) {
            cancelUrl.searchParams.set("order_id", payment.orderId.toString());
        }

        return NextResponse.redirect(cancelUrl, { status: 303 });
    } catch (error) {
        console.error("💥 Cancel callback: Processing error:", error);

        const cancelUrl = new URL("/checkout/payment-failure", req.url);
        cancelUrl.searchParams.set("error", "processing_error");
        return NextResponse.redirect(cancelUrl, { status: 303 });
    }
}

// Export both GET and POST handlers
export async function POST(req: NextRequest) {
    return handleCancelCallback(req);
}

export async function GET(req: NextRequest) {
    return handleCancelCallback(req);
}
