import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel } from "@/model/CustomOrder";
import { errorResponse, successResponse } from "@/lib/api-utils";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const [totalOrders, activeCount, completedCount, completedOrders] =
      await Promise.all([
        CustomOrderModel.countDocuments(),
        CustomOrderModel.countDocuments({
          status: {
            $in: ["ACTIVE", "IN_PROGRESS", "NEGOTIATION", "WAITING_FOR_QUOTES"],
          },
        }),
        CustomOrderModel.countDocuments({ status: "COMPLETED" }),
        CustomOrderModel.find({ status: "COMPLETED" })
          .select("budgetMax proposals")
          .lean(),
      ]);

    // Calculate total revenue from completed orders
    let totalRevenue = 0;
    completedOrders.forEach((order: any) => {
      const acceptedProposal = order.proposals?.find(
        (p: any) => p.status === "ACCEPTED",
      );
      if (acceptedProposal && acceptedProposal.price?.amount) {
        totalRevenue += acceptedProposal.price.amount;
      } else if (order.budgetMax?.amount) {
        totalRevenue += order.budgetMax.amount;
      }
    });

    return successResponse({
      stats: {
        totalOrders,
        activeCount,
        completedCount,
        totalRevenue,
      },
    });
  } catch (error: any) {
    console.error("Error fetching admin custom order stats:", error);
    return errorResponse(error.message || "Failed to fetch stats", 500);
  }
}
