import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import {
    errorResponse,
    successResponse,
    requireArtisan,
    parseQueryInt,
} from "@/lib/api-utils";
import { CreateWorkSchema } from "@/lib/validation";
import { portfolioCache } from "@/lib/cache-utils";

// GET artisan's works
export async function GET(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseQueryInt(searchParams.get("page"), 1, 1);
        const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);

        const portfolio = await Portfolio.findOne({ artisan: session.user.id });
        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        const skip = (page - 1) * limit;
        const [works, total] = await Promise.all([
            PortfolioWork.find({ portfolio: portfolio._id })
                .sort({ displayOrder: 1, createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            PortfolioWork.countDocuments({ portfolio: portfolio._id }),
        ]);

        return successResponse({
            items: works,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
                hasMore: page < Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Works fetch error:", error);
        return errorResponse(error.message || "Failed to fetch works", 500);
    }
}

// POST create new work
export async function POST(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const body = await request.json();
        const validated = CreateWorkSchema.parse(body);

        const portfolio = await Portfolio.findOne({ artisan: session.user.id });
        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        // Get max display order
        const maxOrderWork = await PortfolioWork.findOne({
            portfolio: portfolio._id,
        })
            .sort({ displayOrder: -1 })
            .select("displayOrder")
            .lean();

        const displayOrder = ((maxOrderWork as any)?.displayOrder || 0) + 1;

        const work = await PortfolioWork.create({
            portfolio: portfolio._id,
            artisan: session.user.id,
            ...validated,
            displayOrder,
        });

        // Clear cache
        portfolioCache.delete(`portfolio:${portfolio.slug}`);

        return successResponse(work, "Work created successfully", 201);
    } catch (error: any) {
        console.error("Work creation error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to create work", 500);
    }
}
