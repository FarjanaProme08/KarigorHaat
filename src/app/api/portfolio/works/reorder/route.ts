import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { errorResponse, successResponse, requireArtisan } from "@/lib/api-utils";
import { ReorderWorksSchema } from "@/lib/validation";
import { portfolioCache } from "@/lib/cache-utils";

export async function POST(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const body = await request.json();
        const { workIds } = ReorderWorksSchema.parse(body);

        const portfolio = await Portfolio.findOne({ artisan: session.user.id });
        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        // Update display order for each work
        const updatePromises = workIds.map((workId, index) =>
            PortfolioWork.updateOne(
                { _id: workId, portfolio: portfolio._id },
                { displayOrder: index }
            )
        );

        await Promise.all(updatePromises);

        // Clear cache
        portfolioCache.delete(`portfolio:${portfolio.slug}`);

        return successResponse({ success: true }, "Works reordered successfully");
    } catch (error: any) {
        console.error("Reorder error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to reorder works", 500);
    }
}
