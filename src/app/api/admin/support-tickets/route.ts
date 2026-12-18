import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { SupportTicketModel } from "@/model/SupportTicket";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery, Types } from "mongoose";

/**
 * GET /api/admin/support-tickets
 * Fetch support tickets with filtering and pagination
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const search = searchParams.get("search");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const query: FilterQuery<any> = {};

    if (status && status !== "all") {
      query.status = status;
    }

    if (priority && priority !== "all") {
      query.priority = priority;
    }

    if (search) {
      query.$or = [
        { code: { $regex: search, $options: "i" } },
        { subject: { $regex: search, $options: "i" } },
      ];
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.createdAt.$lte = end;
      }
    }

    const skip = (page - 1) * limit;

    const tickets = await SupportTicketModel.find(query)
      .populate("openedById", "firstName lastName email profile.avatar")
      .populate("assignedToId", "firstName lastName")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await SupportTicketModel.countDocuments(query);

    // Ensure conversationThreadId is a plain string (not a raw ObjectId)
    const cleanTickets = tickets.map((t: any) => ({
      ...t,
      conversationThreadId: t.conversationThreadId?.toString() || null,
    }));

    return successResponse({
      tickets: cleanTickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Fetch tickets error:", error);
    return errorResponse(error.message || "Failed to fetch tickets", 500);
  }
}

/**
 * PATCH /api/admin/support-tickets
 * Update ticket status, priority, or assignment
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const body = await request.json();
    const { ticketId, action, value } = body;

    if (!ticketId || !action) {
      return errorResponse("Missing required fields", 400);
    }

    await dbConnect();

    let update: any = {};

    switch (action) {
      case "updateStatus":
        update.status = value;
        break;
      case "updatePriority":
        update.priority = value;
        break;
      case "assign":
        // "me" assigns to current admin, otherwise expects a user ID
        update.assignedToId = value === "me" ? session.user.id : value;
        break;
      default:
        return errorResponse("Invalid action", 400);
    }

    const ticket = await SupportTicketModel.findByIdAndUpdate(
      ticketId,
      update,
      { new: true },
    )
      .populate("openedById", "firstName lastName email profile.avatar")
      .populate("assignedToId", "firstName lastName");

    if (!ticket) {
      return errorResponse("Ticket not found", 404);
    }

    // If assigning, also add to ticket participants and chat thread participants
    if (action === "assign" && update.assignedToId) {
      const assigneeId = new Types.ObjectId(update.assignedToId);
      if (
        !ticket.participantIds.some(
          (p: Types.ObjectId) => p.toString() === assigneeId.toString(),
        )
      ) {
        ticket.participantIds.push(assigneeId);
        await ticket.save();
      }
      // Also add to chat thread participants
      if (ticket.conversationThreadId) {
        const { ChatThreadModel, ChatMessageModel } = await import("@/model");
        await ChatThreadModel.findByIdAndUpdate(ticket.conversationThreadId, {
          $addToSet: { participantIds: assigneeId },
        });

        // Send system message about assignment
        const assigneeName = ticket.assignedToId
          ? `${ticket.assignedToId.firstName} ${ticket.assignedToId.lastName}`
          : "someone";
        await ChatMessageModel.create({
          threadId: ticket.conversationThreadId,
          senderId: session.user.id,
          content: `Ticket assigned to ${assigneeName}.`,
          isSystem: true,
        });
      }
    }

    // Send system message for status changes
    if (action === "updateStatus" && ticket.conversationThreadId) {
      const { ChatMessageModel } = await import("@/model");
      const statusLabel = value.replace(/_/g, " ").toLowerCase();
      await ChatMessageModel.create({
        threadId: ticket.conversationThreadId,
        senderId: session.user.id,
        content: `Ticket status changed to ${statusLabel}.`,
        isSystem: true,
      });
    }

    return successResponse({
      ticket,
      message: "Ticket updated successfully",
    });
  } catch (error: any) {
    console.error("Update ticket error:", error);
    return errorResponse(error.message || "Failed to update ticket", 500);
  }
}
