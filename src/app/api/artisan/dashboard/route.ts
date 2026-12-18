import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { ProductModel } from "@/model/Product";
import { OrderModel } from "@/model/Order";
import { PayoutModel } from "@/model/Payout";
import { PortfolioModel } from "@/model/Portfolio";
import { ReviewModel } from "@/model/Review";

// GET — Dashboard stats for the Artisan
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ARTISAN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const artisanId = session.user.id;

    // Parallel queries for all stats
    const [
      totalProducts,
      activeProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      deliveredOrders,
      portfolio,
      reviews,
      payouts,
    ] = await Promise.all([
      ProductModel.countDocuments({ artisan: artisanId, isDeleted: false }),
      ProductModel.countDocuments({
        artisan: artisanId,
        isDeleted: false,
        status: "ACTIVE",
      }),
      ProductModel.countDocuments({
        artisan: artisanId,
        isDeleted: false,
        status: "ACTIVE",
        stockQuantity: 0,
      }),
      OrderModel.countDocuments({
        "items.artisanId": artisanId,
        isDeleted: false,
      }),
      OrderModel.countDocuments({
        "items.artisanId": artisanId,
        status: "PENDING",
        isDeleted: false,
      }),
      OrderModel.countDocuments({
        "items.artisanId": artisanId,
        status: "COMPLETED",
        isDeleted: false,
      }),
      OrderModel.countDocuments({
        "items.artisanId": artisanId,
        status: "DELIVERED",
        isDeleted: false,
      }),
      PortfolioModel.findOne({ artisan: artisanId })
        .select("viewCount averageRating reviewCount slug")
        .lean(),
      ReviewModel.find({ artisan: artisanId })
        .sort({ createdAt: -1 })
        .limit(5)
        .select("rating comment createdAt")
        .lean(),
      PayoutModel.find({ artisanId }).lean(),
    ]);

    // Calculate total revenue
    const totalRevenue = payouts.reduce(
      (sum: number, p: any) => sum + (p.totalEarnings?.amount || 0),
      0,
    );

    // --- Historical Data Aggregation (Last 6 months) ---
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);

    // Monthly Revenue
    const revenueStats = await PayoutModel.aggregate([
      {
        $match: {
          artisanId: artisanId,
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: { $month: "$createdAt" },
          monthDate: { $first: "$createdAt" },
          revenue: { $sum: "$totalEarnings.amount" },
        },
      },
      { $sort: { monthDate: 1 } },
    ]);

    // Monthly Orders
    const orderStats = await OrderModel.aggregate([
      {
        $match: {
          "items.artisanId": artisanId,
          createdAt: { $gte: sixMonthsAgo },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: { $month: "$createdAt" },
          monthDate: { $first: "$createdAt" },
          orders: { $sum: 1 },
        },
      },
      { $sort: { monthDate: 1 } },
    ]);

    // Build chart data
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const chartData = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const monthIndex = d.getMonth() + 1;
      const monthName = monthNames[d.getMonth()];

      const rev = revenueStats.find((s: any) => s._id === monthIndex);
      const ord = orderStats.find((s: any) => s._id === monthIndex);

      chartData.push({
        name: monthName,
        revenue: rev?.revenue || 0,
        orders: ord?.orders || 0,
      });
    }

    return NextResponse.json({
      products: {
        total: totalProducts,
        active: activeProducts,
        outOfStock: outOfStockProducts,
      },
      orders: {
        total: totalOrders,
        pending: pendingOrders,
        completed: completedOrders,
        delivered: deliveredOrders,
      },
      earnings: {
        totalRevenue: { amount: totalRevenue, currency: "BDT" },
        totalPayouts: payouts.length,
      },
      profile: {
        portfolioViews: (portfolio as any)?.viewCount || 0,
        averageRating: (portfolio as any)?.averageRating || 0,
        reviewCount: (portfolio as any)?.reviewCount || 0,
        portfolioSlug: (portfolio as any)?.slug || null,
      },
      recentReviews: JSON.parse(JSON.stringify(reviews)),
      analytics: chartData,
    });
  } catch (error) {
    console.error("Artisan dashboard stats error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
