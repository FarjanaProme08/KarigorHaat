import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const dateFilter: any = {};
    if (startDate || endDate) {
      dateFilter.createdAt = {};
      if (startDate) {
        dateFilter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        dateFilter.createdAt.$lte = end;
      }
    }

    // Calculate accurate stats across the database matching filters
    const totalOrders = await OrderModel.countDocuments({
      isDeleted: false,
      ...dateFilter,
    });

    // Status counts
    const statusCounts = await OrderModel.aggregate([
      { $match: { isDeleted: false, ...dateFilter } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const countsByStatus = statusCounts.reduce(
      (acc, curr) => {
        acc[curr._id] = curr.count;
        return acc;
      },
      {} as Record<string, number>,
    );

    // Total platform revenue (10% of non-canceled orders)
    const revenueAgg = await OrderModel.aggregate([
      {
        $match: {
          isDeleted: false,
          status: { $ne: "CANCELED" },
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: null,
          totalSales: { $sum: "$totals.grandTotal.amount" },
        },
      },
    ]);

    const totalSales = revenueAgg[0]?.totalSales || 0;
    const platformRevenue = Math.round(totalSales * 0.1); // 10% platform fee

    return successResponse({
      totalOrders,
      statusCounts: {
        PENDING: countsByStatus["PENDING"] || 0,
        PROCESSING: countsByStatus["PROCESSING"] || 0,
        SHIPPED: countsByStatus["SHIPPED"] || 0,
        DELIVERED: countsByStatus["DELIVERED"] || 0,
        CANCELED: countsByStatus["CANCELED"] || 0,
      },
      platformRevenue,
    });
  } catch (error: any) {
    console.error("Admin order stats error:", error);
    return errorResponse(error.message || "Failed to fetch order stats", 500);
  }
}
