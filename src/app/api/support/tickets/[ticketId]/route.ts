import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { SupportTicketModel, ChatMessageModel } from "@/model";
import { Types } from "mongoose";

interface PopulatedUser {
  _id: Types.ObjectId;
  firstName?: string;
  lastName?: string;
  email?: string;
}

interface SupportTicketPopulated {
  _id: Types.ObjectId;
  code: string;
  openedById: PopulatedUser;
  assignedToId?: PopulatedUser;
  participantIds: PopulatedUser[];
  conversationThreadId?: Types.ObjectId;
  status: string;
  priority: string;
}

// GET /api/support/tickets/[ticketId] - Get ticket details
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { ticketId } = await params;

    if (!Types.ObjectId.isValid(ticketId)) {
      return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
    }

    const ticket = (await SupportTicketModel.findById(ticketId)
      .populate("openedById", "firstName lastName email profile.avatar")
      .populate("assignedToId", "firstName lastName email")
      .populate("participantIds", "firstName lastName profile.avatar")
      .populate("relatedOrderId", "orderNumber status")
      .populate("relatedCustomOrderId", "title status")
      .lean()) as SupportTicketPopulated | null;

    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    // Check access
    const userId = session.user.id;
    const userRole = session.user.role;
    const hasAccess =
      ticket.openedById._id.toString() === userId ||
      ticket.participantIds.some((p) => p._id.toString() === userId) ||
      ticket.assignedToId?._id?.toString() === userId ||
      userRole === "ADMIN" ||
      userRole === "SUPPORT_AGENT";

    if (!hasAccess) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Ensure conversationThreadId is a plain string (not a Mongoose ObjectId)
    const ticketResponse = {
      ...ticket,
      conversationThreadId: ticket.conversationThreadId?.toString() || null,
    };

    return NextResponse.json({ ticket: ticketResponse });
  } catch (error) {
    console.error("Error fetching ticket:", error);
    return NextResponse.json(
      { error: "Failed to fetch ticket" },
      { status: 500 },
    );
  }
}

// PATCH /api/support/tickets/[ticketId] - Update ticket status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { ticketId } = await params;
    const body = await req.json();
    const { status, priority, assignedToId } = body;

    if (!Types.ObjectId.isValid(ticketId)) {
      return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
    }

    const ticket = await SupportTicketModel.findById(ticketId);
    if (!ticket) {
      return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
    }

    const userId = session.user.id;
    const userRole = session.user.role;

    // Only admin, support agent, or ticket opener can update
    const canUpdate =
      ticket.openedById.toString() === userId ||
      ticket.assignedToId?.toString() === userId ||
      userRole === "ADMIN" ||
      userRole === "SUPPORT_AGENT";

    if (!canUpdate) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Users can only close their own tickets, admins can change any status
    if (status) {
      if (
        status === "CLOSED" &&
        ticket.openedById.toString() !== userId &&
        userRole !== "ADMIN" &&
        userRole !== "SUPPORT_AGENT"
      ) {
        return NextResponse.json(
          { error: "Only ticket opener or admin can close tickets" },
          { status: 403 },
        );
      }
      ticket.status = status;

      // Add system message about status change
      if (ticket.conversationThreadId) {
        await ChatMessageModel.create({
          threadId: ticket.conversationThreadId,
          senderId: new Types.ObjectId(userId),
          content: `Ticket status updated to: ${status}`,
          isSystem: true,
        });
      }
    }

    // Only admin/support can change priority and assignment
    if (userRole === "ADMIN" || userRole === "SUPPORT_AGENT") {
      if (priority) {
        ticket.priority = priority;
      }
      if (assignedToId) {
        ticket.assignedToId = new Types.ObjectId(assignedToId);
        // Add assignee to participants
        if (
          !ticket.participantIds.some(
            (p: Types.ObjectId) => p.toString() === assignedToId,
          )
        ) {
          ticket.participantIds.push(new Types.ObjectId(assignedToId));
        }
      }
    }

    await ticket.save();

    // Re-populate for the response
    const populatedTicket = await SupportTicketModel.findById(ticketId)
      .populate("openedById", "firstName lastName email profile.avatar")
      .populate("assignedToId", "firstName lastName email")
      .populate("participantIds", "firstName lastName profile.avatar")
      .lean();

    return NextResponse.json({
      ticket: populatedTicket,
      message: "Ticket updated successfully",
    });
  } catch (error) {
    console.error("Error updating ticket:", error);
    return NextResponse.json(
      { error: "Failed to update ticket" },
      { status: 500 },
    );
  }
}
