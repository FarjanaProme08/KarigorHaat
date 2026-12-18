import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel } from "@/model/CustomOrder";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/custom-orders
 * Fetch custom orders with filtering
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
    const fromDate = searchParams.get("fromDate");
    const toDate = searchParams.get("toDate");

    const query: FilterQuery<any> = {};

    if (status && status !== "all") {
      query.status = status;
    }

    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) {
        query.createdAt.$gte = new Date(fromDate);
      }
      if (toDate) {
        const toDateObj = new Date(toDate);
        toDateObj.setHours(23, 59, 59, 999);
        query.createdAt.$lte = toDateObj;
      }
    }

    const skip = (page - 1) * limit;

    const orders = await CustomOrderModel.find(query)
      .populate("buyerId", "firstName lastName email")
      .populate("activeArtisanId", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await CustomOrderModel.countDocuments(query);

    return successResponse({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Fetch custom orders error:", error);
    return errorResponse(error.message || "Failed to fetch custom orders", 500);
  }
}
