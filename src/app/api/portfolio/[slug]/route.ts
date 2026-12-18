// app/api/portfolio/[slug]/route.ts
import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { ReviewModel as Review } from "@/model/Review";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { portfolioCache } from "@/lib/cache-utils";

interface PortfolioData {
    portfolio: any;
    artisan: any;
    recentWorks: any[];
    stats: {
        totalWorks: number;
        averageRating: number;
        reviewCount: number;
    };
}

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ slug: string }> }
) {
    const params = await props.params;
    try {
        await dbConnect();

        const { slug } = params;
        const cacheKey = `portfolio:${slug}`;

        // Check cache first
        const cached = portfolioCache.get<PortfolioData>(cacheKey);
        if (cached) {
            return successResponse(cached);
        }

        // Find portfolio
        const portfolio = await Portfolio.findOne({ slug, isPublic: true }).lean();

        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        // Get artisan details
        const artisan = await UserModel.findById(portfolio.artisan)
            .select("firstName lastName profile.avatar artisanMetadata")
            .lean();

        if (!artisan) {
            return errorResponse("Artisan not found", 404);
        }

        // Get recent published works (limit 12 for initial load)
        const recentWorks = await PortfolioWork.find({
            portfolio: portfolio._id,
            isPublished: true,
        })
            .sort({ displayOrder: 1, createdAt: -1 })
            .limit(12)
            .lean();

        // Get total work count
        const totalWorks = await PortfolioWork.countDocuments({
            portfolio: portfolio._id,
            isPublished: true,
        });

        const data: PortfolioData = {
            portfolio,
            artisan,
            recentWorks,
            stats: {
                totalWorks,
                averageRating: portfolio.averageRating || 0,
                reviewCount: portfolio.reviewCount || 0,
            },
        };

        // Cache for 5 minutes
        portfolioCache.set(cacheKey, data, 300000);

        // Increment view count asynchronously (don't wait)
        Portfolio.findByIdAndUpdate(portfolio._id, {
            $inc: { viewCount: 1, uniqueViewCount: 1 },
        }).exec();

        return successResponse(data);
    } catch (error) {
        console.error("Portfolio fetch error:", error);
        return errorResponse("Failed to fetch portfolio", 500, error);
    }
}