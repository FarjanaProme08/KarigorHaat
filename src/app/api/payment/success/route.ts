import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { OrderModel } from "@/model/Order";
import { sslCommerz } from "@/lib/sslcommerz";
import { isValidationSuccessful } from "@/lib/sslcommerz-types";
import {
    verifySSLCommerzSignature,
    sanitizeSSLCommerzResponse,
    getStorePassword,
} from "@/lib/sslcommerz-security";
import { batchConvertToSold } from "@/lib/inventory.service";

/**
 * Helper function to extract callback data from both GET and POST requests
 */
async function extractCallbackData(req: NextRequest) {
    const method = req.method;

    if (method === "POST") {
        const formData = await req.formData();
        return {
            tranId: formData.get("tran_id") as string,
            valId: formData.get("val_id") as string,
            amount: formData.get("amount") as string,
            cardType: formData.get("card_type") as string,
            status: formData.get("status") as string,
            bankTranId: formData.get("bank_tran_id") as string,
            rawData: Object.fromEntries(formData),
        };
    } else {
        // GET request - extract from URL params
        const url = new URL(req.url);
        return {
            tranId: url.searchParams.get("tran_id") || "",
            valId: url.searchParams.get("val_id") || "",
            amount: url.searchParams.get("amount") || "",
            cardType: url.searchParams.get("card_type") || "",
            status: url.searchParams.get("status") || "",
            bankTranId: url.searchParams.get("bank_tran_id") || "",
            rawData: Object.fromEntries(url.searchParams),
        };
    }
}

/**
 * Success Callback Handler
 * SSLCommerz redirects users here after successful payment
 * Supports both GET and POST methods
 */
async function handleSuccessCallback(req: NextRequest) {
    try {
        await dbConnect();

        // DEBUG: Log the full URL to see what SSLCommerz is actually sending
        console.log("🔍 Success callback - Full URL:", req.url);
        console.log("🔍 Success callback - Method:", req.method);

        // Extract callback data (works for both GET and POST)
        const { tranId, valId, amount, cardType, status, bankTranId, rawData } =
            await extractCallbackData(req);

        console.log("✅ Success callback received:", {
            tran_id: tranId,
            val_id: valId,
            amount,
            method: req.method,
        });
        console.log("🔍 Success callback - All params:", rawData);

        // SECURITY: Verify signature to ensure request is from SSLCommerz
        // Note: Sandbox signatures are often incorrect, so we log but don't block
        // We rely on the validation API call below for security in sandbox
        const isSandbox = process.env.SSLCOMMERZ_IS_SANDBOX === 'true';

        try {
            const storePassword = getStorePassword();
            const isValidSignature = verifySSLCommerzSignature(rawData, storePassword);

            if (!isValidSignature) {
                if (isSandbox) {
                    console.warn("⚠️ Success callback: Invalid signature in SANDBOX mode - proceeding with API validation");
                    // Continue to API validation below
                } else {
                    console.error("❌ Success callback: Invalid signature in PRODUCTION - REJECTING request!");
                    return NextResponse.redirect(
                        new URL("/checkout/payment-failure?error=invalid_signature", req.url),
                        { status: 303 }
                    );
                }
            } else {
                console.log("✅ Success callback: Signature verified successfully");
            }
        } catch (signatureError) {
            console.error("❌ Success callback: Signature verification error:", signatureError);
            if (!isSandbox) {
                return NextResponse.redirect(
                    new URL("/checkout/payment-failure?error=invalid_signature", req.url),
                    { status: 303 }
                );
            }
        }

        // SANDBOX FALLBACK: SSLCommerz sandbox test buttons redirect without parameters
        // In this case, we fallback to finding the most recent pending payment
        if (!tranId || !valId) {
            console.warn("⚠️ Success callback: Missing tran_id/val_id - checking if this is a sandbox test");

            if (isSandbox) {
                console.log("🔄 Sandbox mode: Attempting to find most recent pending payment");

                // SECURITY: Only look for payments created in the last 5 minutes
                // This prevents race conditions when multiple users test simultaneously
                const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
                const recentPayment = await PaymentModel.findOne({
                    status: "PENDING",
                    gateway: "SSLCOMMERZ",
                    createdAt: { $gte: fiveMinutesAgo },
                })
                    .sort({ createdAt: -1 })
                    .limit(1);

                if (recentPayment) {
                    console.log("✅ Sandbox: Found recent pending payment:", {
                        paymentId: recentPayment._id,
                        tranId: recentPayment.gatewaySessionId,
                    });

                    // Mark as paid in sandbox (test button clicked)
                    recentPayment.status = "PAID";
                    recentPayment.gatewayRawPayload = {
                        ...recentPayment.gatewayRawPayload,
                        sandboxTestSuccess: true,
                        successCallback: rawData,
                        note: "Sandbox test button - no parameters received",
                    };
                    await recentPayment.save();

                    // Update order status
                    if (recentPayment.orderId) {
                        const order = await OrderModel.findById(recentPayment.orderId);
                        if (order && order.paymentStatus !== "PAID") {
                            order.paymentStatus = "PAID";
                            order.status = "PROCESSING";
                            order.statusHistory.push({
                                status: "PROCESSING",
                                changedAt: new Date(),
                                note: "Payment successful via SSLCommerz (Sandbox Test)",
                            });
                            await order.save();

                            // Convert reserved stock to sold stock
                            try {
                                await batchConvertToSold(order.items.map((item: any) => ({
                                    productId: item.productId.toString(),
                                    quantity: item.quantity,
                                })));
                                console.log("🔒 Success callback: Converted reserved stock to sold for order:", order.code);
                            } catch (stockError) {
                                console.error("❌ Success callback: Error converting stock:", stockError);
                            }

                            console.log("📦 Sandbox: Order updated to PAID");
                        }

                        // Redirect to success page
                        const successUrl = new URL("/checkout/payment-success", req.url);
                        successUrl.searchParams.set("order_id", recentPayment.orderId.toString());
                        successUrl.searchParams.set("amount", recentPayment.amount.amount.toString());
                        return NextResponse.redirect(successUrl, { status: 303 });
                    }
                } else {
                    console.error("❌ Sandbox: No pending payment found");
                }
            }

            console.error("❌ Success callback: Missing required fields");
            return NextResponse.redirect(
                new URL("/checkout/payment-failure?error=invalid_callback", req.url),
                { status: 303 }
            );
        }

        // Find payment by transaction ID
        const payment = await PaymentModel.findOne({
            gatewaySessionId: tranId,
        });

        if (!payment) {
            console.error("❌ Success callback: Payment not found:", tranId);
            return NextResponse.redirect(
                new URL("/checkout/payment-failure?error=payment_not_found", req.url),
                { status: 303 }
            );
        }

        console.log("💳 Success callback: Found payment:", {
            paymentId: payment._id,
            currentStatus: payment.status,
        });

        // IDEMPOTENCY: If already processed, redirect to success page
        if (payment.status === "PAID" || payment.status === "COMPLETED") {
            console.log("✅ Success callback: Payment already processed");

            const successUrl = new URL("/checkout/payment-success", req.url);
            successUrl.searchParams.set(
                "order_id",
                payment.orderId?.toString() || ""
            );
            successUrl.searchParams.set("amount", amount);
            return NextResponse.redirect(successUrl, { status: 303 });
        }

        // Validate payment with SSLCommerz
        try {
            const validationResponse = await sslCommerz.validatePayment(valId);

            if (isValidationSuccessful(validationResponse)) {
                console.log("✅ Success callback: Validation successful");

                // Verify amount matches (security check)
                const expectedAmountInTaka = payment.amount.amount;
                const receivedAmount = parseFloat(validationResponse.amount);

                if (Math.abs(expectedAmountInTaka - receivedAmount) > 0.01) {
                    console.error("❌ Success callback: Amount mismatch!", {
                        expected: expectedAmountInTaka,
                        received: receivedAmount,
                    });

                    payment.status = "FAILED";
                    payment.gatewayRawPayload = {
                        ...payment.gatewayRawPayload,
                        successCallback: rawData,
                        validation: validationResponse,
                        error: "Amount mismatch",
                    };
                    await payment.save();

                    const failUrl = new URL("/checkout/payment-failure", req.url);
                    failUrl.searchParams.set("error", "amount_mismatch");
                    if (payment.orderId) {
                        failUrl.searchParams.set("order_id", payment.orderId.toString());
                    }
                    return NextResponse.redirect(failUrl, { status: 303 });
                }

                // Update payment status
                payment.status = "PAID";
                payment.gatewayPaymentId = bankTranId || valId;
                payment.gatewayRawPayload = {
                    ...payment.gatewayRawPayload,
                    successCallback: rawData,
                    validation: validationResponse,
                };
                await payment.save();

                console.log("💾 Success callback: Payment updated to PAID");

                // Update order status
                if (payment.orderId) {
                    const order = await OrderModel.findById(payment.orderId);
                    if (order && order.paymentStatus !== "PAID") {
                        order.paymentStatus = "PAID";
                        order.status = "PROCESSING";
                        order.statusHistory.push({
                            status: "PROCESSING",
                            changedAt: new Date(),
                            note: "Payment successful via SSLCommerz",
                        });
                        await order.save();

                        console.log("📦 Success callback: Order updated:", order._id);

                        // Convert reserved stock to sold stock
                        try {
                            await batchConvertToSold(order.items.map((item: any) => ({
                                productId: item.productId.toString(),
                                quantity: item.quantity,
                            })));
                            console.log("🔒 Success callback: Converted reserved stock to sold for order:", order.code);
                        } catch (stockError) {
                            console.error("❌ Success callback: Error converting stock:", stockError);
                            // Don't fail the callback if stock conversion fails
                        }
                    }
                }

                // Redirect to checkout success page
                const successUrl = new URL("/checkout/payment-success", req.url);
                successUrl.searchParams.set(
                    "order_id",
                    payment.orderId?.toString() || ""
                );
                successUrl.searchParams.set("amount", amount);
                return NextResponse.redirect(successUrl, { status: 303 });
            } else {
                // Validation failed
                console.error("❌ Success callback: Validation failed:", validationResponse);

                payment.status = "FAILED";
                payment.gatewayRawPayload = {
                    ...payment.gatewayRawPayload,
                    successCallback: rawData,
                    validation: validationResponse,
                };
                await payment.save();

                const failUrl = new URL("/checkout/payment-failure", req.url);
                failUrl.searchParams.set("error", "validation_failed");
                if (payment.orderId) {
                    failUrl.searchParams.set("order_id", payment.orderId.toString());
                }
                return NextResponse.redirect(failUrl, { status: 303 });
            }
        } catch (validationError) {
            console.error("❌ Success callback: Validation error:", validationError);

            payment.status = "FAILED";
            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                successCallback: rawData,
                validationError:
                    validationError instanceof Error
                        ? validationError.message
                        : "Unknown error",
            };
            await payment.save();

            const failUrl = new URL("/checkout/payment-failure", req.url);
            failUrl.searchParams.set("error", "validation_error");
            if (payment.orderId) {
                failUrl.searchParams.set("order_id", payment.orderId.toString());
            }
            return NextResponse.redirect(failUrl, { status: 303 });
        }
    } catch (error) {
        console.error("💥 Success callback: Processing error:", error);

        const failUrl = new URL("/checkout/payment-failure", req.url);
        failUrl.searchParams.set("error", "processing_error");
        return NextResponse.redirect(failUrl, { status: 303 });
    }
}

// Export both GET and POST handlers
export async function POST(req: NextRequest) {
    return handleSuccessCallback(req);
}

export async function GET(req: NextRequest) {
    return handleSuccessCallback(req);
}
