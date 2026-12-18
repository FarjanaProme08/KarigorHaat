import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/admin/kyc
 * List users with pending or recent KYC submissions
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "PENDING";
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {
      "nidInfo.nidNumber": { $exists: true, $ne: null },
    };

    if (status !== "all") {
      query["nidInfo.verificationStatus"] = status;
    }

    const total = await UserModel.countDocuments(query);

    const users = await UserModel.find(query)
      .select(
        "firstName lastName email mobile nidInfo profile.avatar createdAt"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get counts by status
    const statusCounts = await UserModel.aggregate([
      { $match: { "nidInfo.nidNumber": { $exists: true, $ne: null } } },
      { $group: { _id: "$nidInfo.verificationStatus", count: { $sum: 1 } } },
    ]);

    return successResponse({
      users: users.map((u: any) => ({
        _id: u._id.toString(),
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        mobile: u.mobile,
        avatar: u.profile?.avatar,
        nidInfo: {
          nidNumber: u.nidInfo?.nidNumber,
          frontImage: u.nidInfo?.frontImage,
          backImage: u.nidInfo?.backImage,
          verificationStatus: u.nidInfo?.verificationStatus,
          verifiedAt: u.nidInfo?.verifiedAt,
        },
        createdAt: u.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: statusCounts.reduce((acc, s) => {
        acc[s._id] = s.count;
        return acc;
      }, {} as Record<string, number>),
    });
  } catch (error: any) {
    console.error("Admin KYC list error:", error);
    return errorResponse(error.message || "Failed to fetch KYC data", 500);
  }
}

/**
 * PATCH /api/admin/kyc
 * Verify or reject KYC
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const body = await request.json();
    const { userId, action, rejectionReason } = body;

    if (!userId || !action) {
      return errorResponse("User ID and action are required", 400);
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return errorResponse("User not found", 404);
    }

    if (!user.nidInfo) {
      return errorResponse("No KYC data found for this user", 400);
    }

    switch (action) {
      case "verify":
        user.nidInfo.verificationStatus = "VERIFIED";
        user.nidInfo.verifiedAt = new Date();
        // Also update user status if pending
        if (user.status === "PENDING_VERIFICATION") {
          user.status = "ACTIVE";
        }
        break;

      case "reject":
        user.nidInfo.verificationStatus = "REJECTED";
        // Optionally store rejection reason in a separate field
        break;

      default:
        return errorResponse("Invalid action", 400);
    }

    await user.save();

    return successResponse(
      {
        userId: user._id.toString(),
        verificationStatus: user.nidInfo.verificationStatus,
      },
      `KYC ${action === "verify" ? "verified" : "rejected"} successfully`
    );
  } catch (error: any) {
    console.error("Admin KYC update error:", error);
    return errorResponse(error.message || "Failed to update KYC", 500);
  }
}

/**
 * POST /api/admin/kyc
 * Admin manually adds/updates KYC data for a user
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const body = await request.json();
    const { userId, nidNumber, verificationStatus, adminNotes } = body;

    if (!userId || !nidNumber) {
      return errorResponse("User ID and NID number are required", 400);
    }

    const validStatuses = ["PENDING", "VERIFIED", "REJECTED"];
    const status = validStatuses.includes(verificationStatus)
      ? verificationStatus
      : "VERIFIED";

    const user = await UserModel.findById(userId);
    if (!user) {
      return errorResponse("User not found", 404);
    }

    // Set NID info
    (user as any).nidInfo = {
      nidNumber: nidNumber.trim(),
      verificationStatus: status,
      ...(status === "VERIFIED" ? { verifiedAt: new Date() } : {}),
    };

    // If verified, also activate the user if they're pending
    if (status === "VERIFIED" && user.status === "PENDING_VERIFICATION") {
      user.status = "ACTIVE";
    }

    await user.save();

    return successResponse(
      {
        userId: user._id.toString(),
        nidInfo: {
          nidNumber: (user as any).nidInfo.nidNumber,
          verificationStatus: (user as any).nidInfo.verificationStatus,
          verifiedAt: (user as any).nidInfo.verifiedAt,
        },
      },
      `KYC data ${user.nidInfo ? "updated" : "added"} successfully`
    );
  } catch (error: any) {
    console.error("Admin manual KYC error:", error);
    return errorResponse(error.message || "Failed to add KYC data", 500);
  }
}
