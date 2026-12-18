import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ContentBlockModel } from "@/model/ContentBlock";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * PUT /api/admin/content-blocks/reorder
 * Bulk update sortOrder for drag-and-drop reordering
 * Body: { items: [{ id: string, sortOrder: number }] }
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { items } = await request.json();

    if (!Array.isArray(items) || items.length === 0) {
      return errorResponse("items array is required", 400);
    }

    const bulkOps = items.map((item: { id: string; sortOrder: number }) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { sortOrder: item.sortOrder } },
      },
    }));

    await ContentBlockModel.bulkWrite(bulkOps);

    return successResponse(null, "Sort order updated");
  } catch (error: any) {
    console.error("Reorder content blocks error:", error);
    return errorResponse(error.message || "Failed to reorder content blocks", 500);
  }
}
