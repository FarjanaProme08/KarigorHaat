import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { CategoryModel } from "@/model/Category";

/**
 * GET /api/categories
 * Public endpoint — returns active categories.
 * Query params:
 *   ?type=PRODUCT|ARTISAN|TSHIRT|STORE  (required)
 *   ?parentId=<id>   — fetch subcategories of a specific parent
 *                      use "root" to get only top-level categories
 */
export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = req.nextUrl;
    const type = searchParams.get("type");
    const parentId = searchParams.get("parentId");

    if (!type) {
      return NextResponse.json(
        { message: "type is required" },
        { status: 400 },
      );
    }

    const query: Record<string, unknown> = { type, isActive: true };

    if (parentId === "root") {
      query.parent = null;
    } else if (parentId) {
      query.parent = parentId;
    }

    const categories = await CategoryModel.find(query)
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    return NextResponse.json({
      categories: JSON.parse(JSON.stringify(categories)),
    });
  } catch (error) {
    console.error("GET /api/categories error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
