import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { OrderModel } from "@/model/Order";
import { sslCommerz } from "@/lib/sslcommerz";
import { z } from "zod";

/**
 * Payment Refund Endpoint
 *
 * Allows authorized users (admins/artisans) to initiate refunds
 * for successful payments through SSLCommerz.
 *
 * Refund flow:
 * 1. Find the original payment
 * 2. Verify payment is eligible for refund (PAID status)
 * 3. Create a refund request with SSLCommerz
 * 4. Create a new Payment record with isRefund=true
 * 5. Update original payment with refund reference
 * 6. Update order status if applicable
 */

const refundRequestSchema = z.object({
    paymentId: z.string().min(1, "Payment ID is required"),
    refundAmount: z.number().positive("Refund amount must be positive"),
    refundReason: z.string().optional(),
});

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

        // SECURITY: Only ADMIN role can process refunds
        const userRoles = (session.user as any).roles || [];
        if (!userRoles.includes("ADMIN")) {
            console.warn(`⚠️ Unauthorized refund attempt by user: ${session.user.email}`);
            return NextResponse.json(
                { message: "Forbidden - Admin access required for refunds" },
                { status: 403 }
            );
        }

        const body = await req.json();
        const { paymentId, refundAmount, refundReason } = refundRequestSchema.parse(body);

        await dbConnect();

        // Find the original payment
        const originalPayment = await PaymentModel.findById(paymentId);

        if (!originalPayment) {
            return NextResponse.json(
                { message: "Payment not found" },
                { status: 404 }
            );
        }

        // Verify payment is eligible for refund
        if (originalPayment.status !== "PAID") {
            return NextResponse.json(
                {
                    message: "Payment is not eligible for refund",
                    currentStatus: originalPayment.status,
                    hint: "Only PAID payments can be refunded"
                },
                { status: 400 }
            );
        }

        if (originalPayment.isRefund) {
            return NextResponse.json(
                { message: "This payment is already a refund" },
                { status: 400 }
            );
        }

        // Check if already refunded
        if (originalPayment.refundedPaymentId) {
            return NextResponse.json(
                {
                    message: "This payment has already been refunded",
                    refundPaymentId: originalPayment.refundedPaymentId
                },
                { status: 400 }
            );
        }

        // Verify refund amount doesn't exceed original amount
        const originalAmountInTaka = originalPayment.amount.amount;
        if (refundAmount > originalAmountInTaka) {
            return NextResponse.json(
                {
                    message: "Refund amount exceeds original payment amount",
                    originalAmount: originalAmountInTaka,
                    requestedRefund: refundAmount
                },
                { status: 400 }
            );
        }

        // Extract required fields from original payment
        const rawPayload: any = originalPayment.gatewayRawPayload || {};
        const bankTranId = originalPayment.gatewayPaymentId ||
            rawPayload.validation?.bank_tran_id ||
            rawPayload.successCallback?.bank_tran_id;

        const refeId = originalPayment.gatewaySessionId ||
            rawPayload.validation?.tran_id;

        if (!bankTranId || !refeId) {
            return NextResponse.json(
                {
                    message: "Payment gateway information incomplete",
                    hint: "Cannot initiate refund without bank_tran_id and transaction reference"
                },
                { status: 400 }
            );
        }

        console.log("💸 Initiating refund:", {
            paymentId: originalPayment._id,
            refundAmount,
            bankTranId,
            refeId,
            requestedBy: session.user.email,
        });

        // Initiate refund with SSLCommerz
        const refundResponse = await sslCommerz.initiateRefund({
            refund_amount: refundAmount,
            refund_remarks: refundReason || "Refund requested",
            bank_tran_id: bankTranId,
            refe_id: refeId,
        });

        console.log("✅ SSLCommerz refund response:", refundResponse);

        // Check if refund was successful
        if (refundResponse.status !== "success" && refundResponse.APIConnect !== "SUCCESS") {
            return NextResponse.json(
                {
                    message: "Refund initiation failed",
                    sslcommerzResponse: refundResponse,
                    errorReason: refundResponse.errorReason
                },
                { status: 400 }
            );
        }

        // Create refund payment record
        const refundPayment = await PaymentModel.create({
            type: "ORDER_PAYMENT", // Same type as original
            status: "PENDING", // Refund is pending until confirmed
            amount: {
                amount: Math.round(refundAmount * 100), // Convert to minor units
                currency: originalPayment.amount.currency,
            },
            payerId: originalPayment.payeeId, // Reversed - payee becomes payer
            payeeId: originalPayment.payerId, // Reversed - payer becomes payee
            orderId: originalPayment.orderId,
            gateway: "SSLCOMMERZ",
            gatewayPaymentId: refundResponse.refund_ref_id,
            gatewaySessionId: refundResponse.trans_id,
            gatewayRawPayload: {
                refundInitiation: refundResponse,
                originalPaymentId: originalPayment._id,
                reason: refundReason,
                initiatedBy: session.user.email,
                initiatedAt: new Date().toISOString(),
            },
            isRefund: true,
            refundedPaymentId: originalPayment._id,
        });

        // Update original payment with refund reference
        originalPayment.refundedPaymentId = refundPayment._id;
        await originalPayment.save();

        console.log("💾 Refund payment created:", refundPayment._id);

        // Update order status if applicable
        if (originalPayment.orderId) {
            const order = await OrderModel.findById(originalPayment.orderId);
            if (order) {
                order.statusHistory.push({
                    status: order.status,
                    changedAt: new Date(),
                    note: `Refund initiated: ${refundAmount} ${originalPayment.amount.currency} by ${session.user.email}`,
                });
                await order.save();

                console.log("📦 Order updated with refund note");
            }
        }

        return NextResponse.json({
            success: true,
            message: "Refund initiated successfully",
            refund: {
                id: refundPayment._id,
                status: refundPayment.status,
                amount: refundAmount,
                currency: originalPayment.amount.currency,
                refundRefId: refundResponse.refund_ref_id,
                transactionId: refundResponse.trans_id,
            },
            original: {
                id: originalPayment._id,
                amount: originalAmountInTaka,
            },
        });
    } catch (error) {
        console.error("💥 Refund error:", error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { message: "Validation error", errors: error.issues },
                { status: 400 }
            );
        }

        return NextResponse.json(
            {
                message: error instanceof Error ? error.message : "Refund failed",
                error: error instanceof Error ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
