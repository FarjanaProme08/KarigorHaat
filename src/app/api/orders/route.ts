import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { OrderModel } from "@/model/Order";
import { ProductModel } from "@/model/Product";
import { CouponModel } from "@/model/Coupon";
import { NotificationModel } from "@/model/Notification";
import {
  errorResponse,
  successResponse,
  requireAuth,
  requireBuyer,
  parseQueryInt,
} from "@/lib/api-utils";
import { CreateOrderSchema } from "@/lib/validation";
import { batchReserveStock } from "@/lib/inventory.service";
import { getShippingFee } from "@/lib/constants";
import { calculatePlatformFee, CommissionTier } from "@/lib/commission";

/**
 * Generate order code in format: SP-YYMMDD-XXXXXX
 * SP = Sampurna prefix
 * YYMMDD = Date
 * XXXXXX = 6-digit sequential number
 */
async function generateOrderCode(): Promise<string> {
  const now = new Date();
  const yy = now.getFullYear().toString().slice(-2);
  const mm = (now.getMonth() + 1).toString().padStart(2, "0");
  const dd = now.getDate().toString().padStart(2, "0");
  const datePrefix = `SP-${yy}${mm}${dd}`;

  // Find the highest order number for today
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

  const lastOrder = (await OrderModel.findOne({
    code: { $regex: `^${datePrefix}` },
    createdAt: { $gte: todayStart, $lt: todayEnd },
  })
    .sort({ code: -1 })
    .select("code")
    .lean()) as { code: string } | null;

  let nextNum = 1;
  if (lastOrder?.code) {
    const lastNumStr = lastOrder.code.split("-")[2];
    nextNum = parseInt(lastNumStr, 10) + 1;
  }

  const numStr = nextNum.toString().padStart(6, "0");
  return `${datePrefix}-${numStr}`;
}

// POST /api/orders - Create new order (Buyer only)
export async function POST(request: NextRequest) {
  try {
    const session = await requireBuyer(request);
    await dbConnect();

    const body = await request.json();
    const validated = CreateOrderSchema.parse(body);
    const regularItems = validated.items;

    // ── Fetch regular products ──
    const regularProductIds = regularItems.map((item) => item.productId);
    const regularProducts =
      regularProductIds.length > 0
        ? await ProductModel.find({
            _id: { $in: regularProductIds },
            isDeleted: false,
            status: "ACTIVE",
          }).populate("artisan", "firstName lastName commissionTier")
        : [];

    if (regularProducts.length !== regularItems.length) {
      return errorResponse(
        "Some products are not available or have been deleted",
        400,
      );
    }



    // Pre-validate stock availability
    const stockValidationErrors = [];
    for (const item of regularItems) {
      const product = regularProducts.find(
        (p) => p._id.toString() === item.productId,
      );

      if (!product) {
        stockValidationErrors.push({
          productId: item.productId,
          error: "Product not found",
        });
        continue;
      }

      // Check if stock is managed for this product
      if (product.manageStock && product.stockQuantity < item.quantity) {
        stockValidationErrors.push({
          productId: item.productId,
          productTitle: product.title,
          requested: item.quantity,
          available: product.stockQuantity,
          error: `Insufficient stock for "${product.title}". Available: ${product.stockQuantity}, Requested: ${item.quantity}`,
        });
      }
    }

    // Check for existing pending orders with same items to prevent duplicates
    // This prevents double stock reservation when users retry through checkout
    const paymentMethod = body.paymentMethod || "COD";
    if (paymentMethod === "ONLINE") {
      const existingPendingOrder = await OrderModel.findOne({
        buyerId: session.user.id,
        paymentStatus: "PENDING",
        paymentMethod: "ONLINE",
        isDeleted: false,
        // Check if order was created recently (within last hour)
        createdAt: { $gte: new Date(Date.now() - 60 * 60 * 1000) },
      }).sort({ createdAt: -1 });

      // If found, check if items match
      if (existingPendingOrder) {
        const existingItemIds = existingPendingOrder.items
          .map((item: any) => item.productId.toString())
          .sort();
        const newItemIds = validated.items.map((item) => item.productId).sort();

        // If items match, return the existing order instead of creating duplicate
        if (JSON.stringify(existingItemIds) === JSON.stringify(newItemIds)) {
          console.log(
            `⚠️ Preventing duplicate order. Returning existing order: ${existingPendingOrder.code}`,
          );

          return successResponse(
            {
              order: existingPendingOrder,
              orderCode: existingPendingOrder.code,
              isDuplicate: true,
              message:
                "You already have a pending order with these items. Use 'Retry Payment' to complete it.",
            },
            "Existing pending order found",
            200,
          );
        }
      }
    }

    // Return detailed error if stock validation fails
    if (stockValidationErrors.length > 0) {
      return errorResponse(
        "One or more products have insufficient stock",
        400,
        { stockErrors: stockValidationErrors },
      );
    }

    // Build order items with snapshots and calculate totals
    const orderItems = [];
    let itemsTotal = 0;
    let platformFeeAmount = 0;
    let artisanNetPayout = 0;
    const feeRates = new Set<number>();
    const artisanIds = new Set<string>();

    // ── Build regular product order items ──
    for (const item of regularItems) {
      const product = regularProducts.find(
        (p) => p._id.toString() === item.productId,
      );

      if (!product) {
        return errorResponse(`Product ${item.productId} not found`, 400);
      }

      const subtotal = product.price.amount * item.quantity;
      itemsTotal += subtotal;
      artisanIds.add(product.artisan._id.toString());

      const artisanTier: CommissionTier =
        product.artisan?.commissionTier === "women_subsidized"
          ? "women_subsidized"
          : "standard";
      const feeBreakdown = calculatePlatformFee(subtotal, artisanTier);
      platformFeeAmount = Math.round((platformFeeAmount + feeBreakdown.feeAmount) * 100) / 100;
      artisanNetPayout = Math.round((artisanNetPayout + feeBreakdown.netPayout) * 100) / 100;
      feeRates.add(feeBreakdown.rate);

      orderItems.push({
        productId: product._id,
        artisanId: product.artisan._id,
        productTitle: product.title,
        productCategory: product.category,
        unitPrice: product.price,
        quantity: item.quantity,
        subtotal: {
          amount: subtotal,
          currency: product.price.currency,
        },
      });
    }

    const platformFeeRate =
      feeRates.size === 1
        ? Array.from(feeRates)[0]
        : itemsTotal > 0
          ? Math.round((platformFeeAmount / itemsTotal) * 10000) / 10000
          : 0.1;



    // Reserve stock
    if (regularItems.length > 0) {
      try {
        await batchReserveStock(
          regularItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        );
      } catch (error: any) {
        return errorResponse(
          error.message || "Failed to reserve stock. Please try again.",
          400,
        );
      }
    }

    // Generate order code: SP-YYMMDD-XXXXXX
    const orderCode = await generateOrderCode();

    // Calculate totals
    const shippingDistrict = validated.shippingAddress?.district || "";
    const shippingFee =
      body.shippingFee || getShippingFee(shippingDistrict, itemsTotal);

    // ── Coupon discount logic ──
    let discountAmount = 0;
    let couponId: string | undefined;
    let couponCode: string | undefined;
    let couponCostBearer: string | undefined;

    if (validated.couponCode) {
      const code = validated.couponCode.toUpperCase().trim();
      const coupon = await CouponModel.findOne({
        code,
        isDeleted: false,
        isActive: true,
      });

      if (coupon) {
        const now = new Date();
        const isValid =
          now >= new Date(coupon.validFrom) &&
          now <= new Date(coupon.validUntil) &&
          (!coupon.usageLimit || coupon.usedCount < coupon.usageLimit) &&
          coupon.usedBy.filter(
            (e: any) => e.userId.toString() === session.user.id,
          ).length < coupon.perUserLimit;

        if (isValid) {
          // Calculate applicable subtotal
          let applicableSubtotal = 0;
          for (const oi of orderItems) {
            let applies = true;
            if (
              coupon.scope === "ARTISAN" &&
              coupon.artisanId &&
              oi.artisanId.toString() !== coupon.artisanId.toString()
            ) {
              applies = false;
            }

            if (
              coupon.applicableCategories?.length &&
              !coupon.applicableCategories.includes(oi.productCategory)
            ) {
              applies = false;
            }
            if (
              coupon.applicableProducts?.length &&
              !coupon.applicableProducts.some(
                (pid: any) => pid.toString() === oi.productId.toString(),
              )
            ) {
              applies = false;
            }
            if (applies) applicableSubtotal += oi.subtotal.amount;
          }

          const minSpendBase =
            coupon.scope === "ARTISAN" ? applicableSubtotal : itemsTotal;
          if (
            applicableSubtotal > 0 &&
            (!coupon.minOrderAmount || minSpendBase >= coupon.minOrderAmount)
          ) {
            if (coupon.type === "PERCENTAGE") {
              discountAmount = Math.round(
                (applicableSubtotal * coupon.value) / 100,
              );
              if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
                discountAmount = coupon.maxDiscount;
              }
            } else {
              discountAmount = Math.min(coupon.value, applicableSubtotal);
            }

            if (discountAmount > 0) {
              couponId = coupon._id.toString();
              couponCode = coupon.code;
              couponCostBearer = coupon.costBearer || "SELLER";

              // Increment usage
              await CouponModel.updateOne(
                { _id: coupon._id },
                {
                  $inc: { usedCount: 1 },
                  $push: {
                    usedBy: {
                      userId: session.user.id,
                      usedAt: new Date(),
                    },
                  },
                },
              );
            }
          }
        }
      }
    }

    const grandTotal = itemsTotal + shippingFee - discountAmount;

    // Use payment method from earlier declaration
    const paymentMethodNote =
      paymentMethod === "ONLINE"
        ? "Order placed - Awaiting online payment"
        : "Order placed - Cash on Delivery";

    // Create order
    const order = await OrderModel.create({
      code: orderCode,
      buyerId: session.user.id,
      buyerName:
        validated.shippingAddress.label || session.user.name || "Customer",
      buyerPhone: body.buyerPhone || "",
      items: orderItems,
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          changedAt: new Date(),
          note: paymentMethodNote,
        },
      ],
      paymentMethod: paymentMethod,
      paymentStatus: "PENDING",
      totals: {
        itemsTotal: {
          amount: itemsTotal,
          currency: "BDT",
        },
        shippingFee: {
          amount: shippingFee,
          currency: "BDT",
        },
        ...(platformFeeAmount > 0 && {
          platformFee: {
            amount: platformFeeAmount,
            currency: "BDT",
          },
        }),
        ...(discountAmount > 0 && {
          discount: {
            amount: discountAmount,
            currency: "BDT",
          },
        }),
        grandTotal: {
          amount: grandTotal,
          currency: "BDT",
        },
      },
      platformFeeRate,
      platformFeeAmount,
      artisanNetPayout,
      shippingAddress: validated.shippingAddress,
      ...(couponId && { couponId }),
      ...(couponCode && { couponCode }),
      ...(couponCostBearer && { couponCostBearer }),
      isDeleted: false,
    });

    // Create notification for buyer
    await NotificationModel.create({
      userId: session.user.id,
      type: "ORDER_PLACED",
      title: "Order Placed Successfully",
      message: `Your order ${orderCode} has been placed. Total: ৳${grandTotal.toLocaleString()}`,
      orderId: order._id,
      isRead: false,
    });

    // Create notifications for artisans
    for (const artisanId of artisanIds) {
      await NotificationModel.create({
        userId: artisanId,
        type: "ORDER_PLACED",
        title: "New Order Received",
        message: `You have received a new order ${orderCode}`,
        orderId: order._id,
        isRead: false,
      });
    }

    return successResponse(
      {
        order,
        orderCode,
      },
      "Order placed successfully!",
      201,
    );
  } catch (error: any) {
    console.error("Order creation error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    return errorResponse(error.message || "Failed to create order", 500);
  }
}

// GET /api/orders - List user's orders
export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    await dbConnect();

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const status = searchParams.get("status");
    const paymentStatus = searchParams.get("paymentStatus");
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);
    const search = searchParams.get("search");
    const buyerId = searchParams.get("buyerId");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    // Build filter query based on user role
    const filter: any = { isDeleted: false };

    if (session.user.role === "BUYER") {
      filter.buyerId = session.user.id;
    } else if (session.user.role === "ARTISAN") {
      // Artisan can see orders containing their products
      filter["items.artisanId"] = session.user.id;
    } else if (session.user.role === "ADMIN") {
      // Admin can filter by specific buyer
      if (buyerId) {
        filter.buyerId = buyerId;
      }
    } else {
      return errorResponse("Unauthorized", 403);
    }

    // Apply filters
    if (status) {
      filter.status = status;
    }
    if (paymentStatus) {
      filter.paymentStatus = paymentStatus;
    }
    if (search) {
      filter.$or = [
        { code: { $regex: search, $options: "i" } },
        { "items.productTitle": { $regex: search, $options: "i" } },
        { buyerName: { $regex: search, $options: "i" } }, // Also search by buyer name
      ];
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    // Pagination
    const skip = (page - 1) * limit;
    const total = await OrderModel.countDocuments(filter);

    const orders = await OrderModel.find(filter)
      .populate("buyerId", "firstName lastName email mobile")
      .populate("items.artisanId", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return successResponse({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Order list error:", error);
    return errorResponse(error.message || "Failed to fetch orders", 500);
  }
}
