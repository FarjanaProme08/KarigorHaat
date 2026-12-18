import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { OrderModel } from "@/model/Order";
import { sslCommerz } from "@/lib/sslcommerz";
import { isValidationSuccessful } from "@/lib/sslcommerz-types";
import { z } from "zod";

/**
 * Manual Payment Validation Endpoint
 *
 * This endpoint allows admins or authorized users to manually validate
 * a payment transaction with SSLCommerz.
 *
 * Use cases:
 * - Customer support验证支付状态
 * - Investigating payment discrepancies
 * - Re-validating failed validations
 * - Admin dashboard payment verification
 */

const validatePaymentSchema = z.object({
    paymentId: z.string().optional(),
    transactionId: z.string().optional(),
    valId: z.string().optional(),
}).refine(
    (data) => data.paymentId || data.transactionId || data.valId,
    "At least one of paymentId, transactionId, or valId must be provided"
);

export async function POST(req: NextRequest) {
    try {
        // Check authentication
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        // For now, allow any authenticated user to validate
        // In production, you might want to restrict this to ADMIN role
        // if (!session.user.roles?.includes("ADMIN")) {
        //   return NextResponse.json(
        //     { message: "Forbidden - Admin access required" },
        //     { status: 403 }
        //   );
        // }

        const body = await req.json();
        const validatedData = validatePaymentSchema.parse(body);

        await dbConnect();

        let payment;
        let valId: string | undefined;

        // Find payment by different identifiers
        if (validatedData.paymentId) {
            payment = await PaymentModel.findById(validatedData.paymentId);
        } else if (validatedData.transactionId) {
            payment = await PaymentModel.findOne({
                gatewaySessionId: validatedData.transactionId,
            });
        }

        if (!payment && !validatedData.valId) {
            return NextResponse.json(
                { message: "Payment not found" },
                { status: 404 }
            );
        }

        // Extract valId from payment or use provided valId
        if (payment) {
            // Try to get valId from payment record
            const rawPayload: any = payment.gatewayRawPayload || {};
            valId = rawPayload.validation?.val_id ||
                rawPayload.successCallback?.val_id ||
                rawPayload.ipn?.val_id ||
                validatedData.valId;
        } else {
            valId = validatedData.valId;
        }

        if (!valId) {
            return NextResponse.json(
                {
                    message: "Validation ID (val_id) not found",
                    hint: "Payment may not have been initiated with SSLCommerz yet"
                },
                { status: 400 }
            );
        }

        console.log("🔍 Manual validation requested:", {
            paymentId: payment?._id,
            valId,
            requestedBy: session.user.email,
        });

        // Validate payment with SSLCommerz
        const validationResponse = await sslCommerz.validatePayment(valId);

        console.log("✅ Manual validation response:", {
            status: validationResponse.status,
            tran_id: validationResponse.tran_id,
            amount: validationResponse.amount,
        });

        // Update payment record if payment exists and validation is successful
        if (payment && isValidationSuccessful(validationResponse)) {
            if (payment.status !== "PAID") {
                const oldStatus = payment.status;

                payment.status = "PAID";
                payment.gatewayPaymentId =
                    validationResponse.bank_tran_id ||
                    payment.gatewayPaymentId ||
                    valId;
                payment.gatewayRawPayload = {
                    ...payment.gatewayRawPayload,
                    manualValidation: {
                        ...validationResponse,
                        validatedBy: session.user.email,
                        validatedAt: new Date().toISOString(),
                    },
                };
                await payment.save();

                console.log("💾 Manual validation: Payment updated from", oldStatus, "to PAID");

                // Update order if linked
                if (payment.orderId) {
                    const order = await OrderModel.findById(payment.orderId);
                    if (order && order.paymentStatus !== "PAID") {
                        order.paymentStatus = "PAID";
                        order.status = "PROCESSING";
                        order.statusHistory.push({
                            status: "PROCESSING",
                            changedAt: new Date(),
                            note: `Payment manually validated by ${session.user.email}`,
                        });
                        await order.save();

                        console.log("📦 Manual validation: Order updated to PROCESSING");
                    }
                }
            }
        }

        return NextResponse.json({
            success: true,
            validation: validationResponse,
            payment: payment ? {
                id: payment._id,
                status: payment.status,
                amount: payment.amount,
                gateway: payment.gateway,
                gatewayPaymentId: payment.gatewayPaymentId,
            } : undefined,
            updated: payment && isValidationSuccessful(validationResponse),
        });
    } catch (error) {
        console.error("💥 Manual validation error:", error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { message: "Validation error", errors: error.issues },
                { status: 400 }
            );
        }

        return NextResponse.json(
            {
                message: error instanceof Error ? error.message : "Validation failed",
                error: error instanceof Error ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
