import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { errorResponse, successResponse, validateObjectId } from "@/lib/api-utils";
import { UserModel } from "@/model/User";

const updateTierSchema = z.object({
  isVerifiedWomanArtisan: z.boolean(),
});

/**
 * PATCH /api/admin/artisans/[id]/tier
 * Toggle verified woman artisan status and corresponding commission tier.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return errorResponse("Unauthorized", 401);
    }

    const isAdmin =
      session.user.role === "ADMIN" || session.user.roles?.includes("ADMIN");
    if (!isAdmin) {
      return errorResponse("Forbidden: Admin access required", 403);
    }

    const { id } = await params;
    if (!validateObjectId(id)) {
      return errorResponse("Invalid artisan ID", 400);
    }

    const body = await request.json();
    const { isVerifiedWomanArtisan } = updateTierSchema.parse(body);
    const commissionTier = isVerifiedWomanArtisan
      ? "women_subsidized"
      : "standard";

    await dbConnect();

    const updated = (await UserModel.findOneAndUpdate(
      { _id: id, roles: "ARTISAN" },
      { $set: { isVerifiedWomanArtisan, commissionTier } },
      {
        new: true,
        projection: { _id: 0, isVerifiedWomanArtisan: 1, commissionTier: 1 },
      },
    ).lean()) as {
      isVerifiedWomanArtisan: boolean;
      commissionTier: "standard" | "women_subsidized";
    } | null;

    if (!updated) {
      return errorResponse("Artisan not found", 404);
    }

    return successResponse({
      isVerifiedWomanArtisan: updated.isVerifiedWomanArtisan,
      commissionTier: updated.commissionTier,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return errorResponse(error, 400);
    }
    console.error("Update artisan commission tier error:", error);
    return errorResponse(error.message || "Failed to update commission tier", 500);
  }
}
