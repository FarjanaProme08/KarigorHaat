import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ChatThreadModel, ChatMessageModel } from "@/model/Chat";
import { CustomOrderModel } from "@/model/CustomOrder";
import {
  errorResponse,
  successResponse,
  validateObjectId,
  parseQueryInt,
} from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/chat/[threadId]
 * Get messages for a specific thread + active custom orders between participants
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return errorResponse("Unauthorized", 401);
    }

    const { threadId } = await params;

    if (!validateObjectId(threadId)) {
      return errorResponse("Invalid thread ID", 400);
    }

    await dbConnect();

    // Get thread, allowing admins to view any thread
    const userRole = session.user.role;
    const isAdmin = userRole === "ADMIN" || userRole === "SUPPORT_AGENT";

    const threadQuery: any = { _id: threadId };
    if (!isAdmin) {
      threadQuery.participantIds = session.user.id;
    }

    // Verify user is participant (or admin)
    const thread = await ChatThreadModel.findOne(threadQuery)
      .populate(
        "participantIds",
        "firstName lastName profile.avatar artisanMetadata.displayName",
      )
      .populate("customOrderId", "title status")
      .populate({ path: "productId", select: "title images price", strictPopulate: false })
      .lean<any>();

    if (!thread) {
      return errorResponse("Thread not found", 404);
    }

    // Get messages with cursor-based pagination
    const { searchParams } = new URL(request.url);
    const limit = parseQueryInt(searchParams.get("limit"), 30, 1, 100);
    const before = searchParams.get("before"); // ISO string timestamp

    const query: any = { threadId };
    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    const messages = await ChatMessageModel.find(query)
      .populate(
        "senderId",
        "firstName lastName profile.avatar artisanMetadata.displayName",
      )
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean<any[]>();

    const total = await ChatMessageModel.countDocuments({ threadId });
    const hasMore = messages.length === limit; // Simple check, or count remaining

    // Get other participants
    const otherParticipants = (thread.participantIds || []).filter(
      (p: any) => p?._id?.toString() !== session.user.id,
    );

    // Fetch active custom orders between the participants of this thread
    const participantIds = (thread.participantIds || []).map((p: any) =>
      p?._id?.toString(),
    );
    let customOrders: any[] = [];
    if (participantIds.length >= 2) {
      customOrders = await CustomOrderModel.find({
        $or: [
          {
            buyerId: { $in: participantIds },
            activeArtisanId: { $in: participantIds },
          },
          { negotiationThreadIds: threadId },
        ],
        status: { $nin: ["COMPLETED", "CANCELLED"] },
      })
        .select("title status")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean<any[]>();
    }

    return successResponse({
      thread: {
        _id: thread._id?.toString(),
        type: thread.type,
        participants: otherParticipants.map((p: any) => ({
          _id: p?._id?.toString(),
          name:
            p?.artisanMetadata?.displayName ||
            `${p?.firstName || ""} ${p?.lastName || ""}`.trim(),
          avatar: p?.profile?.avatar,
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
      },
      customOrders: customOrders.map((o: any) => ({
        _id: o._id?.toString(),
        title: o.title,
        status: o.status,
      })),
      messages: messages.reverse().map((m: any) => ({
        _id: m._id?.toString(),
        content: m.content,
        attachments: m.attachments,
        isSystem: m.isSystem,
        senderId: {
          _id: m.senderId?._id?.toString(),
          firstName: m.senderId?.firstName,
          lastName: m.senderId?.lastName,
          profile: m.senderId?.profile,
          artisanMetadata: m.senderId?.artisanMetadata,
        },
        createdAt: m.createdAt,
      })),
      pagination: {
        limit,
        hasMore,
        nextCursor:
          messages.length > 0 ? messages[messages.length - 1].createdAt : null,
      },
    });
  } catch (error: any) {
    console.error("Chat messages fetch error:", error);
    return errorResponse(error.message || "Failed to fetch messages", 500);
  }
}

/**
 * POST /api/chat/[threadId]
 * Send a message to a thread
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return errorResponse("Unauthorized", 401);
    }

    const { threadId } = await params;

    if (!validateObjectId(threadId)) {
      return errorResponse("Invalid thread ID", 400);
    }

    await dbConnect();

    // Get thread, allowing admins to post to any thread
    const userRole = session.user.role;
    const isAdmin = userRole === "ADMIN" || userRole === "SUPPORT_AGENT";

    const threadQuery: any = { _id: threadId };
    if (!isAdmin) {
      threadQuery.participantIds = session.user.id;
    }

    // Verify user is participant (or admin)
    const thread = await ChatThreadModel.findOne(threadQuery);

    if (!thread) {
      return errorResponse("Thread not found", 404);
    }

    if (thread.isClosed) {
      return errorResponse("This conversation is closed", 400);
    }

    const body = await request.json();
    const { content, attachments } = body;

    if (!content?.trim()) {
      return errorResponse("Message content is required", 400);
    }

    if (content.length > 5000) {
      return errorResponse("Message too long (max 5000 characters)", 400);
    }

    // Validate attachments
    if (attachments && attachments.length > 5) {
      return errorResponse("Too many attachments (max 5)", 400);
    }
    if (attachments) {
      for (const att of attachments) {
        if (att.url) {
          try {
            const parsed = new URL(att.url);
            if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
              return errorResponse("Invalid attachment URL", 400);
            }
          } catch {
            return errorResponse("Invalid attachment URL", 400);
          }
        }
      }
    }

    // Create message — map fileType → mimeType to match socket handler behavior
    const mappedAttachments = (attachments || []).map((a: any) => ({
      url: a.url,
      filename: a.filename,
      mimeType: a.fileType || a.mimeType,
    }));

    const message = await ChatMessageModel.create({
      threadId,
      senderId: session.user.id,
      content: content.trim(),
      attachments: mappedAttachments,
      isSystem: false,
    });

    // Update thread's last message time
    thread.lastMessageAt = new Date();
    await thread.save();

    // Populate sender
    await message.populate(
      "senderId",
      "firstName lastName profile.avatar artisanMetadata.displayName",
    );

    const sender = message.senderId as any;

    return successResponse(
      {
        message: {
          _id: message._id.toString(),
          content: message.content,
          attachments: message.attachments,
          isSystem: message.isSystem,
          senderId: {
            _id: sender?._id?.toString(),
            firstName: sender?.firstName,
            lastName: sender?.lastName,
            profile: sender?.profile,
            artisanMetadata: sender?.artisanMetadata,
          },
          createdAt: message.createdAt,
        },
      },
      "Message sent",
    );
  } catch (error: any) {
    console.error("Chat message send error:", error);
    return errorResponse(error.message || "Failed to send message", 500);
  }
}
