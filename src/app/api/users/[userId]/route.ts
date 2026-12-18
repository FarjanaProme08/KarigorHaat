import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import {
  errorResponse,
  successResponse,
  validateObjectId,
} from "@/lib/api-utils";

/**
 * GET /api/users/[userId]
 * Get public user profile info (for displaying artisan info)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    if (!validateObjectId(userId)) {
      return errorResponse("Invalid user ID", 400);
    }

    await dbConnect();

    const user = await UserModel.findById(userId)
      .select("firstName lastName profile.avatar artisanMetadata roles")
      .lean();

    if (!user) {
      return errorResponse("User not found", 404);
    }

    return successResponse({
      _id: (user as any)._id.toString(),
      firstName: (user as any).firstName,
      lastName: (user as any).lastName,
      profile: (user as any).profile,
      artisanMetadata: (user as any).artisanMetadata,
      roles: (user as any).roles,
    });
  } catch (error: any) {
    console.error("User fetch error:", error);
    return errorResponse(error.message || "Failed to fetch user", 500);
  }
}
