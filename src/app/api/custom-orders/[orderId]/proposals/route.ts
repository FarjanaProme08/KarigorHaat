import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CustomOrderModel, ChatMessageModel, NotificationModel } from "@/model";
import { Types } from "mongoose";

interface CustomOrderPopulated {
  _id: Types.ObjectId;
  buyerId: Types.ObjectId;
  title: string;
  status: string;
  proposals: any[];
  activeArtisanId?: Types.ObjectId;
  targetArtisanIds?: Types.ObjectId[];
  isBroadcast: boolean;
  negotiationThreadIds?: string[];
}

// POST /api/custom-orders/[orderId]/proposals — Artisan submits a proposal
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "ARTISAN") {
      return NextResponse.json(
        { error: "Only artisans can submit proposals" },
        { status: 403 }
      );
    }

    await dbConnect();
    const { orderId } = await params;
    const body = await req.json();
    const { price, estimatedDeliveryAt, message } = body;

    if (!Types.ObjectId.isValid(orderId)) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }

    if (!price?.amount || price.amount <= 0) {
      return NextResponse.json(
        { error: "Valid price is required" },
        { status: 400 }
      );
    }

    const customOrder = await CustomOrderModel.findById(orderId);
    if (!customOrder) {
      return NextResponse.json(
        { error: "Custom order not found" },
        { status: 404 }
      );
    }

    // Check artisan has access (is targeted or order is broadcast or is active artisan)
    const artisanId = new Types.ObjectId(session.user.id);
    const hasAccess =
      customOrder.activeArtisanId?.toString() === session.user.id ||
      customOrder.targetArtisanIds?.some(
        (id: any) => id.toString() === session.user.id
      ) ||
      customOrder.isBroadcast;

    if (!hasAccess) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Check if artisan already has a pending proposal
    const existingPending = customOrder.proposals.find(
      (p: any) =>
        p.artisanId.toString() === session.user.id && p.status === "PENDING"
    );
    if (existingPending) {
      return NextResponse.json(
        { error: "You already have a pending proposal. Wait for buyer response." },
        { status: 400 }
      );
    }

    // Add proposal
    const proposal = {
      artisanId,
      price: { amount: Number(price.amount), currency: price.currency || "BDT" },
      estimatedDeliveryAt: estimatedDeliveryAt
        ? new Date(estimatedDeliveryAt)
        : undefined,
      message: message?.trim() || undefined,
      status: "PENDING" as const,
      createdAt: new Date(),
    };

    customOrder.proposals.push(proposal as any);

    // If order is WAITING_FOR_QUOTES, move to NEGOTIATION
    if (customOrder.status === "WAITING_FOR_QUOTES") {
      customOrder.status = "NEGOTIATION";
    }

    // Set active artisan if not already set
    if (!customOrder.activeArtisanId) {
      customOrder.activeArtisanId = artisanId;
    }

    await customOrder.save();

    // Send system message in chat thread
    if (customOrder.negotiationThreadIds?.length > 0) {
      const threadId = customOrder.negotiationThreadIds[0];
      await ChatMessageModel.create({
        threadId,
        senderId: artisanId,
        content: `💰 Offer Submitted: ৳${Number(price.amount).toLocaleString()}${
          estimatedDeliveryAt
            ? ` — Delivery by ${new Date(estimatedDeliveryAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
            : ""
        }${message ? `\n📝 ${message}` : ""}`,
        isSystem: true,
      });
    }

    // Notify buyer
    await NotificationModel.create({
      userId: customOrder.buyerId,
      type: "ORDER_PLACED",
      title: "New Offer Received!",
      message: `An artisan sent an offer of ৳${Number(price.amount).toLocaleString()} for your custom order "${customOrder.title}"`,
      isRead: false,
    });

    // Return the newly created proposal
    const savedOrder = (await CustomOrderModel.findById(orderId)
      .populate("proposals.artisanId", "firstName lastName artisanMetadata.displayName profile.avatar")
      .lean()) as CustomOrderPopulated | null;

    const newProposal = savedOrder?.proposals?.[savedOrder.proposals.length - 1];

    return NextResponse.json(
      { proposal: newProposal, message: "Proposal submitted successfully" },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error submitting proposal:", error);
    return NextResponse.json(
      { error: "Failed to submit proposal" },
      { status: 500 }
    );
  }
}

// PATCH /api/custom-orders/[orderId]/proposals — Buyer accepts/rejects a proposal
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
    const { proposalId, action } = body; // action: "accept" | "reject"

    if (!Types.ObjectId.isValid(orderId) || !Types.ObjectId.isValid(proposalId)) {
      return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
    }

    if (!["accept", "reject"].includes(action)) {
      return NextResponse.json(
        { error: "Action must be 'accept' or 'reject'" },
        { status: 400 }
      );
    }

    const customOrder = await CustomOrderModel.findById(orderId);
    if (!customOrder) {
      return NextResponse.json(
        { error: "Custom order not found" },
        { status: 404 }
      );
    }

    // Only buyer can accept/reject
    if (customOrder.buyerId.toString() !== session.user.id) {
      return NextResponse.json(
        { error: "Only the buyer can accept or reject proposals" },
        { status: 403 }
      );
    }

    // Find the proposal
    const proposal = customOrder.proposals.find(
      (p: any) => p._id.toString() === proposalId
    );
    if (!proposal) {
      return NextResponse.json(
        { error: "Proposal not found" },
        { status: 404 }
      );
    }

    if (proposal.status !== "PENDING") {
      return NextResponse.json(
        { error: "Proposal is no longer pending" },
        { status: 400 }
      );
    }

    if (action === "accept") {
      // Accept this proposal, reject all others
      for (const p of customOrder.proposals) {
        if ((p as any)._id.toString() === proposalId) {
          (p as any).status = "ACCEPTED";
          (p as any).updatedAt = new Date();
        } else if ((p as any).status === "PENDING") {
          (p as any).status = "REJECTED";
          (p as any).updatedAt = new Date();
        }
      }

      customOrder.selectedProposalId = new Types.ObjectId(proposalId);
      customOrder.activeArtisanId = proposal.artisanId;
      customOrder.status = "ACTIVE";
      customOrder.productionStage = "DESIGN_REVIEW";
      customOrder.productionStageHistory = [
        {
          stage: "DESIGN_REVIEW",
          updatedBy: new Types.ObjectId(session.user.id),
          updatedAt: new Date(),
          note: "Offer accepted — production started",
        },
      ];

      // Send system message
      if (customOrder.negotiationThreadIds?.length > 0) {
        await ChatMessageModel.create({
          threadId: customOrder.negotiationThreadIds[0],
          senderId: new Types.ObjectId(session.user.id),
          content: `✅ Offer Accepted! The order is now active at ৳${Number(proposal.price.amount).toLocaleString()}. Production begins!`,
          isSystem: true,
        });
      }

      // Notify artisan
      await NotificationModel.create({
        userId: proposal.artisanId,
        type: "ORDER_PLACED",
        title: "Offer Accepted! 🎉",
        message: `Your offer of ৳${Number(proposal.price.amount).toLocaleString()} for "${customOrder.title}" was accepted!`,
        isRead: false,
      });
    } else {
      // Reject
      proposal.status = "REJECTED";
      (proposal as any).updatedAt = new Date();

      // Send system message
      if (customOrder.negotiationThreadIds?.length > 0) {
        await ChatMessageModel.create({
          threadId: customOrder.negotiationThreadIds[0],
          senderId: new Types.ObjectId(session.user.id),
          content: `❌ Offer of ৳${Number(proposal.price.amount).toLocaleString()} was declined.`,
          isSystem: true,
        });
      }
    }

    await customOrder.save();

    return NextResponse.json({
      customOrder,
      message: `Proposal ${action}ed successfully`,
    });
  } catch (error) {
    console.error("Error updating proposal:", error);
    return NextResponse.json(
      { error: "Failed to update proposal" },
      { status: 500 }
    );
  }
}
