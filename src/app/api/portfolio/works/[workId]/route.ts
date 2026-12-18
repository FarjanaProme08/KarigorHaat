import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import {
    errorResponse,
    successResponse,
    requireArtisan,
    validateObjectId,
} from "@/lib/api-utils";
import { UpdateWorkSchema } from "@/lib/validation";
import { portfolioCache } from "@/lib/cache-utils";

// PATCH update work
export async function PATCH(
    request: NextRequest,
    props: { params: Promise<{ workId: string }> }
) {
    const params = await props.params;
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        if (!validateObjectId(params.workId)) {
            return errorResponse("Invalid work ID", 400);
        }

        const body = await request.json();
        const validated = UpdateWorkSchema.parse(body);

        const work = await PortfolioWork.findOne({
            _id: params.workId,
            artisan: session.user.id,
        });

        if (!work) {
            return errorResponse("Work not found", 404);
        }

        // Update fields
        Object.assign(work, validated);
        await work.save();

        // Clear cache
        const portfolio = await Portfolio.findById(work.portfolio);
        if (portfolio) {
            portfolioCache.delete(`portfolio:${portfolio.slug}`);
        }

        return successResponse(work, "Work updated successfully");
    } catch (error: any) {
        console.error("Work update error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to update work", 500);
    }
}

// DELETE work
export async function DELETE(
    request: NextRequest,
    props: { params: Promise<{ workId: string }> }
) {
    const params = await props.params;
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        if (!validateObjectId(params.workId)) {
            return errorResponse("Invalid work ID", 400);
        }

        const work = await PortfolioWork.findOneAndDelete({
            _id: params.workId,
            artisan: session.user.id,
        });

        if (!work) {
            return errorResponse("Work not found", 404);
        }

        // Clear cache
        const portfolio = await Portfolio.findById(work.portfolio);
        if (portfolio) {
            portfolioCache.delete(`portfolio:${portfolio.slug}`);
        }

        return successResponse({ deleted: true }, "Work deleted successfully");
    } catch (error: any) {
        console.error("Work deletion error:", error);
        return errorResponse(error.message || "Failed to delete work", 500);
    }
}
