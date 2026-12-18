import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { GigModel } from "@/model/Gig";

/* =========================================================
 * GET  /api/gigs — List / search / filter gigs (public)
 * POST /api/gigs — Create gig (artisan only)
 * =======================================================*/

function generateSlug(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") +
    "-" +
    Date.now().toString(36)
  );
}

export async function GET(req: NextRequest) {
  try {
    await dbConnect();
    const { searchParams } = new URL(req.url);

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const skip = (page - 1) * limit;

    const category = searchParams.get("category");
    const subcategory = searchParams.get("subcategory");
    const search = searchParams.get("search");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const maxDelivery = searchParams.get("maxDelivery");
    const sortBy = searchParams.get("sortBy") || "recommended";
    const artisanId = searchParams.get("artisanId");
    const status = searchParams.get("status");

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};

    // If artisan is viewing their own gigs, show all statuses
    if (artisanId && typeof artisanId === "string") {
      filter.artisan = artisanId;
      if (status && typeof status === "string") filter.status = status;
    } else {
      filter.status = "PUBLISHED";
    }

    if (category && typeof category === "string") filter.category = category;
    if (subcategory && typeof subcategory === "string") filter.subcategories = subcategory;

    if (search && typeof search === "string") {
      // Escape regex characters just in case it's somehow used elsewhere, though $text expects a string
      filter.$text = { $search: String(search) };
    }

    if (minPrice || maxPrice) {
      filter["priceRange.min.amount"] = {};
      if (minPrice && !isNaN(parseInt(minPrice))) filter["priceRange.min.amount"].$gte = parseInt(minPrice);
      if (maxPrice && !isNaN(parseInt(maxPrice))) filter["priceRange.min.amount"].$lte = parseInt(maxPrice);
    }

    if (maxDelivery && !isNaN(parseInt(maxDelivery))) {
      filter.deliveryDays = { $lte: parseInt(maxDelivery) };
    }

    // Sort
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let sort: any = {};
    if (search) {
      sort = { score: { $meta: "textScore" }, qualityScore: -1 };
    } else {
      switch (sortBy) {
        case "best_selling":
          sort = { completedOrders: -1 };
          break;
        case "newest":
          sort = { createdAt: -1 };
          break;
        case "price_low":
          sort = { "priceRange.min.amount": 1 };
          break;
        case "price_high":
          sort = { "priceRange.min.amount": -1 };
          break;
        case "rating":
          sort = { averageRating: -1, reviewCount: -1 };
          break;
        case "recommended":
        default:
          sort = { isFeatured: -1, qualityScore: -1, averageRating: -1 };
          break;
      }
    }

    const [gigs, total] = await Promise.all([
      GigModel.find(filter, search ? { score: { $meta: "textScore" } } : undefined)
        .populate("artisan", "firstName lastName profile.avatar artisanMetadata.displayName")
        .populate("category", "name slug icon image pattern")
        .populate("subcategories", "name slug")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      GigModel.countDocuments(filter),
    ]);

    return NextResponse.json({
      gigs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Gig list error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== "ARTISAN") {
      return NextResponse.json(
        { message: "Only artisans can create gigs" },
        { status: 403 },
      );
    }

    await dbConnect();
    const body = await req.json();

    const gig = await GigModel.create({
      artisan: session.user.id,
      title: body.title,
      slug: generateSlug(body.title),
      description: body.description,
      category: body.category,
      subcategories: body.subcategories || [],
      tags: body.tags || [],
      priceRange: body.priceRange,
      deliveryDays: body.deliveryDays || 7,
      requirements: body.requirements || [],
      faqs: body.faqs || [],
      images: body.images || [],
      videoUrl: body.videoUrl,
      seoTitle: body.seoTitle,
      seoDescription: body.seoDescription,
      seoKeywords: body.seoKeywords || [],
      status: body.status || "DRAFT",
    });

    return NextResponse.json({ gig }, { status: 201 });
  } catch (error) {
    console.error("Gig create error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 },
    );
  }
}
