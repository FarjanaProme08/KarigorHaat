import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ContentBlockModel } from "@/model/ContentBlock";
import { errorResponse, successResponse, validateObjectId } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

interface Params {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/content-blocks/[id]
 */
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const { id } = await params;
    if (!validateObjectId(id)) {
      return errorResponse("Invalid ID", 400);
    }

    await dbConnect();

    const block = await ContentBlockModel.findById(id).lean();
    if (!block) {
      return errorResponse("Content block not found", 404);
    }

    return successResponse({ block });
  } catch (error: any) {
    console.error("Get content block error:", error);
    return errorResponse(error.message || "Failed to get content block", 500);
  }
}

/**
 * PUT /api/admin/content-blocks/[id]
 */
export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const { id } = await params;
    if (!validateObjectId(id)) {
      return errorResponse("Invalid ID", 400);
    }

    await dbConnect();

    const body = await request.json();

    // Don't allow changing identifier to an existing one
    if (body.identifier) {
      const existing = await ContentBlockModel.findOne({
        identifier: body.identifier.toLowerCase().trim(),
        _id: { $ne: id },
      });
      if (existing) {
        return errorResponse("A content block with this identifier already exists", 400);
      }
    }

    const block = await ContentBlockModel.findByIdAndUpdate(id, body, {
      new: true,
      runValidators: true,
    }).lean();

    if (!block) {
      return errorResponse("Content block not found", 404);
    }

    return successResponse({ block }, "Content block updated");
  } catch (error: any) {
    console.error("Update content block error:", error);
    return errorResponse(error.message || "Failed to update content block", 500);
  }
}

/**
 * DELETE /api/admin/content-blocks/[id]
 */
export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    const { id } = await params;
    if (!validateObjectId(id)) {
      return errorResponse("Invalid ID", 400);
    }

    await dbConnect();

    const block = await ContentBlockModel.findByIdAndDelete(id);
    if (!block) {
      return errorResponse("Content block not found", 404);
    }

    return successResponse(null, "Content block deleted");
  } catch (error: any) {
    console.error("Delete content block error:", error);
    return errorResponse(error.message || "Failed to delete content block", 500);
  }
}
