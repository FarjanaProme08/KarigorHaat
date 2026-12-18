import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ChatThreadModel, ChatMessageModel } from "@/model/Chat";
import "@/model/CustomOrder"; // Register schema for populate("customOrderId")
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/chat
 * Get all chat threads for the authenticated user
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return errorResponse("Unauthorized", 401);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 50);
    const skip = (page - 1) * limit;
    const typeFilter = searchParams.get("type"); // e.g. "GENERAL"

    // Build query
    const query: any = {
      participantIds: session.user.id,
      isClosed: false,
    };
    if (typeFilter) {
      query.type = typeFilter;
    }

    // Get threads where user is a participant
    const threads = await ChatThreadModel.find(query)
      .populate(
        "participantIds",
        "firstName lastName profile.avatar artisanMetadata.displayName lastSeen",
      )
      .populate("customOrderId", "title status")
      .populate({ path: "productId", select: "title images price", strictPopulate: false })
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<any[]>();

    const total = await ChatThreadModel.countDocuments(query);

    // Get last message for each thread
    const threadsWithLastMessage = await Promise.all(
      threads.map(async (thread) => {
        const lastMessage = await ChatMessageModel.findOne({
          threadId: thread._id,
        })
          .sort({ createdAt: -1 })
          .populate("senderId", "firstName lastName")
          .lean<any>();

        // Get the other participant(s)
        const otherParticipants = (thread.participantIds || []).filter(
          (p: any) => p?._id?.toString() !== session.user.id,
        );

        return {
          _id: thread._id?.toString(),
          type: thread.type,
          participants: otherParticipants.map((p: any) => ({
            _id: p?._id?.toString(),
            name:
              p?.artisanMetadata?.displayName ||
              `${p?.firstName || ""} ${p?.lastName || ""}`.trim(),
            avatar: p?.profile?.avatar,
            lastSeen: p?.lastSeen || null,
          })),
          customOrder: thread.customOrderId
            ? {
                _id: thread.customOrderId._id?.toString(),
                title: thread.customOrderId.title,
                status: thread.customOrderId.status,
              }
            : null,
          product: thread.productId
            ? {
                _id: thread.productId._id?.toString(),
                title: thread.productId.title,
                image: thread.productId.images?.[0]?.url,
                price: thread.productId.price,
              }
            : null,
          lastMessage: lastMessage
            ? {
                content: (lastMessage.content || "").substring(0, 100),
                senderName: lastMessage.senderId?.firstName || "Unknown",
                createdAt: lastMessage.createdAt,
                isOwn:
                  lastMessage.senderId?._id?.toString() === session.user.id,
              }
            : null,
          lastMessageAt: thread.lastMessageAt,
          updatedAt: thread.updatedAt,
        };
      }),
    );

    return successResponse({
      threads: threadsWithLastMessage,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Chat threads fetch error:", error);
    return errorResponse(error.message || "Failed to fetch chats", 500);
  }
}

/**
 * POST /api/chat
 * Create a new chat thread or get existing one
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return errorResponse("Unauthorized", 401);
    }

    await dbConnect();

    const body = await request.json();
    const { type, participantId, customOrderId, orderId, productId } = body;

    if (!type || !participantId) {
      return errorResponse("Type and participantId are required", 400);
    }

    // Check if thread already exists between these participants
    let thread;
    if (type === "GENERAL") {
      // For GENERAL chats, find any existing GENERAL thread between these two users
      thread = await ChatThreadModel.findOne({
        type: "GENERAL",
        participantIds: { $all: [session.user.id, participantId] },
        isClosed: false,
      });
    } else if (type === "CUSTOM_ORDER_NEGOTIATION" && productId) {
        // Find existing negotiation for this specific product
        thread = await ChatThreadModel.findOne({
            type: "CUSTOM_ORDER_NEGOTIATION",
            participantIds: { $all: [session.user.id, participantId] },
            productId,
            isClosed: false,
        });
    } else {
      // For other types, match on type + optional order/ticket references
      thread = await ChatThreadModel.findOne({
        type,
        participantIds: { $all: [session.user.id, participantId] },
        ...(customOrderId && { customOrderId }),
        ...(orderId && { orderId }),
        ...(productId && { productId }),
        isClosed: false,
      });
    }

    if (!thread) {
      // Create new thread
      thread = await ChatThreadModel.create({
        type,
        participantIds: [session.user.id, participantId],
        ...(type !== "GENERAL" && customOrderId && { customOrderId }),
        ...(type !== "GENERAL" && orderId && { orderId }),
        ...(productId && { productId }), // productId can be relevant for any inquiry
        isClosed: false,
      });
    }

    // Populate for response
    await thread.populate(
      "participantIds",
      "firstName lastName profile.avatar artisanMetadata.displayName",
    );

    const participants = thread.participantIds as any[];
    const otherParticipants = participants.filter(
      (p: any) => p?._id?.toString() !== session.user.id,
    );

    return successResponse({
      thread: {
        _id: thread._id.toString(),
        type: thread.type,
        participants: otherParticipants.map((p: any) => ({
          _id: p?._id?.toString(),
          name:
            p?.artisanMetadata?.displayName ||
            `${p?.firstName || ""} ${p?.lastName || ""}`.trim(),
          avatar: p?.profile?.avatar,
        })),
      },
    });
  } catch (error: any) {
    console.error("Chat thread create error:", error);
    return errorResponse(error.message || "Failed to create chat", 500);
  }
}
