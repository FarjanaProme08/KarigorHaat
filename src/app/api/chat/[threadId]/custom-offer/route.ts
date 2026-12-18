import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ChatThreadModel, ChatMessageModel } from "@/model/Chat";
import { CustomOrderModel } from "@/model/CustomOrder";
import {
    errorResponse,
    successResponse,
    validateObjectId,
} from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * POST /api/chat/[threadId]/custom-offer
 * Create a custom offer within an existing chat thread.
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ threadId: string }> }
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

        // Verify user is a participant of this thread
        const thread = await ChatThreadModel.findOne({
            _id: threadId,
            participantIds: session.user.id,
        }).lean<any>();

        if (!thread) {
            return errorResponse("Thread not found", 404);
        }

        const body = await request.json();
        const { title, description, budgetMax } = body;

        if (!title?.trim()) {
            return errorResponse("Title is required", 400);
        }
        if (!description?.trim()) {
            return errorResponse("Description is required", 400);
        }

        // Get the other participant
        const otherParticipantId = (thread.participantIds || []).find(
            (id: any) => id.toString() !== session.user.id
        );

        if (!otherParticipantId) {
            return errorResponse("Could not determine the other participant", 400);
        }

        // Determine roles — the creator is the buyer, the other is the artisan
        // (unless the creator IS the artisan, in which case flip)
        const userRole = (session.user as any).role;
        const isBuyer = userRole === "BUYER";

        // Create the custom order
        const customOrder = await CustomOrderModel.create({
            title: title.trim(),
            description: description.trim(),
            customization: {
                textDescription: description.trim(),
            },
            buyerId: isBuyer ? session.user.id : otherParticipantId,
            activeArtisanId: isBuyer ? otherParticipantId : session.user.id,
            status: "NEGOTIATION",
            budgetMax: budgetMax
                ? { amount: Number(budgetMax), currency: "BDT" }
                : undefined,
            negotiationThreadIds: [threadId],
            referenceProductId: thread.productId,
        });

        // Create a system message in the thread announcing the custom offer
        const systemMessage = await ChatMessageModel.create({
            threadId,
            senderId: session.user.id,
            content: `📦 Custom Offer Created: "${title.trim()}"${budgetMax ? ` — Budget: ৳${Number(budgetMax).toLocaleString()}` : ""}`,
            isSystem: true,
            attachments: [],
        });

        // Update thread's last message time
        await ChatThreadModel.findByIdAndUpdate(threadId, {
            lastMessageAt: new Date(),
        });

        return successResponse(
            {
                customOrder: {
                    _id: customOrder._id?.toString(),
                    title: customOrder.title,
                    status: customOrder.status,
                },
                systemMessage: {
                    _id: systemMessage._id?.toString(),
                    threadId,
                    senderId: {
                        _id: session.user.id,
                        firstName: (session.user as any).name?.split(" ")[0] || "System",
                        lastName: "",
                    },
                    content: systemMessage.content,
                    isSystem: true,
                    attachments: [],
                    createdAt: systemMessage.createdAt,
                },
            },
            "Custom offer created"
        );
    } catch (error: any) {
        console.error("Create custom offer error:", error);
        return errorResponse(
            error.message || "Failed to create custom offer",
            500
        );
    }
}
