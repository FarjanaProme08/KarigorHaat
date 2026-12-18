import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { GigModel } from "@/model/Gig";


// GET — Admin list all gigs with filters
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: Record<string, any> = {};
    if (status) filter.status = status;
    if (search) filter.$text = { $search: search };

    const [gigs, total] = await Promise.all([
      GigModel.find(filter)
        .populate("artisan", "firstName lastName email artisanMetadata.displayName")
        .populate("category", "name slug")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      GigModel.countDocuments(filter),
    ]);

    return NextResponse.json({
      gigs,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin gigs error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

// PATCH — Admin moderate a gig (approve, ban, feature)
export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ADMIN") {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();
    const body = await req.json();
    const { gigId, action, adminNote } = body;

    if (!gigId || !action) {
      return NextResponse.json(
        { message: "gigId and action are required" },
        { status: 400 },
      );
    }

    const gig = await GigModel.findById(gigId);
    if (!gig) {
      return NextResponse.json({ message: "Gig not found" }, { status: 404 });
    }

    switch (action) {
      case "APPROVE":
        gig.status = "PUBLISHED";
        gig.adminNote = undefined;
        break;
      case "BAN":
        gig.status = "BANNED";
        gig.adminNote = adminNote || "Banned by admin";
        break;
      case "PAUSE":
        gig.status = "PAUSED";
        gig.adminNote = adminNote;
        break;
      case "FEATURE":
        gig.isFeatured = !gig.isFeatured;
        break;
      default:
        return NextResponse.json(
          { message: "Unknown action" },
          { status: 400 },
        );
    }

    await gig.save();

    return NextResponse.json({ gig });
  } catch (error) {
    console.error("Admin gig moderate error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
