import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { GigModel } from "@/model/Gig";
import { Types } from "mongoose";

// GET — Get single gig (with impression tracking)
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await dbConnect();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    const gig = await GigModel.findById(id)
      .populate("artisan", "firstName lastName profile.avatar artisanMetadata.displayName email")
      .populate("category", "name slug icon image pattern")
      .populate("subcategories", "name slug")
      .lean();

    if (!gig) {
      return NextResponse.json({ message: "Gig not found" }, { status: 404 });
    }

    // Track impression (fire-and-forget)
    GigModel.updateOne({ _id: id }, { $inc: { impressionCount: 1 } }).exec();

    return NextResponse.json({ gig });
  } catch (error) {
    console.error("Gig get error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// PATCH — Update gig (artisan owner only)
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;
    const body = await req.json();

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    const gig = await GigModel.findById(id);
    if (!gig) {
      return NextResponse.json({ message: "Gig not found" }, { status: 404 });
    }

    if (gig.artisan.toString() !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    // Updatable fields
    const allowed = [
      "title", "description", "category", "subcategories", "tags",
      "priceRange", "deliveryDays", "requirements", "faqs",
      "images", "videoUrl", "status",
      "seoTitle", "seoDescription", "seoKeywords",
    ];

    for (const key of allowed) {
      if (body[key] !== undefined) {
        (gig as any)[key] = body[key];
      }
    }

    // pre-save hook will recompute qualityScore
    await gig.save();

    return NextResponse.json({ gig });
  } catch (error) {
    console.error("Gig update error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// DELETE — Soft delete (archive) gig
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { id } = await params;

    if (!Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Invalid Gig ID" }, { status: 400 });
    }

    const gig = await GigModel.findById(id);
    if (!gig) {
      return NextResponse.json({ message: "Gig not found" }, { status: 404 });
    }

    if (gig.artisan.toString() !== session.user.id && session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    gig.status = "PAUSED";
    await gig.save();

    return NextResponse.json({ message: "Gig archived" });
  } catch (error) {
    console.error("Gig delete error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
