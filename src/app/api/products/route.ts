import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ProductModel } from "@/model/Product";
import { UserModel } from "@/model/User";
import { attachActiveCouponsToProducts } from "@/lib/coupon-helpers";
import {
  errorResponse,
  successResponse,
  requireAuth,
  requireArtisan,
  parseQueryInt,
} from "@/lib/api-utils";
import { CreateProductSchema } from "@/lib/validation";

// POST /api/products - Create new product (Artisan only)
export async function POST(request: NextRequest) {
  try {
    const session = await requireArtisan(request);
    await dbConnect();

    const body = await request.json();
    const validated = CreateProductSchema.parse(body);

    // Create product linked to authenticated artisan
    const product = await ProductModel.create({
      ...validated,
      artisan: session.user.id,
      type: "READY_MADE",
      reservedQuantity: 0,
      soldQuantity: 0,
      isDeleted: false,
    });

    return successResponse(product, "Product created successfully", 201);
  } catch (error: any) {
    console.error("Product creation error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    return errorResponse(error.message || "Failed to create product", 500);
  }
}



// GET /api/products - List products with filters
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const district = searchParams.get("district");
    const artisanId = searchParams.get("artisanId");
    const search = searchParams.get("search");
    const minPrice = parseQueryInt(searchParams.get("minPrice"), 0);
    const maxPrice = parseQueryInt(searchParams.get("maxPrice"), 1000000); // Reasonable default max
    const inStock = searchParams.get("inStock") === "true";

    const my = searchParams.get("my") === "true";
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);

    // Build filter query
    const filter: any = { isDeleted: false };

    // Check authentication for "my" products
    if (my) {
      const session = await requireArtisan(request);
      filter.artisan = session.user.id;
    } else {
      // Public view: only show ACTIVE products
      const session = await getSession(request);
      if (!session?.user?.id || session.user.role !== "ARTISAN") {
        filter.status = "ACTIVE";
      }
    }

    // Apply filters
    if (status) filter.status = status;
    if (category && category !== "ALL") filter.category = category;
    if (district && district !== "ALL") filter["location.district"] = district;
    if (artisanId) filter.artisan = artisanId;

    // Price Range
    if (minPrice > 0 || maxPrice < 1000000) {
      filter["price.amount"] = { $gte: minPrice, $lte: maxPrice };
    }

    // Stock Availability
    if (inStock) {
      filter.stockQuantity = { $gt: 0 };
    }

    // Text search — use regex for partial matching + artisan name search
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), "i");

      // Find artisan IDs matching the search term
      const matchingArtisans = await UserModel.find({
        $or: [
          { firstName: searchRegex },
          { lastName: searchRegex },
          { "artisanMetadata.displayName": searchRegex },
        ],
        roles: { $in: ["ARTISAN"] },
      }).select("_id").lean();

      const artisanIds = matchingArtisans.map((a: any) => a._id);

      filter.$or = [
        { title: searchRegex },
        { description: searchRegex },
        { category: searchRegex },
        { tags: searchRegex },
        ...(artisanIds.length > 0 ? [{ artisan: { $in: artisanIds } }] : []),
      ];
    }

    // Pagination
    const skip = (page - 1) * limit;

    // Sort
    let sortOption: any = { createdAt: -1 };
    const sortParam = searchParams.get("sort");
    if (sortParam === "price_low") sortOption = { "price.amount": 1 };
    else if (sortParam === "price_high") sortOption = { "price.amount": -1 };
    else if (sortParam === "best_selling") sortOption = { soldQuantity: -1 };

    const [rawProducts, totalFiltered] = await Promise.all([
      ProductModel.find(filter)
        .populate(
          "artisan",
          "firstName lastName artisanMetadata.displayName artisanMetadata.averageRating"
        )
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductModel.countDocuments(filter),
    ]);

    const products = await attachActiveCouponsToProducts(rawProducts as any[]);

    return successResponse({
      products,
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages: Math.ceil(totalFiltered / limit),
      },
    });
  } catch (error: any) {
    console.error("Product list error:", error);
    return errorResponse(error.message || "Failed to fetch products", 500);
  }
}

// Helper to get session without throwing
async function getSession(request: NextRequest) {
  try {
    return await requireAuth(request);
  } catch {
    return null;
  }
}
