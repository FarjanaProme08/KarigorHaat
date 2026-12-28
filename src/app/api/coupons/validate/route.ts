import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { CouponModel } from "@/model/Coupon";
import { ProductModel } from "@/model/Product";
import { errorResponse, successResponse, requireAuth } from "@/lib/api-utils";
import { ValidateCouponSchema } from "@/lib/validation";

// POST /api/coupons/validate - Validate a coupon code against cart items
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    await dbConnect();

    const body = await request.json();
    const validated = ValidateCouponSchema.parse(body);

    const code = validated.code.toUpperCase().trim();

    // Find the coupon
    const coupon = await CouponModel.findOne({
      code,
      isDeleted: false,
    });

    if (!coupon) {
      return errorResponse("Invalid coupon code", 400);
    }

    if (!coupon.isActive) {
      return errorResponse("This coupon is no longer active", 400);
    }

    // Check date validity
    const now = new Date();
    if (now < new Date(coupon.validFrom)) {
      return errorResponse("This coupon is not yet valid", 400);
    }
    if (now > new Date(coupon.validUntil)) {
      return errorResponse("This coupon has expired", 400);
    }

    // Check global usage limit
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
      return errorResponse("This coupon has reached its usage limit", 400);
    }

    // Check per-user limit
    const userUsageCount = coupon.usedBy.filter(
      (entry: any) => entry.userId.toString() === session.user.id,
    ).length;
    if (userUsageCount >= coupon.perUserLimit) {
      return errorResponse("You have already used this coupon", 400);
    }

    // Fetch products to calculate applicable subtotal
    const productIds = validated.items.map((item) => item.productId);
    const products = await ProductModel.find({
      _id: { $in: productIds },
      isDeleted: false,
      status: "ACTIVE",
    }).lean();

    // Calculate totals
    let fullSubtotal = 0;
    let applicableSubtotal = 0;

    for (const item of validated.items) {
      const product = products.find(
        (p: any) => p._id.toString() === item.productId,
      );
      if (!product) continue;

      const lineTotal = product.price.amount * item.quantity;
      fullSubtotal += lineTotal;

      // Check if coupon applies to this product
      let applies = true;

      // Artisan scope: only applies to that artisan's products
      if (
        coupon.scope === "ARTISAN" &&
        coupon.artisanId &&
        product.artisan.toString() !== coupon.artisanId.toString()
      ) {
        applies = false;
      }



      // Category restriction
      if (
        coupon.applicableCategories &&
        coupon.applicableCategories.length > 0 &&
        !coupon.applicableCategories.includes(product.category)
      ) {
        applies = false;
      }

      // Product restriction
      if (
        coupon.applicableProducts &&
        coupon.applicableProducts.length > 0 &&
        !coupon.applicableProducts.some(
          (pid: any) => pid.toString() === (product as any)._id.toString(),
        )
      ) {
        applies = false;
      }

      if (applies) {
        applicableSubtotal += lineTotal;
      }
    }

    if (applicableSubtotal === 0) {
      return errorResponse(
        "This coupon does not apply to any items in your cart",
        400,
      );
    }

    // Check minimum order amount (against artisan subtotal for ARTISAN coupons)
    const minSpendBase =
      coupon.scope === "ARTISAN" ? applicableSubtotal : fullSubtotal;
    if (coupon.minOrderAmount && minSpendBase < coupon.minOrderAmount) {
      return errorResponse(
        `Minimum order amount of ৳${coupon.minOrderAmount.toLocaleString()}${coupon.scope === "ARTISAN" ? " from this artisan" : ""} required`,
        400,
      );
    }

    // Calculate discount
    let discount = 0;
    if (coupon.type === "PERCENTAGE") {
      discount = Math.round((applicableSubtotal * coupon.value) / 100);
      // Apply max discount cap
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      // FIXED
      discount = Math.min(coupon.value, applicableSubtotal);
    }

    return successResponse({
      valid: true,
      couponId: coupon._id,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount: {
        amount: discount,
        currency: "BDT",
      },
      description: coupon.description,
      message:
        discount > 0
          ? `Coupon applied! You save ৳${discount.toLocaleString()}`
          : "Coupon is valid but no discount applies to your cart",
    });
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return errorResponse("Please log in to apply a coupon", 401);
    }
    console.error("Coupon validation error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    return errorResponse(error.message || "Failed to validate coupon", 500);
  }
}
