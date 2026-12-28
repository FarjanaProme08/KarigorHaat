import { CouponModel } from "@/model/Coupon";
import { Types } from "mongoose";

export interface PublicCouponDTO {
  _id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  validFrom: string;
  validUntil: string;
  usageLimit?: number;
  usedCount: number;
  remainingUses: number | null;
  perUserLimit: number;
  scope: "PLATFORM" | "ARTISAN";
  artisanId?: string;
  applicableCategories: string[];
  applicableProducts: string[];
  description?: string;
}

function serializeCoupon(c: any): PublicCouponDTO {
  const usageLimit = typeof c.usageLimit === "number" ? c.usageLimit : undefined;
  const usedCount = typeof c.usedCount === "number" ? c.usedCount : 0;
  const remainingUses =
    usageLimit !== undefined ? Math.max(0, usageLimit - usedCount) : null;

  return {
    _id: c._id.toString(),
    code: c.code,
    type: c.type,
    value: c.value,
    ...(c.minOrderAmount !== undefined && { minOrderAmount: c.minOrderAmount }),
    ...(c.maxDiscount !== undefined && { maxDiscount: c.maxDiscount }),
    validFrom: new Date(c.validFrom).toISOString(),
    validUntil: new Date(c.validUntil).toISOString(),
    ...(usageLimit !== undefined && { usageLimit }),
    usedCount,
    remainingUses,
    perUserLimit: c.perUserLimit ?? 1,
    scope: c.scope,
    ...(c.artisanId && { artisanId: c.artisanId.toString() }),
    applicableCategories: Array.isArray(c.applicableCategories)
      ? c.applicableCategories
      : [],
    applicableProducts: Array.isArray(c.applicableProducts)
      ? c.applicableProducts.map((p: any) => p.toString())
      : [],
    ...(c.description && { description: c.description }),
  };
}

export function couponMatchesProduct(
  coupon: PublicCouponDTO,
  product: { _id: any; artisan: any; category?: string },
): boolean {
  const productIdStr = product._id?.toString?.() || String(product._id);
  const artisanIdStr =
    product.artisan?._id?.toString?.() || product.artisan?.toString?.() || "";

  if (
    coupon.scope === "ARTISAN" &&
    coupon.artisanId &&
    coupon.artisanId !== artisanIdStr
  ) {
    return false;
  }

  if (
    coupon.applicableCategories.length > 0 &&
    (!product.category || !coupon.applicableCategories.includes(product.category))
  ) {
    return false;
  }

  if (
    coupon.applicableProducts.length > 0 &&
    !coupon.applicableProducts.includes(productIdStr)
  ) {
    return false;
  }

  return true;
}

/**
 * Fetches all currently active, non-expired, non-exhausted coupons
 * optionally scoped to a set of artisan IDs (plus PLATFORM coupons).
 */
export async function getActivePublicCoupons(
  artisanIds?: string[],
): Promise<PublicCouponDTO[]> {
  const now = new Date();
  const filter: any = {
    isDeleted: false,
    isActive: true,
    validFrom: { $lte: now },
    validUntil: { $gte: now },
    $or: [
      { usageLimit: null },
      { usageLimit: { $exists: false } },
      { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
    ],
  };

  if (artisanIds && artisanIds.length > 0) {
    const validIds = artisanIds
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    filter.$and = [
      {
        $or: [
          { scope: "PLATFORM" },
          ...(validIds.length > 0
            ? [{ scope: "ARTISAN", artisanId: { $in: validIds } }]
            : []),
        ],
      },
    ];
  }

  const rawCoupons = await CouponModel.find(filter)
    .select(
      "code type value minOrderAmount maxDiscount validFrom validUntil usageLimit usedCount perUserLimit scope artisanId applicableCategories applicableProducts description",
    )
    .sort({ createdAt: -1 })
    .lean();

  return rawCoupons.map(serializeCoupon);
}

/**
 * Attaches matching `activeCoupons` array onto each product object in place/clone.
 */
export async function attachActiveCouponsToProducts<T extends { _id: any; artisan: any; category?: string }>(
  products: T[],
): Promise<Array<T & { activeCoupons: PublicCouponDTO[] }>> {
  if (!products.length) return [];

  const artisanIds = Array.from(
    new Set(
      products
        .map((p) => p.artisan?._id?.toString?.() || p.artisan?.toString?.())
        .filter(Boolean) as string[],
    ),
  );

  const coupons = await getActivePublicCoupons(artisanIds);

  return products.map((product) => ({
    ...product,
    activeCoupons: coupons.filter((coupon) => couponMatchesProduct(coupon, product)),
  }));
}
