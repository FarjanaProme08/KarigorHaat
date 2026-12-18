import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { SupportTicketModel, ChatThreadModel, ChatMessageModel } from "@/model";
import { Types } from "mongoose";

// Generate ticket code with retry for race conditions
async function generateTicketCode(): Promise<string> {
  const year = new Date().getFullYear();
  const count = await SupportTicketModel.countDocuments({
    createdAt: { $gte: new Date(`${year}-01-01`) },
  });
  return `ST-${year}-${String(count + 1).padStart(4, "0")}`;
}

const MAX_TICKET_CREATE_RETRIES = 3;

// GET /api/support/tickets - List support tickets for current user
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
    const category = searchParams.get("category");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    let query: Record<string, unknown> = {};

    // Admin and Support Agents see all, others see their own
    if (userRole === "ADMIN" || userRole === "SUPPORT_AGENT") {
      // Show all tickets or assigned to them
      if (searchParams.get("assigned") === "me") {
        query.assignedToId = userId;
      }
    } else {
      query.$or = [{ openedById: userId }, { participantIds: userId }];
    }

    if (status && status !== "all") {
      query.status = status;
    }
    if (category && category !== "all") {
      query.category = category;
    }

    if (startDate || endDate) {
      const createdAtQuery: Record<string, unknown> = {};
      if (startDate) {
        createdAtQuery.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        createdAtQuery.$lte = end;
      }
      query.createdAt = createdAtQuery;
    }

    const [tickets, total] = await Promise.all([
      SupportTicketModel.find(query)
        .populate("openedById", "firstName lastName profile.avatar")
        .populate("assignedToId", "firstName lastName")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicketModel.countDocuments(query),
    ]);

    // Ensure conversationThreadId is a plain string (not a raw ObjectId)
    const cleanTickets = tickets.map((t: any) => ({
      ...t,
      conversationThreadId: t.conversationThreadId?.toString() || null,
    }));

    return NextResponse.json({
      tickets: cleanTickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching support tickets:", error);
    return NextResponse.json(
      { error: "Failed to fetch support tickets" },
      { status: 500 },
    );
  }
}

// POST /api/support/tickets - Create a new support ticket
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const {
      subject,
      description,
      category = "OTHER",
      priority = "MEDIUM",
      relatedOrderId,
      relatedCustomOrderId,

      relatedShipmentId,
      relatedPaymentId,
      attachments,
    } = body;

    if (!subject || !description) {
      return NextResponse.json(
        { error: "Subject and description are required" },
        { status: 400 },
      );
    }

    const userId = new Types.ObjectId(session.user.id);

    // Validate attachments if provided
    const validAttachments = (attachments || []).slice(0, 5).map((a: any) => ({
      url: a.url,
      filename: a.filename,
      mimeType: a.mimeType || a.fileType,
      sizeBytes: a.sizeBytes,
    }));

    // Retry loop to handle race conditions with ticket code generation
    let ticket;
    for (let attempt = 0; attempt < MAX_TICKET_CREATE_RETRIES; attempt++) {
      const ticketCode = await generateTicketCode();
      try {
        ticket = await SupportTicketModel.create({
          code: ticketCode,
          subject,
          description,
          status: "OPEN",
          priority,
          category,
          openedById: userId,
          participantIds: [userId],
          attachments: validAttachments,
          relatedOrderId: relatedOrderId
            ? new Types.ObjectId(relatedOrderId)
            : undefined,
          relatedCustomOrderId: relatedCustomOrderId
            ? new Types.ObjectId(relatedCustomOrderId)
            : undefined,

          relatedShipmentId: relatedShipmentId
            ? new Types.ObjectId(relatedShipmentId)
            : undefined,
          relatedPaymentId: relatedPaymentId
            ? new Types.ObjectId(relatedPaymentId)
            : undefined,
        });
        break; // Success — exit retry loop
      } catch (err: any) {
        // If duplicate key error on code, retry
        if (err.code === 11000 && attempt < MAX_TICKET_CREATE_RETRIES - 1) {
          continue;
        }
        throw err;
      }
    }

    if (!ticket) {
      return NextResponse.json(
        { error: "Failed to generate unique ticket code" },
        { status: 500 },
      );
    }

    // Create a chat thread for this ticket
    const chatThread = await ChatThreadModel.create({
      type: "SUPPORT_TICKET",
      participantIds: [userId],
      supportTicketId: ticket._id,
      isClosed: false,
    });

    // Link thread to ticket
    ticket.conversationThreadId = chatThread._id;
    await ticket.save();

    // Create initial message with the description
    await ChatMessageModel.create({
      threadId: chatThread._id,
      senderId: userId,
      content: description,
      isSystem: false,
    });

    // Add system message
    await ChatMessageModel.create({
      threadId: chatThread._id,
      senderId: userId,
      content: `Support ticket ${ticket.code} created. Our team will respond shortly.`,
      isSystem: true,
    });

    chatThread.lastMessageAt = new Date();
    await chatThread.save();

    return NextResponse.json(
      {
        ticket,
        chatThreadId: chatThread._id,
        message: "Support ticket created successfully",
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Error creating support ticket:", error);
    return NextResponse.json(
      { error: "Failed to create support ticket" },
      { status: 500 },
    );
  }
}
