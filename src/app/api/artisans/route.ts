import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel } from "@/model/Portfolio";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";

// Types for artisan listing
interface ArtisanListItem {
  _id: string;
  slug: string;
  displayName: string;
  firstName: string;
  lastName: string;
  headline?: string;
  avatar?: { url: string; alt?: string };
  categories: string[];
  yearsOfExperience?: number;
  isCustomOrderAvailable: boolean;
  averageRating: number;
  reviewCount: number;
  heroImage?: { url: string; alt?: string };
}

interface ArtisanListResponse {
  artisans: ArtisanListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    categories: string[];
  };
}

/**
 * GET /api/artisans
 *
 * Query params:
 * - search: text search on name/headline
 * - category: filter by craftsmanship category
 * - customOrderOnly: "true" to show only custom order available
 * - sort: "rating" | "reviews" | "experience" | "newest" (default: rating)
 * - page: page number (default: 1)
 * - limit: items per page (default: 12, max: 50)
 */
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const search = searchParams.get("search")?.trim() || "";
    const category = searchParams.get("category")?.trim() || "";
    const customOrderOnly = searchParams.get("customOrderOnly") === "true";
    const sort = searchParams.get("sort") || "rating";
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 12, 1, 50);
    const skip = (page - 1) * limit;

    // Build aggregation pipeline
    const pipeline: any[] = [];

    // Match public portfolios
    pipeline.push({
      $match: { isPublic: true },
    });

    // Lookup artisan user data
    pipeline.push({
      $lookup: {
        from: "users",
        localField: "artisan",
        foreignField: "_id",
        as: "artisanData",
      },
    });

    // Unwind artisan data
    pipeline.push({
      $unwind: "$artisanData",
    });

    // Filter active artisans only (roles is an array, so use $in)
    pipeline.push({
      $match: {
        "artisanData.status": "ACTIVE",
        "artisanData.roles": { $in: ["ARTISAN"] },
      },
    });

    // Search filter
    if (search) {
      const searchRegex = new RegExp(search, "i");
      pipeline.push({
        $match: {
          $or: [
            { "artisanData.firstName": searchRegex },
            { "artisanData.lastName": searchRegex },
            { "artisanData.artisanMetadata.displayName": searchRegex },
            { "artisanData.artisanMetadata.headline": searchRegex },
            { skills: searchRegex },
          ],
        },
      });
    }

    // Category filter
    if (category) {
      pipeline.push({
        $match: {
          "artisanData.artisanMetadata.craftsmanshipCategories": category,
        },
      });
    }

    // Custom order filter
    if (customOrderOnly) {
      pipeline.push({
        $match: {
          "artisanData.artisanMetadata.isCustomOrderAvailable": true,
        },
      });
    }

    // Get total count before pagination
    const countPipeline = [...pipeline, { $count: "total" }];
    const countResult = await PortfolioModel.aggregate(countPipeline);
    const total = countResult[0]?.total || 0;

    // Sort
    const sortStage: any = {};
    switch (sort) {
      case "reviews":
        sortStage.reviewCount = -1;
        break;
      case "experience":
        sortStage["artisanData.artisanMetadata.yearsOfExperience"] = -1;
        break;
      case "newest":
        sortStage.createdAt = -1;
        break;
      case "rating":
      default:
        sortStage.averageRating = -1;
        sortStage.reviewCount = -1;
        break;
    }
    pipeline.push({ $sort: sortStage });

    // Pagination
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: limit });

    // Project final shape
    pipeline.push({
      $project: {
        _id: 1,
        slug: 1,
        heroImage: 1,
        averageRating: 1,
        reviewCount: 1,
        skills: 1,
        displayName: {
          $ifNull: [
            "$artisanData.artisanMetadata.displayName",
            {
              $concat: ["$artisanData.firstName", " ", "$artisanData.lastName"],
            },
          ],
        },
        firstName: "$artisanData.firstName",
        lastName: "$artisanData.lastName",
        headline: "$artisanData.artisanMetadata.headline",
        avatar: "$artisanData.profile.avatar",
        categories: {
          $ifNull: ["$artisanData.artisanMetadata.craftsmanshipCategories", []],
        },
        yearsOfExperience: "$artisanData.artisanMetadata.yearsOfExperience",
        isCustomOrderAvailable: {
          $ifNull: [
            "$artisanData.artisanMetadata.isCustomOrderAvailable",
            false,
          ],
        },
      },
    });

    // Execute query
    const artisans = await PortfolioModel.aggregate(pipeline);

    // Get all unique categories for filters
    const categoriesResult = await UserModel.aggregate([
      { $match: { roles: { $in: ["ARTISAN"] }, status: "ACTIVE" } },
      { $unwind: "$artisanMetadata.craftsmanshipCategories" },
      { $group: { _id: "$artisanMetadata.craftsmanshipCategories" } },
      { $sort: { _id: 1 } },
    ]);
    const allCategories = categoriesResult.map((c) => c._id).filter(Boolean);

    const response: ArtisanListResponse = {
      artisans: artisans.map((a) => ({
        _id: a._id.toString(),
        slug: a.slug,
        displayName: a.displayName,
        firstName: a.firstName,
        lastName: a.lastName,
        headline: a.headline,
        avatar: a.avatar,
        categories: a.categories,
        yearsOfExperience: a.yearsOfExperience,
        isCustomOrderAvailable: a.isCustomOrderAvailable,
        averageRating: a.averageRating || 0,
        reviewCount: a.reviewCount || 0,
        heroImage: a.heroImage,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        categories: allCategories,
      },
    };

    return successResponse(response);
  } catch (error: any) {
    console.error("Artisan listing error:", error);
    return errorResponse(error.message || "Failed to fetch artisans", 500);
  }
}
