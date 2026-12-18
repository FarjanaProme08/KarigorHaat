import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { CategoryModel } from "@/model/Category";

function makeSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

// GET — list categories (supports ?type= and ?parentId=)
export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = req.nextUrl;
    const type = searchParams.get("type");
    const parentId = searchParams.get("parentId");
    const includeInactive = searchParams.get("includeInactive") === "true";

    const query: Record<string, unknown> = {};
    if (type) query.type = type;
    if (!includeInactive) query.isActive = true;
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
    console.error("GET /api/admin/categories error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// POST — create a category
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const { name, type, parentId, description, icon, sortOrder, image, pattern } = body;

    if (!name || !type) {
      return NextResponse.json(
        { message: "name and type are required" },
        { status: 400 },
      );
    }

    const slug = makeSlug(name);

    const category = await CategoryModel.create({
      name: name.trim(),
      slug,
      type,
      parent: parentId || null,
      description: description?.trim(),
      icon,
      image: image || undefined,
      pattern: pattern || undefined,
      sortOrder: sortOrder ?? 0,
      createdBy: session.user.id,
    });

    return NextResponse.json({
      category: JSON.parse(JSON.stringify(category)),
    });
  } catch (error: any) {
    if (error.code === 11000) {
      return NextResponse.json(
        { message: "A category with this name already exists at this level" },
        { status: 409 },
      );
    }
    console.error("POST /api/admin/categories error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// PUT — update a category
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const { categoryId, name, description, icon, isActive, sortOrder, image, pattern } = body;

    if (!categoryId) {
      return NextResponse.json(
        { message: "categoryId is required" },
        { status: 400 },
      );
    }

    const update: Record<string, unknown> = {};
    if (name) {
      update.name = name.trim();
      update.slug = makeSlug(name);
    }
    if (description !== undefined) update.description = description;
    if (icon !== undefined) update.icon = icon;
    if (isActive !== undefined) update.isActive = isActive;
    if (sortOrder !== undefined) update.sortOrder = sortOrder;
    if (image !== undefined) update.image = image;
    if (pattern !== undefined) update.pattern = pattern;

    const category = await CategoryModel.findByIdAndUpdate(
      categoryId,
      update,
      { new: true },
    ).lean();

    if (!category) {
      return NextResponse.json(
        { message: "Category not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      category: JSON.parse(JSON.stringify(category)),
    });
  } catch (error) {
    console.error("PUT /api/admin/categories error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// DELETE — delete a category (and its children)
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = req.nextUrl;
    const categoryId = searchParams.get("id");

    if (!categoryId) {
      return NextResponse.json(
        { message: "id is required" },
        { status: 400 },
      );
    }

    // Delete the category and all its children
    await CategoryModel.deleteMany({
      $or: [{ _id: categoryId }, { parent: categoryId }],
    });

    return NextResponse.json({ message: "Deleted" });
  } catch (error) {
    console.error("DELETE /api/admin/categories error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
