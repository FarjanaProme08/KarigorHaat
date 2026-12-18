// app/api/portfolio/[slug]/works/route.ts
import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";
import type { PaginatedResponse } from "@/types/api";

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ slug: string }> }
) {
    const params = await props.params;
    try {
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseQueryInt(searchParams.get("page"), 1, 1);
        const limit = parseQueryInt(searchParams.get("limit"), 12, 1, 50);
        const category = searchParams.get("category");
        const sort = searchParams.get("sort") || "displayOrder"; // displayOrder, newest, oldest

        // Find portfolio
        const portfolio = await Portfolio.findOne({
            slug: params.slug,
            isPublic: true,
        }).lean();

        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        // Build query
        const query: any = {
            portfolio: portfolio._id,
            isPublished: true,
        };

        if (category) {
            query.category = category;
        }

        // Build sort
        let sortOptions: any = {};
        switch (sort) {
            case "newest":
                sortOptions = { createdAt: -1 };
                break;
            case "oldest":
                sortOptions = { createdAt: 1 };
                break;
            case "displayOrder":
            default:
                sortOptions = { displayOrder: 1, createdAt: -1 };
        }

        // Execute query with pagination
        const skip = (page - 1) * limit;
        const [works, total] = await Promise.all([
            PortfolioWork.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .lean(),
            PortfolioWork.countDocuments(query),
        ]);

        const totalPages = Math.ceil(total / limit);

        const response: PaginatedResponse<any> = {
            items: works,
            pagination: {
                page,
                limit,
                total,
                totalPages,
                hasMore: page < totalPages,
            },
        };

        return successResponse(response);
    } catch (error) {
        console.error("Works fetch error:", error);
        return errorResponse("Failed to fetch works", 500, error);
    }
}
