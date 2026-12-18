import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { OrderModel } from "@/model/Order";
import { sslCommerz } from "@/lib/sslcommerz";
import { SSLCommerzIPNData, isValidationSuccessful } from "@/lib/sslcommerz-types";
import {
    verifySSLCommerzSignature,
    sanitizeSSLCommerzResponse,
    getStorePassword
} from "@/lib/sslcommerz-security";
import { batchConvertToSold } from "@/lib/inventory.service";

/**
 * IPN (Instant Payment Notification) Handler
 *
 * CRITICAL: This is SSLCommerz's webhook that notifies us of payment status changes.
 * This runs ASYNCHRONOUSLY and independently of user callbacks (success/fail/cancel).
 *
 * Why IPN is important:
 * 1. User might close browser before success callback completes
 * 2. Network issues might prevent success callback from reaching our server
 * 3. Provides redundancy and reliability for payment confirmation
 *
 * SSLCommerz sends IPN for:
 * - Successful payments
 * - Failed payments
 * - Cancelled payments
 *
 * This endpoint should:
 * - Be accessible without authentication (it's called by SSLCommerz servers)
 * - Validate the payment with SSLCommerz API
 * - Be idempotent (handle duplicate notifications)
 * - Process payments that weren't caught by success callback
 */

export async function POST(req: NextRequest) {
    const startTime = Date.now();

    try {
        console.log("📬 IPN notification received from SSLCommerz");

        await dbConnect();

        // Get form data from SSLCommerz IPN
        const formData = await req.formData();
        const rawData = Object.fromEntries(formData);

        // Extract key fields
        const tranId = formData.get("tran_id") as string;
        const valId = formData.get("val_id") as string;
        const status = formData.get("status") as string;
        const amount = formData.get("amount") as string;
        const bankTranId = formData.get("bank_tran_id") as string;

        console.log("📋 IPN Data:", sanitizeSSLCommerzResponse({
            tran_id: tranId,
            val_id: valId,
            status,
            amount,
            bank_tran_id: bankTranId,
        }));

        // SECURITY: Verify signature to ensure request is from SSLCommerz
        try {
            const storePassword = getStorePassword();
            const isValidSignature = verifySSLCommerzSignature(rawData, storePassword);

            if (!isValidSignature) {
                console.error("❌ IPN: Invalid signature - possible forged request!");
                return NextResponse.json(
                    { success: false, message: "Invalid signature" },
                    { status: 403 }
                );
            }
            console.log("✅ IPN: Signature verified successfully");
        } catch (signatureError) {
            console.error("❌ IPN: Signature verification failed:", signatureError);
            // In sandbox mode, security.ts will allow, so this only triggers on real errors
        }

        // Basic validation
        if (!tranId) {
            console.error("❌ IPN: Missing transaction ID");
            return NextResponse.json(
                {
                    success: false,
                    message: "Missing transaction ID"
                },
                { status: 400 }
            );
        }

        // Find payment by transaction ID
        const payment = await PaymentModel.findOne({
            gatewaySessionId: tranId,
        });

        if (!payment) {
            console.error("❌ IPN: Payment not found for tran_id:", tranId);

            // Return 200 to acknowledge receipt (prevent SSLCommerz retries)
            // but log the error for investigation
            return NextResponse.json({
                success: false,
                message: "Payment record not found",
                tran_id: tranId,
            });
        }

        console.log("💳 IPN: Found payment record:", {
            paymentId: payment._id,
            currentStatus: payment.status,
            amount: payment.amount.amount,
        });

        // IDEMPOTENCY CHECK: If already processed, don't process again
        if (payment.status === "PAID" || payment.status === "COMPLETED") {
            console.log("✅ IPN: Payment already processed (idempotent), skipping");

            return NextResponse.json({
                success: true,
                message: "Payment already processed",
                payment_id: payment._id,
            });
        }

        // Check if this is a success notification
        if (status === "VALID" || status === "VALIDATED") {
            console.log("🔍 IPN: Payment marked as valid, validating with SSLCommerz API...");

            try {
                // CRITICAL: Always validate with SSLCommerz before marking as paid
                const validationResponse = await sslCommerz.validatePayment(valId);

                if (isValidationSuccessful(validationResponse)) {
                    console.log("✅ IPN: Validation successful, processing payment...");

                    // Verify amount matches (security check)
                    const expectedAmountInTaka = payment.amount.amount;
                    const receivedAmount = parseFloat(validationResponse.amount);

                    if (Math.abs(expectedAmountInTaka - receivedAmount) > 0.01) {
                        console.error("❌ IPN: Amount mismatch!", {
                            expected: expectedAmountInTaka,
                            received: receivedAmount,
                        });

                        payment.status = "FAILED";
                        payment.gatewayRawPayload = {
                            ...payment.gatewayRawPayload,
                            ipn: Object.fromEntries(formData),
                            validation: validationResponse,
                            error: "Amount mismatch",
                        };
                        await payment.save();

                        return NextResponse.json({
                            success: false,
                            message: "Amount mismatch",
                        });
                    }

                    // Update payment status to PAID
                    payment.status = "PAID";
                    payment.gatewayPaymentId = bankTranId || valId;
                    payment.gatewayRawPayload = {
                        ...payment.gatewayRawPayload,
                        ipn: Object.fromEntries(formData),
                        validation: validationResponse,
                    };
                    await payment.save();

                    console.log("💾 IPN: Payment updated to PAID");

                    // Update order status if linked
                    if (payment.orderId) {
                        const order = await OrderModel.findById(payment.orderId);

                        if (order) {
                            // Only update if not already paid
                            if (order.paymentStatus !== "PAID") {
                                order.paymentStatus = "PAID";
                                order.status = "PROCESSING";
                                order.statusHistory.push({
                                    status: "PROCESSING",
                                    changedAt: new Date(),
                                    note: "Payment confirmed via SSLCommerz IPN",
                                });
                                await order.save();

                                console.log("📦 IPN: Order updated to PROCESSING:", order._id);

                                // Convert reserved stock to sold stock
                                try {
                                    await batchConvertToSold(order.items.map((item: any) => ({
                                        productId: item.productId.toString(),
                                        quantity: item.quantity,
                                    })));
                                    console.log("🔒 IPN: Converted reserved stock to sold for order:", order.code);
                                } catch (stockError) {
                                    console.error("❌ IPN: Error converting stock:", stockError);
                                    // Don't fail the callback if stock conversion fails
                                }
                            } else {
                                console.log("📦 IPN: Order already marked as PAID");
                            }
                        }
                    }

                    const processingTime = Date.now() - startTime;
                    console.log(`✅ IPN: Successfully processed in ${processingTime}ms`);

                    return NextResponse.json({
                        success: true,
                        message: "Payment processed successfully",
                        payment_id: payment._id,
                    });
                } else {
                    // Validation failed
                    console.error("❌ IPN: Validation failed:", validationResponse);

                    payment.status = "FAILED";
                    payment.gatewayRawPayload = {
                        ...payment.gatewayRawPayload,
                        ipn: Object.fromEntries(formData),
                        validation: validationResponse,
                    };
                    await payment.save();

                    return NextResponse.json({
                        success: false,
                        message: "Validation failed",
                    });
                }
            } catch (validationError) {
                console.error("❌ IPN: Validation error:", validationError);

                payment.status = "FAILED";
                payment.gatewayRawPayload = {
                    ...payment.gatewayRawPayload,
                    ipn: Object.fromEntries(formData),
                    validationError: validationError instanceof Error ? validationError.message : "Unknown error",
                };
                await payment.save();

                // Still return 200 to prevent retries
                return NextResponse.json({
                    success: false,
                    message: "Validation error",
                });
            }
        } else if (status === "FAILED") {
            console.log("❌ IPN: Payment marked as FAILED by SSLCommerz");

            payment.status = "FAILED";
            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                ipn: Object.fromEntries(formData),
            };
            await payment.save();

            return NextResponse.json({
                success: true,
                message: "Payment failure recorded",
            });
        } else if (status === "CANCELLED") {
            console.log("🚫 IPN: Payment marked as CANCELLED by SSLCommerz");

            payment.status = "FAILED";
            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                ipn: Object.fromEntries(formData),
                cancelledByUser: true,
            };
            await payment.save();

            return NextResponse.json({
                success: true,
                message: "Payment cancellation recorded",
            });
        } else {
            console.warn("⚠️ IPN: Unknown status:", status);

            payment.gatewayRawPayload = {
                ...payment.gatewayRawPayload,
                ipn: Object.fromEntries(formData),
                unknownStatus: true,
            };
            await payment.save();

            return NextResponse.json({
                success: false,
                message: "Unknown payment status",
            });
        }
    } catch (error) {
        const processingTime = Date.now() - startTime;
        console.error(`💥 IPN: Processing error after ${processingTime}ms:`, error);

        // Return 200 to prevent SSLCommerz from retrying indefinitely
        // The error is logged for investigation
        return NextResponse.json(
            {
                success: false,
                message: error instanceof Error ? error.message : "IPN processing error",
            },
            { status: 200 } // Important: Return 200 to acknowledge receipt
        );
    }
}

/**
 * GET handler for testing IPN endpoint
 * SSLCommerz typically uses POST, but supporting GET for manual testing
 */
export async function GET(req: NextRequest) {
    return NextResponse.json({
        message: "IPN endpoint is active",
        method: "This endpoint expects POST requests from SSLCommerz",
        documentation: "https://developer.sslcommerz.com/doc/v4/#ipn-instant-payment-notification",
    });
}
