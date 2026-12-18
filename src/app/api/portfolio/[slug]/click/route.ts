// app/api/portfolio/[slug]/click/route.ts
import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { errorResponse, successResponse } from "@/lib/api-utils";

export async function POST(
    request: NextRequest,
    props: { params: Promise<{ slug: string }> }
) {
    const params = await props.params;
    try {
        await dbConnect();

        const portfolio = await Portfolio.findOneAndUpdate(
            { slug: params.slug },
            { $inc: { clickCount: 1 } },
            { new: true }
        );

        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        return successResponse({ clickCount: portfolio.clickCount });
    } catch (error) {
        console.error("Click tracking error:", error);
        return errorResponse("Failed to track click", 500, error);
    }
}
