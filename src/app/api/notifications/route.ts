import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { NotificationModel } from "@/model/Notification";
import { errorResponse, successResponse, requireAuth, parseQueryInt, validateObjectId } from "@/lib/api-utils";

// GET /api/notifications - List user's notifications
export async function GET(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const unreadOnly = searchParams.get("unread") === "true";
        const page = parseQueryInt(searchParams.get("page"), 1, 1);
        const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 50);

        const filter: any = { userId: session.user.id };
        if (unreadOnly) {
            filter.isRead = false;
        }

        const skip = (page - 1) * limit;
        const total = await NotificationModel.countDocuments(filter);
        const unreadCount = await NotificationModel.countDocuments({
            userId: session.user.id,
            isRead: false,
        });

        const notifications = await NotificationModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        return successResponse({
            notifications,
            unreadCount,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("List notifications error:", error);
        return errorResponse(error.message || "Failed to fetch notifications", 500);
    }
}

// PATCH /api/notifications - Mark notifications as read
export async function PATCH(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const body = await request.json();
        const { notificationId, markAllRead } = body;

        if (markAllRead) {
            // Mark all as read
            await NotificationModel.updateMany(
                { userId: session.user.id, isRead: false },
                { $set: { isRead: true } }
            );
            return successResponse({}, "All notifications marked as read");
        }

        if (!notificationId) {
            return errorResponse("notificationId or markAllRead is required", 400);
        }

        if (!validateObjectId(notificationId)) {
            return errorResponse("Invalid notification ID", 400);
        }

        const notification = await NotificationModel.findOneAndUpdate(
            { _id: notificationId, userId: session.user.id },
            { $set: { isRead: true } },
            { new: true }
        );

        if (!notification) {
            return errorResponse("Notification not found", 404);
        }

        return successResponse({ notification }, "Notification marked as read");
    } catch (error: any) {
        console.error("Mark notification read error:", error);
        return errorResponse(error.message || "Failed to update notification", 500);
    }
}
