import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PayoutModel } from "@/model/Payout";
import { NotificationModel } from "@/model/Notification";
import { errorResponse, successResponse, requireAuth, requireRole, parseQueryInt, validateObjectId } from "@/lib/api-utils";

// GET /api/payouts - List payouts
export async function GET(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const status = searchParams.get("status");
        const page = parseQueryInt(searchParams.get("page"), 1, 1);
        const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);

        const filter: any = {};

        // Role-based filtering
        if (session.user.role === "ARTISAN") {
            filter.artisanId = session.user.id;
        } else if (session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        if (status) {
            filter.status = status;
        }

        const skip = (page - 1) * limit;
        const total = await PayoutModel.countDocuments(filter);

        const payouts = await PayoutModel.find(filter)
            .populate("artisanId", "firstName lastName email artisanMetadata")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        // Calculate summary for artisan
        let summary = null;
        if (session.user.role === "ARTISAN") {
            const pendingPayout = await PayoutModel.findOne({
                artisanId: session.user.id,
                status: "PENDING",
            });

            summary = {
                pendingAmount: pendingPayout?.netAmount?.amount || 0,
                pendingOrderCount: pendingPayout?.orders?.length || 0,
                currency: "BDT",
            };
        }

        return successResponse({
            payouts,
            summary,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("List payouts error:", error);
        return errorResponse(error.message || "Failed to fetch payouts", 500);
    }
}

// POST /api/payouts - Request payout (Artisan)
export async function POST(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        if (session.user.role !== "ARTISAN") {
            return errorResponse("Only artisans can request payouts", 403);
        }

        // Find pending payout for this artisan
        const payout = await PayoutModel.findOne({
            artisanId: session.user.id,
            status: "PENDING",
        });

        if (!payout) {
            return errorResponse("No pending earnings to request payout for", 400);
        }

        if (payout.orders.length === 0) {
            return errorResponse("No completed orders to request payout for", 400);
        }

        // Update status to REQUESTED
        payout.status = "REQUESTED";
        payout.requestedAt = new Date();
        await payout.save();

        // Create notification
        await NotificationModel.create({
            userId: session.user.id,
            type: "PAYOUT_REQUESTED",
            title: "Payout Requested",
            message: `Your payout request for ৳${payout.netAmount.amount.toLocaleString()} has been submitted.`,
            payoutId: payout._id,
            isRead: false,
        });

        return successResponse(
            { payout },
            "Payout requested successfully. Admin will process it shortly."
        );
    } catch (error: any) {
        console.error("Request payout error:", error);
        return errorResponse(error.message || "Failed to request payout", 500);
    }
}

// PATCH /api/payouts - Process payout (Admin)
export async function PATCH(request: NextRequest) {
    try {
        const session = await requireRole(request, ["ADMIN"]);
        await dbConnect();

        const body = await request.json();
        const { payoutId, action, adminNote, transactionRef } = body;

        if (!validateObjectId(payoutId)) {
            return errorResponse("Invalid payout ID", 400);
        }

        if (!["approve", "reject", "complete"].includes(action)) {
            return errorResponse("Invalid action. Use: approve, reject, complete", 400);
        }

        const payout = await PayoutModel.findById(payoutId);

        if (!payout) {
            return errorResponse("Payout not found", 404);
        }

        let notificationMessage = "";

        switch (action) {
            case "approve":
                if (payout.status !== "REQUESTED") {
                    return errorResponse("Can only approve requested payouts", 400);
                }
                payout.status = "PROCESSING";
                payout.processedAt = new Date();
                notificationMessage = `Your payout request for ৳${payout.netAmount.amount.toLocaleString()} is being processed.`;
                break;

            case "reject":
                if (!["REQUESTED", "PROCESSING"].includes(payout.status)) {
                    return errorResponse("Can only reject requested or processing payouts", 400);
                }
                payout.status = "REJECTED";
                payout.adminNote = adminNote;
                notificationMessage = `Your payout request was rejected. ${adminNote || ""}`;
                break;

            case "complete":
                if (payout.status !== "PROCESSING") {
                    return errorResponse("Can only complete processing payouts", 400);
                }
                payout.status = "COMPLETED";
                payout.completedAt = new Date();
                payout.transactionRef = transactionRef;
                payout.adminNote = adminNote;
                notificationMessage = `Your payout of ৳${payout.netAmount.amount.toLocaleString()} has been completed.${transactionRef ? ` Ref: ${transactionRef}` : ""}`;
                break;
        }

        await payout.save();

        // Notify artisan
        await NotificationModel.create({
            userId: payout.artisanId,
            type: "PAYOUT_COMPLETED",
            title: action === "complete" ? "Payout Completed" : action === "reject" ? "Payout Rejected" : "Payout Processing",
            message: notificationMessage,
            payoutId: payout._id,
            isRead: false,
        });

        return successResponse(
            { payout },
            `Payout ${action}d successfully`
        );
    } catch (error: any) {
        console.error("Process payout error:", error);
        return errorResponse(error.message || "Failed to process payout", 500);
    }
}
