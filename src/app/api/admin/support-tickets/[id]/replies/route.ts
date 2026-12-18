import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { SupportTicketModel, ChatThreadModel, ChatMessageModel } from "@/model";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const { id: ticketId } = await params;
    if (!ticketId) {
      return errorResponse("Ticket ID is required", 400);
    }

    await dbConnect();

    const ticket = (await SupportTicketModel.findById(ticketId)) as any;
    if (!ticket) {
      return errorResponse("Ticket not found", 404);
    }

    if (!ticket.conversationThreadId) {
      return successResponse({ replies: [] });
    }

    const replies = await ChatMessageModel.find({
      threadId: ticket.conversationThreadId,
    })
      .populate("senderId", "firstName lastName profile.avatar")
      .sort({ createdAt: 1 })
      .lean();

    return successResponse({ replies });
  } catch (error: any) {
    console.error("Fetch ticket replies error:", error);
    return errorResponse(error.message || "Failed to fetch replies", 500);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const { id: ticketId } = await params;
    if (!ticketId) {
      return errorResponse("Ticket ID is required", 400);
    }

    const body = await request.json();
    const { content } = body;

    if (!content || !content.trim()) {
      return errorResponse("Reply content is required", 400);
    }

    await dbConnect();

    const ticket = (await SupportTicketModel.findById(ticketId)) as any;
    if (!ticket) {
      return errorResponse("Ticket not found", 404);
    }

    let threadId = ticket.conversationThreadId;

    // In case old tickets don't have a thread
    if (!threadId) {
      const chatThread = await ChatThreadModel.create({
        type: "SUPPORT_TICKET",
        participantIds: [ticket.openedById, session.user.id],
        supportTicketId: ticket._id,
        isClosed: false,
      });
      threadId = chatThread._id;
      ticket.conversationThreadId = threadId;
      await ticket.save();
    } else {
      // Update lastMessageAt
      await ChatThreadModel.findByIdAndUpdate(threadId, {
        lastMessageAt: new Date(),
      });
    }

    const reply = await ChatMessageModel.create({
      threadId,
      senderId: session.user.id,
      content,
      isSystem: false,
    });

    const populatedReply = await ChatMessageModel.findById(reply._id)
      .populate("senderId", "firstName lastName profile.avatar")
      .lean();

    return successResponse({
      reply: populatedReply,
      message: "Reply sent successfully",
    });
  } catch (error: any) {
    console.error("Add ticket reply error:", error);
    return errorResponse(error.message || "Failed to add reply", 500);
  }
}
