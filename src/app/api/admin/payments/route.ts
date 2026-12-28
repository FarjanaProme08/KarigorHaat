import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PaymentModel } from "@/model/Payment";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/payments
 * Fetch payments with filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const status = searchParams.get("status");
        const gateway = searchParams.get("gateway");

        const query: FilterQuery<any> = {};

        if (status && status !== "all") {
            query.status = status;
        }

        if (gateway && gateway !== "all") {
            // Check both gateway enum and mfsProvider enum
            query.$or = [{ gateway: gateway }, { mfsProvider: gateway }];
        }

        const skip = (page - 1) * limit;

        const payments = await PaymentModel.find(query)
            .populate("payerId", "firstName lastName email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const total = await PaymentModel.countDocuments(query);

        // Calculate total revenue (paid/captured non-refund payments)
        const revenueAgg = await PaymentModel.aggregate([
            {
                $match: {
                    status: { $in: ["PAID", "CAPTURED", "COMPLETED"] },
                    isRefund: { $ne: true },
                },
            },
            { $group: { _id: null, total: { $sum: "$amount.amount" } } },
        ]);
        const totalRevenue = revenueAgg[0]?.total || 0;

        return successResponse({
            payments,
            stats: { totalRevenue },
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Fetch payments error:", error);
        return errorResponse(error.message || "Failed to fetch payments", 500);
    }
}
