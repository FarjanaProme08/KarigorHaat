import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import {
  CustomOrderModel,
  UserModel,
  ChatThreadModel,
  ChatMessageModel,
} from "@/model";
import { Types } from "mongoose";

// GET /api/custom-orders - List custom orders for current user
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const userId = new Types.ObjectId(session.user.id);
    const userRole = session.user.role;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // Build query based on user role
    let query: Record<string, unknown> = {};

    if (userRole === "BUYER") {
      query.buyerId = userId;
    } else if (userRole === "ARTISAN") {
      if (searchParams.get("artisanContext") === "my-negotiations") {
        query.$or = [
          { activeArtisanId: userId },
          { "proposals.artisanId": userId },
          { targetArtisanIds: userId, status: "WAITING_FOR_QUOTES" }
        ];
      } else {
        // Artisan sees orders where they are targeted or order is broadcast
        query.$or = [
          { targetArtisanIds: userId },
          { isBroadcast: true },
          { activeArtisanId: userId },
        ];
      }
    }

    if (status) {
      // Support comma-separated statuses (e.g., "ACTIVE,IN_PROGRESS")
      const statuses = status.split(",").map((s) => s.trim());
      query.status = statuses.length > 1 ? { $in: statuses } : statuses[0];
    }

    const [customOrders, total] = await Promise.all([
      CustomOrderModel.find(query)
        .populate("buyerId", "firstName lastName profile.avatar")
        .populate(
          "activeArtisanId",
          "firstName lastName artisanMetadata.displayName",
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CustomOrderModel.countDocuments(query),
    ]);

    return NextResponse.json({
      customOrders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching custom orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch custom orders" },
      { status: 500 },
    );
  }
}

// POST /api/custom-orders - Create a new custom order (Buyer only)
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "BUYER") {
      return NextResponse.json(
        { error: "Only buyers can create custom orders" },
        { status: 403 },
      );
    }

    await dbConnect();
    const body = await req.json();
    const {
      title,
      description,
      referenceCategory,
      referenceProductId,
      customization,
      budgetMin,
      budgetMax,
      desiredDeliveryAt,
      targetArtisanIds,
      isBroadcast = false,
      referenceGigId,
      sourceType = "DIRECT",
      gigRequirementAnswers,
    } = body;

    // Validate required fields
    if (!title || !description) {
      return NextResponse.json(
        { error: "Title and description are required" },
        { status: 400 },
      );
    }

    const customOrder = await CustomOrderModel.create({
      buyerId: new Types.ObjectId(session.user.id),
      title,
      description,
      referenceCategory,
      referenceProductId: referenceProductId
        ? new Types.ObjectId(referenceProductId)
        : undefined,
      referenceGigId: referenceGigId
        ? new Types.ObjectId(referenceGigId)
        : undefined,
      sourceType,
      gigRequirementAnswers: gigRequirementAnswers || undefined,
      customization: customization || { textDescription: description },
      budgetMin,
      budgetMax,
      desiredDeliveryAt: desiredDeliveryAt
        ? new Date(desiredDeliveryAt)
        : undefined,
      targetArtisanIds: targetArtisanIds?.map(
        (id: string) => new Types.ObjectId(id),
      ),
      isBroadcast,
      status: "WAITING_FOR_QUOTES",
    });

    // Auto-create chat thread with artisan (if not broadcast)
    let chatThread = null;
    if (!isBroadcast && targetArtisanIds && targetArtisanIds.length === 1) {
      const artisanId = new Types.ObjectId(targetArtisanIds[0]);

      // Create chat thread
      chatThread = await ChatThreadModel.create({
        type: "CUSTOM_ORDER_NEGOTIATION",
        participantIds: [new Types.ObjectId(session.user.id), artisanId],
        customOrderId: customOrder._id,
        lastMessageAt: new Date(),
      });

      // Create initial system message with requirement answers if gig-sourced
      let systemContent = `Custom order request created: "${title}"\n\n${description}`;
      if (sourceType === "GIG" && gigRequirementAnswers?.length > 0) {
        systemContent += "\n\n📋 Requirement Answers:";
        for (const ans of gigRequirementAnswers) {
          if (ans.type === "FILE") {
            systemContent += `\n• ${ans.question}: [${ans.files?.length || 0} file(s) attached]`;
          } else {
            systemContent += `\n• ${ans.question}: ${ans.answer || "(not provided)"}`;
          }
        }
      }

      await ChatMessageModel.create({
        threadId: chatThread._id,
        senderId: new Types.ObjectId(session.user.id),
        content: systemContent,
        isSystem: true,
      });

      // Store thread ID in custom order
      customOrder.negotiationThreadIds = [chatThread._id];
      await customOrder.save();
    }

    return NextResponse.json(
      {
        customOrder,
        threadId: chatThread?._id?.toString(),
        message: "Custom order created successfully",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating custom order:", error);
    return NextResponse.json(
      { error: "Failed to create custom order" },
      { status: 500 },
    );
  }
}
