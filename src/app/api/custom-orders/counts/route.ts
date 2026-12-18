import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel } from "@/model";
import { Types } from "mongoose";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = new Types.ObjectId(session.user.id);
    const userRole = session.user.role;

    const baseQuery: Record<string, unknown> = {};

    if (userRole === "BUYER") {
      baseQuery.buyerId = userId;

      const [all, negotiation, active, completed, cancelled] =
        await Promise.all([
          CustomOrderModel.countDocuments(baseQuery),
          CustomOrderModel.countDocuments({
            ...baseQuery,
            status: "NEGOTIATION",
          }),
          CustomOrderModel.countDocuments({
            ...baseQuery,
            status: { $in: ["ACTIVE", "IN_PROGRESS"] },
          }),
          CustomOrderModel.countDocuments({
            ...baseQuery,
            status: "COMPLETED",
          }),
          CustomOrderModel.countDocuments({
            ...baseQuery,
            status: "CANCELLED",
          }),
        ]);

      return NextResponse.json({
        counts: {
          all,
          NEGOTIATION: negotiation,
          ACTIVE: active, // Merged ACTIVE & IN_PROGRESS in Buyer UI
          COMPLETED: completed,
          CANCELLED: cancelled,
        },
      });
    } else if (userRole === "ARTISAN") {
      // Base context: the artisan is either targeted, it is broadcast, or artisan is active
      baseQuery.$or = [
        { targetArtisanIds: userId },
        { isBroadcast: true },
        { activeArtisanId: userId },
      ];

      const [myNegotiation, active, completed] = await Promise.all([
        // For 'My Negotiations', they are either active artisan or have submitted a proposal
        CustomOrderModel.countDocuments({
          $or: [
            { activeArtisanId: userId },
            { "proposals.artisanId": userId },
            { targetArtisanIds: userId }
          ],
          status: { $in: ["WAITING_FOR_QUOTES", "NEGOTIATION"] },
        }),
        CustomOrderModel.countDocuments({
          ...baseQuery,
          status: { $in: ["ACTIVE", "IN_PROGRESS"] },
        }),
        CustomOrderModel.countDocuments({ ...baseQuery, status: "COMPLETED" }),
      ]);

      return NextResponse.json({
        counts: {
          NEGOTIATION: myNegotiation, // Mapped to 'my-negotiations' in UI
          ACTIVE: active, // Mapped to 'active' in UI
          COMPLETED: completed, // Mapped to 'completed' in UI
        },
      });
    }

    return NextResponse.json(
      { error: "Invalid role for custom order counts" },
      { status: 400 },
    );
  } catch (error) {
    console.error("Error fetching custom order counts:", error);
    return NextResponse.json(
      { error: "Failed to fetch custom order counts" },
      { status: 500 },
    );
  }
}
