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
            status: formData.get("status") as string,
            failedReason: formData.get("failedreason") as string,
            rawData: Object.fromEntries(formData),
        };
    } else {
        // GET request - extract from URL params
        const url = new URL(req.url);
        return {
            tranId: url.searchParams.get("tran_id") || "",
            status: url.searchParams.get("status") || "",
            failedReason: url.searchParams.get("failedreason") || "",
            rawData: Object.fromEntries(url.searchParams),
        };
    }
}

/**
 * Fail Callback Handler
 * SSLCommerz redirects users here when payment fails
 * Supports both GET and POST methods
 */
async function handleFailCallback(req: NextRequest) {
    try {
        await dbConnect();

        // Extract callback data (works for both GET and POST)
        const { tranId, status, failedReason, rawData } =
            await extractCallbackData(req);

        console.log("❌ Fail callback received:", {
            tran_id: tranId,
            status,
            reason: failedReason,
            method: req.method,
        });

        if (!tranId) {
            const failUrl = new URL("/checkout/payment-failure", req.url);
            failUrl.searchParams.set("error", "invalid_callback");
            return NextResponse.redirect(failUrl, { status: 303 });
        }

        // Find payment by transaction ID FIRST (before signature check)
        // This allows us to pass order_id even if signature fails
        const payment = await PaymentModel.findOne({
            gatewaySessionId: tranId,
        });

        // SECURITY: Verify signature to ensure request is from SSLCommerz
        // Sandbox signatures are unreliable, so we're lenient there
        const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';

        try {
            const storePassword = getStorePassword();
            const isValidSignature = verifySSLCommerzSignature(rawData, storePassword);

            if (!isValidSignature) {
                if (isSandbox) {
                    console.warn("⚠️ Fail callback: Invalid signature in SANDBOX mode - proceeding anyway");
                } else {
                    console.error("❌ Fail callback: Invalid signature in PRODUCTION - REJECTING request!");
                    const failUrl = new URL("/checkout/payment-failure", req.url);
                    failUrl.searchParams.set("error", "invalid_signature");
                    if (payment?.orderId) {
                        failUrl.searchParams.set("order_id", payment.orderId.toString());
                    }
                    return NextResponse.redirect(failUrl, { status: 303 });
                }
            } else {
                console.log("✅ Fail callback: Signature verified successfully");
            }
        } catch (signatureError) {
            console.error("❌ Fail callback: Signature verification error:", signatureError);
            if (!isSandbox) {
                const failUrl = new URL("/checkout/payment-failure", req.url);
                failUrl.searchParams.set("error", "invalid_signature");
                if (payment?.orderId) {
                    failUrl.searchParams.set("order_id", payment.orderId.toString());
                }
                return NextResponse.redirect(failUrl, { status: 303 });
            }
        }

        if (payment) {
            // Update payment status to FAILED
            payment.status = "FAILED";
            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                failCallback: rawData,
                failedReason,
            };
            await payment.save();

            console.log("💾 Fail callback: Payment updated to FAILED:", payment._id);

            // Release reserved stock back to available stock
            if (payment.orderId) {
                try {
                    const order = await OrderModel.findById(payment.orderId);
                    if (order && order.paymentStatus !== "PAID") {
                        await batchReleaseStock(order.items.map((item: any) => ({
                            productId: item.productId.toString(),
                            quantity: item.quantity,
                        })));
                        console.log("🔓 Fail callback: Released reserved stock for order:", order.code);
                    }
                } catch (stockError) {
                    console.error("❌ Fail callback: Error releasing stock:", stockError);
                    // Don't fail the callback if stock release fails
                }
            }
        } else {
            console.warn("⚠️ Fail callback: Payment not found:", tranId);
        }

        // Redirect to checkout failure page
        const failUrl = new URL("/checkout/payment-failure", req.url);
        if (payment?.orderId) {
            failUrl.searchParams.set("order_id", payment.orderId.toString());
        }
        if (failedReason) {
            failUrl.searchParams.set("reason", failedReason);
        }

        return NextResponse.redirect(failUrl, { status: 303 });
    } catch (error) {
        console.error("💥 Fail callback: Processing error:", error);

        const failUrl = new URL("/checkout/payment-failure", req.url);
        failUrl.searchParams.set("error", "processing_error");
        return NextResponse.redirect(failUrl, { status: 303 });
    }
}

// Export both GET and POST handlers
export async function POST(req: NextRequest) {
    return handleFailCallback(req);
}

export async function GET(req: NextRequest) {
    return handleFailCallback(req);
}
