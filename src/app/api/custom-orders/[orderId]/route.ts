import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel, ChatThreadModel } from "@/model";
import { Types } from "mongoose";

interface PopulatedUser {
  _id: Types.ObjectId;
  firstName?: string;
  lastName?: string;
}

interface CustomOrderPopulated {
  _id: Types.ObjectId;
  buyerId: PopulatedUser;
  activeArtisanId?: PopulatedUser;
  targetArtisanIds?: PopulatedUser[];
  isBroadcast: boolean;
  status: string;
  proposals: unknown[];
  milestones: unknown[];
}

// GET /api/custom-orders/[orderId] - Get custom order details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { orderId } = await params;

    if (!Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const customOrder = (await CustomOrderModel.findById(orderId)
      .populate("buyerId", "firstName lastName email profile.avatar")
      .populate(
        "targetArtisanIds",
        "firstName lastName artisanMetadata.displayName"
      )
      .populate(
        "activeArtisanId",
        "firstName lastName artisanMetadata.displayName profile.avatar artisanMetadata.averageRating artisanMetadata.location artisanMetadata.specialties"
      )
      .populate(
        "proposals.artisanId",
        "firstName lastName artisanMetadata.displayName profile.avatar"
      )
      .populate(
        "referenceGigId",
        "title images priceRange deliveryDays artisan averageRating reviewCount completedOrders"
      )
      .lean()) as CustomOrderPopulated | null;

    if (!customOrder) {
      return NextResponse.json(
        { error: "Custom order not found" },
        { status: 404 }
      );
    }

    // Check if user has access to this order
    const userId = session.user.id;
    const userRole = session.user.role;
    const hasAccess =
      customOrder.buyerId._id.toString() === userId ||
      customOrder.activeArtisanId?._id?.toString() === userId ||
      customOrder.targetArtisanIds?.some((a) => a._id.toString() === userId) ||
      (userRole === "ARTISAN" && customOrder.isBroadcast) ||
      userRole === "ADMIN";

    if (!hasAccess) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({ customOrder });
  } catch (error) {
    console.error("Error fetching custom order:", error);
    return NextResponse.json(
      { error: "Failed to fetch custom order" },
      { status: 500 }
    );
  }
}

// PATCH /api/custom-orders/[orderId] - Update custom order status or production stage
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { orderId } = await params;
    const body = await req.json();
    const { status, milestones, productionStage, note } = body;

    if (!Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    const customOrder = await CustomOrderModel.findById(orderId);
    if (!customOrder) {
      return NextResponse.json(
        { error: "Custom order not found" },
        { status: 404 }
      );
    }

    const userId = session.user.id;
    const userRole = session.user.role;
    const isBuyer = customOrder.buyerId.toString() === userId;
    const isArtisan = customOrder.activeArtisanId?.toString() === userId;

    // Handle status update
    if (status === "CANCELLED") {
      if (!isBuyer && userRole !== "ADMIN") {
        return NextResponse.json(
          { error: "Only buyer can cancel" },
          { status: 403 }
        );
      }
      customOrder.status = status;
    } else if (status) {
      customOrder.status = status;
    }

    // Handle production stage update
    if (productionStage) {
      const currentStage = customOrder.productionStage;

      // Validate stage transitions based on role
      if (productionStage === "DESIGN_APPROVED") {
        if (!isBuyer) {
          return NextResponse.json(
            { error: "Only buyer can approve design" },
            { status: 403 }
          );
        }
        // Allow approval from DESIGN_REVIEW or undefined (for legacy orders)
        if (currentStage && currentStage !== "DESIGN_REVIEW") {
          return NextResponse.json(
            { error: "Can only approve from DESIGN_REVIEW stage" },
            { status: 400 }
          );
        }
      } else if (productionStage === "IN_PRODUCTION") {
        if (!isArtisan) {
          return NextResponse.json(
            { error: "Only artisan can start production" },
            { status: 403 }
          );
        }
        if (currentStage !== "DESIGN_APPROVED") {
          return NextResponse.json(
            { error: "Can only start production after design approved" },
            { status: 400 }
          );
        }
      } else if (productionStage === "COMPLETED") {
        if (!isArtisan) {
          return NextResponse.json(
            { error: "Only artisan can mark as completed" },
            { status: 403 }
          );
        }
        if (currentStage !== "IN_PRODUCTION") {
          return NextResponse.json(
            { error: "Can only complete from IN_PRODUCTION stage" },
            { status: 400 }
          );
        }

        // Create regular Order when custom order is completed
        const { OrderModel, NotificationModel, UserModel } = await import("@/model");

        // Get buyer details
        const buyer = await UserModel.findById(customOrder.buyerId).lean();
        if (!buyer) {
          return NextResponse.json(
            { error: "Buyer not found" },
            { status: 404 }
          );
        }

        const acceptedProposal = customOrder.proposals.find(
          (p: any) => p.status === "ACCEPTED"
        );
        const orderPrice = acceptedProposal?.price || customOrder.budgetMax || { amount: 0, currency: "BDT" };

        // Generate order code
        const orderCode = `CO-${Date.now().toString(36).toUpperCase()}`;

        // Get buyer's default address (primaryAddress or first from addresses array)
        const buyerProfile = (buyer as any).profile || {};
        const defaultAddress = buyerProfile.primaryAddress ||
          (buyerProfile.addresses?.find((a: any) => a.isDefault)) ||
          buyerProfile.addresses?.[0] || {
          line1: "Address pending",
          district: "Dhaka",
          country: "Bangladesh",
        };

        const newOrder = await OrderModel.create({
          code: orderCode,
          buyerId: customOrder.buyerId,
          buyerName: `${(buyer as any).firstName || ''} ${(buyer as any).lastName || ''}`.trim() || "Customer",
          buyerPhone: (buyer as any).mobile || "N/A",
          items: [{
            productId: customOrder.referenceProductId || new Types.ObjectId(),
            artisanId: customOrder.activeArtisanId,
            productTitle: `Custom Order: ${customOrder.title}`,
            productCategory: customOrder.referenceCategory || "Custom Order",
            unitPrice: orderPrice,
            quantity: 1,
            subtotal: orderPrice,
          }],
          status: "PROCESSING",
          statusHistory: [{
            status: "PROCESSING",
            changedAt: new Date(),
            note: "Custom order production completed",
          }],
          paymentMethod: "ONLINE",
          paymentStatus: "PENDING",
          totals: {
            itemsTotal: orderPrice,
            shippingFee: { amount: 200, currency: "BDT" }, // 200 BDT shipping for custom orders (in taka)
            grandTotal: {
              amount: orderPrice.amount + 200,
              currency: orderPrice.currency || "BDT"
            },
          },
          shippingAddress: defaultAddress,
          customOrderId: customOrder._id,
          isDeleted: false,
        });

        customOrder.orderId = newOrder._id;
        customOrder.status = "COMPLETED";

        // Notify buyer
        await NotificationModel.create({
          userId: customOrder.buyerId,
          type: "ORDER_PLACED",
          title: "Custom Order Complete!",
          message: `Your custom order "${customOrder.title}" is ready. Proceed to payment.`,
          orderId: newOrder._id,
          isRead: false,
        });
      }

      // Update production stage and history
      customOrder.productionStage = productionStage;
      if (!customOrder.productionStageHistory) {
        customOrder.productionStageHistory = [];
      }
      customOrder.productionStageHistory.push({
        stage: productionStage,
        updatedBy: new Types.ObjectId(userId),
        updatedAt: new Date(),
        note: note || undefined,
      });

      // Create notification for stage change
      const { NotificationModel } = await import("@/model");

      if (productionStage === "DESIGN_APPROVED" && customOrder.activeArtisanId) {
        await NotificationModel.create({
          userId: customOrder.activeArtisanId,
          type: "ORDER_PLACED",
          title: "Design Approved!",
          message: `Buyer approved the design for "${customOrder.title}". Start production!`,
          isRead: false,
        });
      } else if (productionStage === "IN_PRODUCTION") {
        await NotificationModel.create({
          userId: customOrder.buyerId,
          type: "ORDER_PLACED",
          title: "Production Started",
          message: `Artisan has started working on your custom order "${customOrder.title}".`,
          isRead: false,
        });
      }
    }

    // Handle milestones update
    if (milestones && isArtisan) {
      customOrder.milestones = milestones;
    }

    await customOrder.save();

    return NextResponse.json({
      customOrder,
      message: "Custom order updated successfully",
    });
  } catch (error) {
    console.error("Error updating custom order:", error);
    return NextResponse.json(
      { error: "Failed to update custom order" },
      { status: 500 }
    );
  }
}

