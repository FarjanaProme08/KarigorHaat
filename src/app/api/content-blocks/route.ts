import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ContentBlockModel } from "@/model/ContentBlock";
import { ProductModel } from "@/model/Product";
import { UserModel } from "@/model/User";
import { PortfolioModel } from "@/model/Portfolio";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { attachActiveCouponsToProducts, } from "@/lib/coupon-helpers";
import { resolveArtisanCover } from "@/lib/media";

/**
 * GET /api/content-blocks?page=homepage
 * Public endpoint: returns active content blocks for the given page,
 * with populated data for product/artisan sections
 */
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "homepage";

    const now = new Date();

    const blocks = await ContentBlockModel.find({
      page,
      isActive: true,
      $or: [
        { startDate: { $exists: false }, endDate: { $exists: false } },
        { startDate: null, endDate: null },
        { startDate: { $lte: now }, endDate: { $gte: now } },
        { startDate: { $lte: now }, endDate: null },
        { startDate: null, endDate: { $gte: now } },
      ],
    })
      .sort({ sortOrder: 1 })
      .lean();

    // Populate data for SECTION_PRODUCTS, SECTION_ARTISANS, ARTISAN_STORY
    const populatedBlocks = await Promise.all(
      blocks.map(async (block) => {
        const enriched: any = { ...block };

        if (block.type === "SECTION_PRODUCTS") {
          enriched.data = await fetchProducts(block.config);
        } else if (block.type === "SECTION_ARTISANS") {
          enriched.data = await fetchArtisans(block.config);
        } else if (block.type === "ARTISAN_STORY") {
          enriched.data = await fetchArtisanStory(block.config);
        }

        return enriched;
      }),
    );

    return successResponse({ blocks: populatedBlocks });
  } catch (error: any) {
    console.error("Fetch public content blocks error:", error);
    return errorResponse(
      error.message || "Failed to fetch content blocks",
      500,
    );
  }
}

async function fetchProducts(config: any) {
  try {
    const limit = config?.limit || 8;

    // If manually curated product IDs are provided
    if (config?.productIds?.length) {
      const items = await ProductModel.find({
        _id: { $in: config.productIds },
        status: "ACTIVE",
        isDeleted: false,
      })
        .populate("artisan", "firstName lastName artisanMetadata.displayName")
        .limit(limit)
        .lean();
      return await attachActiveCouponsToProducts(items as any[]);
    }

    // Query-based filtering
    const query: any = { status: "ACTIVE", isDeleted: false };

    if (config?.categoryFilter) {
      if (Array.isArray(config.categoryFilter) && config.categoryFilter.length > 0) {
        query.category = { $in: config.categoryFilter };
      } else if (typeof config.categoryFilter === "string") {
        query.category = config.categoryFilter;
      }
    }

    let sort: any = { createdAt: -1 };
    switch (config?.queryFilter) {
      case "top_rated":
        // Products don't have ratings directly, sort by sold
        sort = { soldQuantity: -1 };
        break;
      case "best_selling":
        sort = { soldQuantity: -1 };
        break;
      case "newest":
        sort = { createdAt: -1 };
        break;
      case "featured":
        sort = { soldQuantity: -1, createdAt: -1 };
        break;
      default:
        sort = { createdAt: -1 };
    }

    const items = await ProductModel.find(query)
      .populate("artisan", "firstName lastName artisanMetadata.displayName")
      .sort(sort)
      .limit(limit)
      .lean();
    return await attachActiveCouponsToProducts(items as any[]);
  } catch (error) {
    console.error("fetchProducts error:", error);
    return [];
  }
}

async function fetchArtisans(config: any) {
  try {
    const limit = config?.limit || 8;

    // If manually curated artisan IDs are provided
    if (config?.artisanIds?.length) {
      const portfolios = await PortfolioModel.find({
        artisan: { $in: config.artisanIds },
        isPublic: true,
      })
        .populate(
          "artisan",
          "firstName lastName artisanMetadata profile.avatar status roles",
        )
        .limit(limit)
        .lean();

      return portfolios
        .filter((p: any) => p.artisan?.status === "ACTIVE")
        .map((p: any, idx: number) => ({
          _id: p._id,
          slug: p.slug,
          displayName:
            p.artisan?.artisanMetadata?.displayName ||
            `${p.artisan?.firstName} ${p.artisan?.lastName}`,
          firstName: p.artisan?.firstName,
          lastName: p.artisan?.lastName,
          headline: p.artisan?.artisanMetadata?.headline,
          avatar: p.artisan?.profile?.avatar,
          categories:
            p.artisan?.artisanMetadata?.craftsmanshipCategories || [],
          yearsOfExperience: p.artisan?.artisanMetadata?.yearsOfExperience,
          isCustomOrderAvailable:
            p.artisan?.artisanMetadata?.isCustomOrderAvailable || false,
          averageRating: p.averageRating || 0,
          reviewCount: p.reviewCount || 0,
          heroImage: {
            url: resolveArtisanCover(
              p.heroImage?.url,
              p.artisan?.artisanMetadata?.craftsmanshipCategories?.[0],
              `${p.artisan?.firstName} ${p.artisan?.lastName} ${p.artisan?.artisanMetadata?.displayName || ""}`,
              idx,
            ),
            alt: p.heroImage?.alt || p.artisan?.artisanMetadata?.displayName,
          },
        }));
    }

    // Query-based: top rated artisans
    const pipeline: any[] = [
      { $match: { isPublic: true } },
      {
        $lookup: {
          from: "users",
          localField: "artisan",
          foreignField: "_id",
          as: "artisanData",
        },
      },
      { $unwind: "$artisanData" },
      {
        $match: {
          "artisanData.status": "ACTIVE",
          "artisanData.roles": { $in: ["ARTISAN"] },
        },
      },
    ];

    // Add category filter if specified
    if (config?.categoryFilter) {
      const cats = Array.isArray(config.categoryFilter)
        ? config.categoryFilter
        : [config.categoryFilter];
      if (cats.length > 0) {
        pipeline.push({
          $match: {
            "artisanData.artisanMetadata.craftsmanshipCategories": { $in: cats },
          },
        });
      }
    }

    let sort: any = { averageRating: -1, reviewCount: -1 };
    switch (config?.queryFilter) {
      case "top_rated":
        sort = { averageRating: -1, reviewCount: -1 };
        break;
      case "newest":
        sort = { createdAt: -1 };
        break;
      case "most_reviews":
        sort = { reviewCount: -1 };
        break;
    }

    pipeline.push(
      { $sort: sort },
      { $limit: limit },
      {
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
                $concat: [
                  "$artisanData.firstName",
                  " ",
                  "$artisanData.lastName",
                ],
              },
            ],
          },
          firstName: "$artisanData.firstName",
          lastName: "$artisanData.lastName",
          headline: "$artisanData.artisanMetadata.headline",
          avatar: "$artisanData.profile.avatar",
          categories: {
            $ifNull: [
              "$artisanData.artisanMetadata.craftsmanshipCategories",
              [],
            ],
          },
          yearsOfExperience:
            "$artisanData.artisanMetadata.yearsOfExperience",
          isCustomOrderAvailable: {
            $ifNull: [
              "$artisanData.artisanMetadata.isCustomOrderAvailable",
              false,
            ],
          },
        },
      },
    );

    const rawArtisans = await PortfolioModel.aggregate(pipeline);
    return rawArtisans.map((a: any, idx: number) => ({
      ...a,
      heroImage: {
        url: resolveArtisanCover(
          a.heroImage?.url,
          a.categories?.[0],
          `${a.firstName} ${a.lastName} ${a.displayName}`,
          idx,
        ),
        alt: a.heroImage?.alt || a.displayName,
      },
    }));
  } catch (error) {
    console.error("fetchArtisans error:", error);
    return [];
  }
}

async function fetchArtisanStory(config: any) {
  try {
    if (!config?.artisanId) return null;

    const user = await UserModel.findById(config.artisanId)
      .select("firstName lastName artisanMetadata profile")
      .lean();

    if (!user) return null;

    const portfolio = await PortfolioModel.findOne({
      artisan: config.artisanId,
      isPublic: true,
    })
      .select("slug heroImage averageRating reviewCount bio")
      .lean();

    return {
      artisan: user,
      portfolio,
    };
  } catch (error) {
    console.error("fetchArtisanStory error:", error);
    return null;
  }
}
