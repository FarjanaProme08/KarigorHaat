import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { errorResponse, successResponse, requireArtisan } from "@/lib/api-utils";
import type { PortfolioStats } from "@/types/api";

export async function GET(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const portfolio = await Portfolio.findOne({ artisan: session.user.id }).lean();
        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        const [totalWorks, publishedWorks] = await Promise.all([
            PortfolioWork.countDocuments({ portfolio: portfolio._id }),
            PortfolioWork.countDocuments({ portfolio: portfolio._id, isPublished: true }),
        ]);

        const stats: PortfolioStats = {
            totalWorks,
            publishedWorks,
            totalViews: portfolio.viewCount || 0,
            totalClicks: portfolio.clickCount || 0,
            averageRating: portfolio.averageRating || 0,
            totalReviews: portfolio.reviewCount || 0,
        };

        return successResponse(stats);
    } catch (error: any) {
        console.error("Analytics fetch error:", error);
        return errorResponse(error.message || "Failed to fetch analytics", 500);
    }
}
