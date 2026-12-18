import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel } from "@/model/Portfolio";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

/**
 * GET /api/admin/portfolios
 * List all portfolios with artisan information
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const isPublic = searchParams.get("isPublic");
    const sort = searchParams.get("sort") || "newest";
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};

    if (isPublic === "true") {
      query.isPublic = true;
    } else if (isPublic === "false") {
      query.isPublic = false;
    }

    // Sort options
    let sortObj: any = {};
    switch (sort) {
      case "oldest":
        sortObj = { createdAt: 1 };
        break;
      case "rating":
        sortObj = { averageRating: -1 };
        break;
      case "views":
        sortObj = { viewCount: -1 };
        break;
      case "newest":
      default:
        sortObj = { createdAt: -1 };
        break;
    }

    // If search, we need to aggregate with user lookup
    let portfolios;
    let total;

    if (search) {
      const searchRegex = new RegExp(search, "i");

      const aggPipeline: any[] = [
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
            ...query,
            $or: [
              { title: searchRegex },
              { slug: searchRegex },
              { "artisanData.firstName": searchRegex },
              { "artisanData.lastName": searchRegex },
              { "artisanData.artisanMetadata.displayName": searchRegex },
            ],
          },
        },
      ];

      // Get total
      const countPipeline = [...aggPipeline, { $count: "total" }];
      const countResult = await PortfolioModel.aggregate(countPipeline);
      total = countResult[0]?.total || 0;

      // Get data
      portfolios = await PortfolioModel.aggregate([
        ...aggPipeline,
        { $sort: sortObj },
        { $skip: skip },
        { $limit: limit },
        {
          $project: {
            _id: 1,
            title: 1,
            slug: 1,
            isPublic: 1,
            averageRating: 1,
            reviewCount: 1,
            viewCount: 1,
            clickCount: 1,
            heroImage: 1,
            createdAt: 1,
            "artisanData._id": 1,
            "artisanData.firstName": 1,
            "artisanData.lastName": 1,
            "artisanData.artisanMetadata.displayName": 1,
            "artisanData.profile.avatar": 1,
          },
        },
      ]);
    } else {
      total = await PortfolioModel.countDocuments(query);

      portfolios = await PortfolioModel.find(query)
        .populate(
          "artisan",
          "firstName lastName profile.avatar artisanMetadata.displayName"
        )
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean();
    }

    // Get counts
    const publicCount = await PortfolioModel.countDocuments({ isPublic: true });
    const privateCount = await PortfolioModel.countDocuments({
      isPublic: false,
    });

    return successResponse({
      portfolios: portfolios.map((p: any) => {
        const artisan = p.artisanData || p.artisan;
        return {
          _id: p._id.toString(),
          title: p.title,
          slug: p.slug,
          isPublic: p.isPublic,
          averageRating: p.averageRating || 0,
          reviewCount: p.reviewCount || 0,
          viewCount: p.viewCount || 0,
          clickCount: p.clickCount || 0,
          heroImage: p.heroImage,
          createdAt: p.createdAt,
          artisan: {
            _id: artisan?._id?.toString(),
            firstName: artisan?.firstName,
            lastName: artisan?.lastName,
            displayName: artisan?.artisanMetadata?.displayName,
            avatar: artisan?.profile?.avatar,
          },
        };
      }),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      counts: {
        public: publicCount,
        private: privateCount,
        total: publicCount + privateCount,
      },
    });
  } catch (error: any) {
    console.error("Admin portfolios list error:", error);
    return errorResponse(error.message || "Failed to fetch portfolios", 500);
  }
}

/**
 * PATCH /api/admin/portfolios
 * Toggle portfolio visibility
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const body = await request.json();
    const { portfolioId, action, value } = body;

    if (!portfolioId) {
      return errorResponse("Portfolio ID is required", 400);
    }

    const portfolio = await PortfolioModel.findById(portfolioId);
    if (!portfolio) {
      return errorResponse("Portfolio not found", 404);
    }

    switch (action) {
      case "toggleVisibility":
        portfolio.isPublic = !portfolio.isPublic;
        break;

      case "setVisibility":
        portfolio.isPublic = value === true;
        break;

      default:
        return errorResponse("Invalid action", 400);
    }

    await portfolio.save();

    return successResponse(
      {
        portfolioId: portfolio._id.toString(),
        isPublic: portfolio.isPublic,
      },
      `Portfolio is now ${portfolio.isPublic ? "public" : "private"}`
    );
  } catch (error: any) {
    console.error("Admin portfolio update error:", error);
    return errorResponse(error.message || "Failed to update portfolio", 500);
  }
}
