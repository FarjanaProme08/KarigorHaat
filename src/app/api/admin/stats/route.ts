import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/admin/stats
 * Get dashboard statistics
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    // Get date ranges
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // User stats
    const totalUsers = await UserModel.countDocuments();
    const usersThisMonth = await UserModel.countDocuments({
      createdAt: { $gte: startOfMonth },
    });
    const usersLastMonth = await UserModel.countDocuments({
      createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
    });
    const userChange =
      usersLastMonth > 0
        ? Math.round(((usersThisMonth - usersLastMonth) / usersLastMonth) * 100)
        : usersThisMonth > 0
          ? 100
          : 0;

    // Pending KYC
    const pendingKyc = await UserModel.countDocuments({
      "nidInfo.verificationStatus": "PENDING",
    });

    // Recent activity (last 5 users)
    const recentUsers = await UserModel.find()
      .select("firstName lastName roles createdAt")
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    // Try to get optional model counts (may not exist)
    let totalOrders = 0;
    let ordersThisMonth = 0;
    let ordersLastMonth = 0;
    let openTickets = 0;
    let urgentTickets = 0;
    let revenueThisMonth = 0;
    let revenueLastMonth = 0;

    let unresolvedFraudAlerts = 0;
    let activeCustomOrders = 0;
    let totalPortfolios = 0;
    let publicPortfolios = 0;

    try {
      const { OrderModel } = await import("@/model/Order");
      totalOrders = await OrderModel.countDocuments();
      ordersThisMonth = await OrderModel.countDocuments({
        createdAt: { $gte: startOfMonth },
      });
      ordersLastMonth = await OrderModel.countDocuments({
        createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
      });
    } catch (e) {
      /* Model might not exist */
    }

    try {
      const { SupportTicketModel } = await import("@/model/SupportTicket");
      openTickets = await SupportTicketModel.countDocuments({
        status: { $in: ["OPEN", "IN_PROGRESS"] },
      });
      urgentTickets = await SupportTicketModel.countDocuments({
        status: { $in: ["OPEN", "IN_PROGRESS"] },
        priority: "URGENT",
      });
    } catch (e) {
      /* Model might not exist */
    }

    try {
      const { PaymentModel } = await import("@/model/Payment");
      const revenueAgg = await PaymentModel.aggregate([
        {
          $match: {
            status: { $in: ["PAID", "CAPTURED", "COMPLETED"] },
            isRefund: { $ne: true },
            createdAt: { $gte: startOfMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount.amount" } } },
      ]);
      revenueThisMonth = revenueAgg[0]?.total || 0;

      const revenueLastMonthAgg = await PaymentModel.aggregate([
        {
          $match: {
            status: { $in: ["PAID", "CAPTURED", "COMPLETED"] },
            isRefund: { $ne: true },
            createdAt: { $gte: startOfLastMonth, $lte: endOfLastMonth },
          },
        },
        { $group: { _id: null, total: { $sum: "$amount.amount" } } },
      ]);
      revenueLastMonth = revenueLastMonthAgg[0]?.total || 0;
    } catch (e) {
      /* Model might not exist */
    }



    try {
      const { FraudAlertModel } = await import("@/model/FraudAlert");
      unresolvedFraudAlerts = await FraudAlertModel.countDocuments({
        isResolved: false,
      });
    } catch (e) {
      /* Model might not exist */
    }

    try {
      const { CustomOrderModel } = await import("@/model/CustomOrder");
      activeCustomOrders = await CustomOrderModel.countDocuments({
        status: {
          $in: ["WAITING_FOR_QUOTES", "NEGOTIATION", "ACTIVE", "IN_PROGRESS"],
        },
      });
    } catch (e) {
      /* Model might not exist */
    }

    try {
      const { PortfolioModel } = await import("@/model/Portfolio");
      totalPortfolios = await PortfolioModel.countDocuments();
      publicPortfolios = await PortfolioModel.countDocuments({
        isPublic: true,
      });
    } catch (e) {
      /* Model might not exist */
    }

    const orderChange =
      ordersLastMonth > 0
        ? Math.round(
          ((ordersThisMonth - ordersLastMonth) / ordersLastMonth) * 100
        )
        : ordersThisMonth > 0
          ? 100
          : 0;

    const revenueChange =
      revenueLastMonth > 0
        ? Math.round(
          ((revenueThisMonth - revenueLastMonth) / revenueLastMonth) * 100
        )
        : revenueThisMonth > 0
          ? 100
          : 0;

    // Revenue History (Last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    let revenueHistory = [];
    try {
      const { PaymentModel } = await import("@/model/Payment");
      revenueHistory = await PaymentModel.aggregate([
        {
          $match: {
            status: { $in: ["PAID", "CAPTURED", "COMPLETED"] },
            isRefund: { $ne: true },
            createdAt: { $gte: thirtyDaysAgo }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            amount: { $sum: "$amount.amount" }
          }
        },
        { $sort: { _id: 1 } }
      ]);
    } catch (e) { }

    // User Growth (Last 30 days)
    let userGrowth = [];
    try {
      userGrowth = await UserModel.aggregate([
        {
          $match: { createdAt: { $gte: thirtyDaysAgo } }
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            count: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ]);
    } catch (e) { }

    return successResponse({
      stats: {
        users: { total: totalUsers, change: userChange },
        orders: { total: totalOrders, change: orderChange },
        revenue: { total: revenueThisMonth, change: revenueChange }, // revenueThisMonth is already total amount
        tickets: { open: openTickets, urgent: urgentTickets },
      },
      charts: {
        revenue: revenueHistory.map((item: any) => ({
          date: item._id,
          amount: item.amount
        })),
        users: userGrowth.map((item: any) => ({
          date: item._id,
          count: item.count
        }))
      },
      pending: {
        kyc: pendingKyc,
        fraudAlerts: unresolvedFraudAlerts,
        customOrders: activeCustomOrders,
      },
      overview: {
        portfolios: { total: totalPortfolios, public: publicPortfolios },
      },
      recentActivity: {
        users: recentUsers.map((u: any) => {
          return {
            _id: (u as any)._id.toString(),
            name: `${(u as any).firstName || ""} ${(u as any).lastName || ""}`.trim() || "Unknown",
            roles: (u as any).roles || [],
            createdAt: (u as any).createdAt,
          };
        }),
        orders: [],
      },
    });
  } catch (error: any) {
    console.error("Admin stats error:", error);
    return errorResponse(error.message || "Failed to fetch stats", 500);
  }
}
