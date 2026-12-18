import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ContentBlockModel } from "@/model/ContentBlock";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/admin/content-blocks
 * List all content blocks with optional filtering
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
    const limit = parseInt(searchParams.get("limit") || "50");
    const pageFilter = searchParams.get("pageFilter");
    const typeFilter = searchParams.get("typeFilter");

    const query: any = {};
    if (pageFilter) query.page = pageFilter;
    if (typeFilter) query.type = typeFilter;

    const skip = (page - 1) * limit;

    const blocks = await ContentBlockModel.find(query)
      .sort({ page: 1, sortOrder: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ContentBlockModel.countDocuments(query);

    return successResponse({
      blocks,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Fetch content blocks error:", error);
    return errorResponse(error.message || "Failed to fetch content blocks", 500);
  }
}

/**
 * POST /api/admin/content-blocks
 * Create a new content block
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const body = await request.json();

    // Validate required fields
    if (!body.identifier || !body.type || !body.page || !body.title) {
      return errorResponse(
        "Missing required fields: identifier, type, page, title",
        400,
      );
    }

    // Check unique identifier
    const existing = await ContentBlockModel.findOne({
      identifier: body.identifier.toLowerCase().trim(),
    });
    if (existing) {
      return errorResponse("A content block with this identifier already exists", 400);
    }

    // Auto-set sortOrder to end of page
    if (body.sortOrder === undefined) {
      const lastBlock = await ContentBlockModel.findOne({ page: body.page })
        .sort({ sortOrder: -1 })
        .lean() as { sortOrder: number } | null;
      body.sortOrder = lastBlock ? lastBlock.sortOrder + 1 : 0;
    }

    const block = await ContentBlockModel.create(body);

    return successResponse({ block }, "Content block created", 201);
  } catch (error: any) {
    console.error("Create content block error:", error);
    return errorResponse(error.message || "Failed to create content block", 500);
  }
}
