import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { UserInteractionModel } from "@/model/UserInteraction";
import { OrderModel } from "@/model/Order";
import { errorResponse, successResponse } from "@/lib/api-utils";
import mongoose from "mongoose";

function getDateFilter(range: string): Date | null {
  if (range === "all") return null;
  const now = new Date();
  if (range === "7d") {
    now.setDate(now.getDate() - 7);
  } else {
    // default 30d
    now.setDate(now.getDate() - 30);
  }
  return now;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || session.user?.role !== "ADMIN") {
      return errorResponse("Unauthorized", 401);
    }

    await dbConnect();

    const range = request.nextUrl.searchParams.get("range") || "30d";
    const sinceDate = getDateFilter(range);

    // Build a reusable date match condition
    const dateMatch = sinceDate ? { createdAt: { $gte: sinceDate } } : {};

    // 1. Get top searched terms
    const topSearches = await UserInteractionModel.aggregate([
      {
        $match: {
          actionType: "SEARCH",
          ...dateMatch,
        },
      },
      {
        $group: {
          _id: "$metadata.searchTerm",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { term: "$_id", count: 1, _id: 0 } },
    ]);

    // 2. Get top viewed categories
    const topCategories = await UserInteractionModel.aggregate([
      {
        $match: {
          actionType: "VIEW_CATEGORY",
          "metadata.category": { $exists: true, $ne: null },
          ...dateMatch,
        },
      },
      {
        $group: {
          _id: "$metadata.category",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      { $project: { category: "$_id", count: 1, _id: 0 } },
    ]);

    // 3. Get generic engagement stats
    const engagementStats = await UserInteractionModel.aggregate([
      {
        $match: {
          ...dateMatch,
        },
      },
      {
        $group: {
          _id: "$actionType",
          count: { $sum: 1 },
        },
      },
    ]);

    // 4. Top viewed products
    const topViewedProducts = await UserInteractionModel.aggregate([
      {
        $match: {
          actionType: "VIEW_PRODUCT",
          targetId: { $exists: true, $ne: null },
          ...dateMatch,
        },
      },
      {
        $group: {
          _id: "$targetId",
          productTitle: { $first: "$metadata.productTitle" },
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
      {
        $project: {
          productTitle: { $ifNull: ["$productTitle", "Unknown Product"] },
          views: 1,
          _id: 0,
        },
      },
    ]);

    // 5. Top purchased products (from Order items)
    const orderDateMatch = sinceDate
      ? { createdAt: { $gte: sinceDate } }
      : {};
    const topPurchasedProducts = await OrderModel.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          status: { $nin: ["CANCELED"] },
          ...orderDateMatch,
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.productId",
          productTitle: { $first: "$items.productTitle" },
          category: { $first: "$items.productCategory" },
          totalSold: { $sum: "$items.quantity" },
          totalOrders: { $sum: 1 },
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 10 },
      {
        $project: {
          productTitle: 1,
          category: 1,
          totalSold: 1,
          totalOrders: 1,
          _id: 0,
        },
      },
    ]);

    // 6. Financial Overview
    const financialOverview = await OrderModel.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          status: { $nin: ["CANCELED"] },
          ...orderDateMatch,
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totals.grandTotal.amount" },
          totalOrdersCount: { $sum: 1 },
        },
      },
    ]);

    const financialStats = financialOverview.length > 0 ? {
      revenue: financialOverview[0].totalRevenue,
      orders: financialOverview[0].totalOrdersCount,
      aov: financialOverview[0].totalOrdersCount > 0
        ? financialOverview[0].totalRevenue / financialOverview[0].totalOrdersCount
        : 0
    } : { revenue: 0, orders: 0, aov: 0 };

    // 7. Top Viewed Artisans
    const topViewedArtisans = await UserInteractionModel.aggregate([
      {
        $match: {
          actionType: "VIEW_ARTISAN",
          ...dateMatch,
        },
      },
      {
        $group: {
          _id: "$targetId",
          artisanName: { $first: "$metadata.artisanName" },
          views: { $sum: 1 },
        },
      },
      { $sort: { views: -1 } },
      { $limit: 10 },
      {
        $project: {
          artisanName: { $ifNull: ["$artisanName", "Unknown Artisan"] },
          views: 1,
          _id: 0,
        },
      },
    ]);

    // 8. Top Selling Artisans (from Order items, with name lookup)
    const topSellingArtisans = await OrderModel.aggregate([
      {
        $match: {
          isDeleted: { $ne: true },
          status: { $nin: ["CANCELED"] },
          ...orderDateMatch,
        },
      },
      { $unwind: "$items" },
      {
        $group: {
          _id: "$items.artisanId",
          totalSold: { $sum: "$items.quantity" },
          totalRevenue: { $sum: "$items.subtotal.amount" },
          totalOrders: { $addToSet: "$_id" },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "artisanUser",
        },
      },
      { $unwind: { path: "$artisanUser", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          artisanName: {
            $ifNull: [
              "$artisanUser.artisanMetadata.displayName",
              {
                $concat: [
                  { $ifNull: ["$artisanUser.firstName", ""] },
                  " ",
                  { $ifNull: ["$artisanUser.lastName", ""] },
                ],
              },
            ],
          },
          totalSold: 1,
          totalRevenue: 1,
          totalOrders: { $size: "$totalOrders" },
          _id: 0,
        },
      },
      { $sort: { totalSold: -1 } },
      { $limit: 10 },
    ]);

    return successResponse(
      {
        topSearches,
        topCategories,
        engagementStats: engagementStats.reduce((acc: any, curr: any) => {
          acc[curr._id] = curr.count;
          return acc;
        }, {}),
        topViewedProducts,
        topPurchasedProducts,
        financialStats,
        topViewedArtisans,
        topSellingArtisans,
      },
      "Analytics fetched successfully",
    );
  } catch (error: any) {
    console.error("Admin Analytics API Error:", error);
    return errorResponse("Failed to fetch analytics", 500);
  }
}
