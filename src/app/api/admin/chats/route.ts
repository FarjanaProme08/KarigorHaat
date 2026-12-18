import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ChatThreadModel, ChatMessageModel } from "@/model/Chat";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery, Types } from "mongoose";

/**
 * GET /api/admin/chats
 * Fetch chat threads with filtering & search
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
    const type = searchParams.get("type");
    const search = searchParams.get("search")?.trim();

    const query: FilterQuery<any> = {};

    if (type && type !== "all") {
      query.type = type;
    }

    // If searching by participant name/email, find matching user IDs first
    if (search) {
      const UserModel = (await import("@/model/User")).UserModel;
      const matchingUsers = await UserModel.find({
        $or: [
          { firstName: { $regex: search, $options: "i" } },
          { lastName: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      })
        .select("_id")
        .lean<{ _id: Types.ObjectId }[]>();

      const userIds = matchingUsers.map((u) => u._id);
      if (userIds.length === 0) {
        // No matching users — return empty result
        return successResponse({
          threads: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
        });
      }
      query.participantIds = { $in: userIds };
    }

    const skip = (page - 1) * limit;

    const threads = await ChatThreadModel.find(query)
      .populate("participantIds", "firstName lastName email role")
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean<any[]>();

    const total = await ChatThreadModel.countDocuments(query);

    // Fetch last message for each thread from ChatMessageModel
    const threadsWithLastMessage = await Promise.all(
      threads.map(async (thread) => {
        const lastMessage = await ChatMessageModel.findOne({
          threadId: thread._id,
        })
          .sort({ createdAt: -1 })
          .populate("senderId", "firstName lastName")
          .lean<any>();

        return {
          ...thread,
          lastMessage: lastMessage
            ? {
                content: (lastMessage.content || "").substring(0, 120),
                createdAt: lastMessage.createdAt,
                senderId: lastMessage.senderId?._id?.toString(),
                senderName:
                  `${lastMessage.senderId?.firstName || ""} ${lastMessage.senderId?.lastName || ""}`.trim() ||
                  "Unknown",
              }
            : null,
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
    console.error("Fetch chats error:", error);
    return errorResponse(error.message || "Failed to fetch chats", 500);
  }
}
