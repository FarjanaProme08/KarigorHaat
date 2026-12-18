import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { sslCommerz } from "@/lib/sslcommerz";
import { z } from "zod";

/**
 * Refund Status Query Endpoint
 *
 * Allows checking the status of a refund request with SSLCommerz.
 * Useful for tracking refund processing and updating payment records.
 */

const refundStatusSchema = z.object({
    refundPaymentId: z.string().optional(),
    refundRefId: z.string().optional(),
}).refine(
    (data) => data.refundPaymentId || data.refundRefId,
    "Either refundPaymentId or refundRefId must be provided"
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

        const body = await req.json();
        const validatedData = refundStatusSchema.parse(body);

        await dbConnect();

        let refundPayment;
        let refundRefId: string | undefined;

        // Find refund payment record
        if (validatedData.refundPaymentId) {
            refundPayment = await PaymentModel.findById(validatedData.refundPaymentId);

            if (!refundPayment) {
                return NextResponse.json(
                    { message: "Refund payment not found" },
                    { status: 404 }
                );
            }

            if (!refundPayment.isRefund) {
                return NextResponse.json(
                    { message: "This is not a refund payment" },
                    { status: 400 }
                );
            }

            refundRefId = refundPayment.gatewayPaymentId || validatedData.refundRefId;
        } else {
            refundRefId = validatedData.refundRefId;
        }

        if (!refundRefId) {
            return NextResponse.json(
                {
                    message: "Refund reference ID not found",
                    hint: "Refund may not have been initiated yet"
                },
                { status: 400 }
            );
        }

        console.log("🔍 Querying refund status:", {
            refundPaymentId: refundPayment?._id,
            refundRefId,
            requestedBy: session.user.email,
        });

        // Query refund status from SSLCommerz
        const refundStatusResponse = await sslCommerz.refundQuery({
            refund_ref_id: refundRefId,
        });

        console.log("✅ Refund status response:", refundStatusResponse);

        // Update refund payment record if we have one
        if (refundPayment) {
            const rawPayload: any = refundPayment.gatewayRawPayload || {};

            refundPayment.gatewayRawPayload = {
                ...rawPayload,
                statusQueries: [
                    ...(rawPayload.statusQueries || []),
                    {
                        ...refundStatusResponse,
                        queriedBy: session.user.email,
                        queriedAt: new Date().toISOString(),
                    },
                ],
            };

            // Update payment status based on refund status
            if (refundStatusResponse.status === "refunded" ||
                refundStatusResponse.bank_status === "Success") {
                refundPayment.status = "COMPLETED";
            } else if (refundStatusResponse.status === "failed") {
                refundPayment.status = "FAILED";
            }

            await refundPayment.save();

            console.log("💾 Refund payment updated with status query");
        }

        return NextResponse.json({
            success: true,
            refundStatus: refundStatusResponse,
            refundPayment: refundPayment ? {
                id: refundPayment._id,
                status: refundPayment.status,
                amount: refundPayment.amount,
                gateway: refundPayment.gateway,
                isRefund: refundPayment.isRefund,
            } : undefined,
        });
    } catch (error) {
        console.error("💥 Refund status query error:", error);

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { message: "Validation error", errors: error.issues },
                { status: 400 }
            );
        }

        return NextResponse.json(
            {
                message: error instanceof Error ? error.message : "Refund status query failed",
                error: error instanceof Error ? error.stack : undefined
            },
            { status: 500 }
        );
    }
}
