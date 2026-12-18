import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { CouponModel } from "@/model/Coupon";
import {
  errorResponse,
  successResponse,
  requireRole,
  validateObjectId,
} from "@/lib/api-utils";
import { UpdateCouponSchema } from "@/lib/validation";

// GET /api/coupons/[id] - Get single coupon
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
    await dbConnect();

    if (!validateObjectId(id)) {
      return errorResponse("Invalid coupon ID", 400);
    }

    const filter: any = { _id: id, isDeleted: false };

    // Artisan can only view their own coupons
    if (session.user.role === "ARTISAN") {
      filter.artisanId = session.user.id;
    }

    const coupon = await CouponModel.findOne(filter)
      .populate("artisanId", "firstName lastName")
      .lean();

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse({ coupon });
  } catch (error: any) {
    console.error("Get coupon error:", error);
    return errorResponse(error.message || "Failed to fetch coupon", 500);
  }
}

// PATCH /api/coupons/[id] - Update coupon
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
    await dbConnect();

    if (!validateObjectId(id)) {
      return errorResponse("Invalid coupon ID", 400);
    }

    const body = await request.json();
    const validated = UpdateCouponSchema.parse(body);

    const filter: any = { _id: id, isDeleted: false };

    // Artisan can only update their own coupons
    if (session.user.role === "ARTISAN") {
      filter.artisanId = session.user.id;
      // Artisan cannot change scope
      if (validated.scope && validated.scope !== "ARTISAN") {
        return errorResponse(
          "Artisans can only manage artisan-scoped coupons",
          403,
        );
      }
      // Artisan cannot change costBearer
      if (validated.costBearer && validated.costBearer !== "SELLER") {
        return errorResponse(
          "Artisans cannot set platform as cost bearer",
          403,
        );
      }
    }

    const updates: any = { ...validated };

    // Convert date strings to Dates if provided
    if (validated.validFrom) {
      updates.validFrom = new Date(validated.validFrom);
    }
    if (validated.validUntil) {
      updates.validUntil = new Date(validated.validUntil);
    }
    if (validated.code) {
      updates.code = validated.code.toUpperCase();
    }

    const coupon = await CouponModel.findOneAndUpdate(
      filter,
      { $set: updates },
      { new: true, runValidators: true },
    ).lean();

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse({ coupon }, "Coupon updated successfully");
  } catch (error: any) {
    console.error("Update coupon error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    if (error.code === 11000) {
      return errorResponse("A coupon with this code already exists", 400);
    }
    return errorResponse(error.message || "Failed to update coupon", 500);
  }
}

// DELETE /api/coupons/[id] - Soft-delete coupon
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
    await dbConnect();

    if (!validateObjectId(id)) {
      return errorResponse("Invalid coupon ID", 400);
    }

    const filter: any = { _id: id, isDeleted: false };

    // Artisan can only delete their own coupons
    if (session.user.role === "ARTISAN") {
      filter.artisanId = session.user.id;
    }

    const coupon = await CouponModel.findOneAndUpdate(
      filter,
      { $set: { isDeleted: true, isActive: false } },
      { new: true },
    );

    if (!coupon) {
      return errorResponse("Coupon not found", 404);
    }

    return successResponse(null, "Coupon deleted successfully");
  } catch (error: any) {
    console.error("Delete coupon error:", error);
    return errorResponse(error.message || "Failed to delete coupon", 500);
  }
}
