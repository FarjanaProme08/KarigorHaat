import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { errorResponse, successResponse } from "@/lib/api-utils";
import {
  couponMatchesProduct,
  getActivePublicCoupons,
} from "@/lib/coupon-helpers";

export const dynamic = "force-dynamic";

/**
 * GET /api/coupons/public
 * Public read endpoint returning active, non-expired, non-exhausted coupons
 * for buyer product cards, product detail pages, cart, and checkout.
 */
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const artisanId = searchParams.get("artisanId");
    const artisanIdsParam = searchParams.get("artisanIds");
    const productId = searchParams.get("productId");
    const category = searchParams.get("category") || undefined;

    const artisanIds = [
      ...(artisanId ? [artisanId] : []),
      ...(artisanIdsParam
        ? artisanIdsParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : []),
    ];

    let coupons = await getActivePublicCoupons(
      artisanIds.length > 0 ? artisanIds : undefined,
    );

    if (productId && artisanId) {
      coupons = coupons.filter((c) =>
        couponMatchesProduct(c, {
          _id: productId,
          artisan: artisanId,
          category,
        }),
      );
    } else if (productId) {
      coupons = coupons.filter(
        (c) =>
          c.applicableProducts.length === 0 ||
          c.applicableProducts.includes(productId),
      );
    }

    return successResponse({ coupons });
  } catch (error: any) {
    console.error("Fetch public coupons error:", error);
    return errorResponse(error.message || "Failed to fetch coupons", 500);
  }
}
