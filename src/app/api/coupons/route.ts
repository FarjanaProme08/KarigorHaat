import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { CouponModel } from "@/model/Coupon";
import {
  errorResponse,
  successResponse,
  requireAuth,
  requireRole,
  parseQueryInt,
} from "@/lib/api-utils";
import { CreateCouponSchema } from "@/lib/validation";

// GET /api/coupons - List coupons (admin sees all, artisan sees own)
export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);
    const search = searchParams.get("search");
    const scope = searchParams.get("scope");
    const isActive = searchParams.get("isActive");

    const filter: any = { isDeleted: false };

    // Artisan can only see their own coupons
    if (session.user.role === "ARTISAN") {
      filter.artisanId = session.user.id;
      filter.scope = "ARTISAN";
    } else if (scope) {
      filter.scope = scope;
    }

    if (isActive !== null && isActive !== undefined) {
      filter.isActive = isActive === "true";
    }

    if (search) {
      filter.$or = [
        { code: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await CouponModel.countDocuments(filter);

    const coupons = await CouponModel.find(filter)
      .populate("artisanId", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return successResponse({
      coupons,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Coupon list error:", error);
    return errorResponse(error.message || "Failed to fetch coupons", 500);
  }
}

// POST /api/coupons - Create a new coupon
export async function POST(request: NextRequest) {
  try {
    const session = await requireRole(request, ["ADMIN", "ARTISAN"]);
    await dbConnect();

    const body = await request.json();
    const validated = CreateCouponSchema.parse(body);

    // Artisan can only create ARTISAN scope coupons for themselves
    if (session.user.role === "ARTISAN") {
      if (validated.scope !== "ARTISAN") {
        return errorResponse(
          "Artisans can only create artisan-scoped coupons",
          403,
        );
      }
      validated.artisanId = session.user.id;
      validated.costBearer = "SELLER"; // Artisan coupons always deduct from seller
    }


    
    // Admin creating PLATFORM scope doesn't need artisanId
    if (validated.scope === "PLATFORM") {
      delete validated.artisanId;
      delete (validated as any).ngoId;
    }

    // Check for duplicate code
    const existing = await CouponModel.findOne({
      code: validated.code.toUpperCase(),
      isDeleted: false,
    });
    if (existing) {
      return errorResponse("A coupon with this code already exists", 400);
    }

    // Validate percentage is 0-100
    if (validated.type === "PERCENTAGE" && validated.value > 100) {
      return errorResponse("Percentage discount cannot exceed 100%", 400);
    }

    const coupon = await CouponModel.create({
      ...validated,
      code: validated.code.toUpperCase(),
      validFrom: new Date(validated.validFrom),
      validUntil: new Date(validated.validUntil),
      usedCount: 0,
      isActive: true,
      isDeleted: false,
    });

    return successResponse({ coupon }, "Coupon created successfully!", 201);
  } catch (error: any) {
    console.error("Coupon creation error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    if (error.code === 11000) {
      return errorResponse("A coupon with this code already exists", 400);
    }
    return errorResponse(error.message || "Failed to create coupon", 500);
  }
}
