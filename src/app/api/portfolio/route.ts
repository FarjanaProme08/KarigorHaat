import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { UserModel } from "@/model/User";
import {
    errorResponse,
    successResponse,
    requireArtisan,
} from "@/lib/api-utils";
import { UpdatePortfolioSchema } from "@/lib/validation";
import { generateSlug, generateUniqueSlug } from "../../../lib/slug-utils";
import { portfolioCache } from "@/lib/cache-utils";

// GET artisan's own portfolio
export async function GET(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const portfolio = await Portfolio.findOne({
            artisan: session.user.id,
        }).populate("artisan", "firstName lastName artisanMetadata").lean();

        if (!portfolio) {
            // Create default portfolio if doesn't exist
            const user = await UserModel.findById(session.user.id);
            const baseSlug = generateSlug(
                `${user.firstName}-${user.lastName}-${user.artisanMetadata?.displayName || ""}`
            );

            const uniqueSlug = await generateUniqueSlug(baseSlug, async (slug) => {
                const exists = await Portfolio.findOne({ slug });
                return !!exists;
            });

            const newPortfolio = await Portfolio.create({
                artisan: session.user.id,
                slug: uniqueSlug,
                bio: { en: "", bn: "" },
                isPublic: true, // Changed to true so portfolios are publicly visible by default
            });

            // Update user with portfolio reference
            await UserModel.findByIdAndUpdate(session.user.id, {
                "artisanMetadata.portfolioId": newPortfolio._id,
            });

            return successResponse(newPortfolio, "Portfolio created", 201);
        }

        return successResponse(portfolio);
    } catch (error: any) {
        console.error("Portfolio fetch error:", error);
        return errorResponse(error.message || "Failed to fetch portfolio", 500);
    }
}

// PATCH update portfolio settings
export async function PATCH(request: NextRequest) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const body = await request.json();
        const validated = UpdatePortfolioSchema.parse(body);

        const portfolio = await Portfolio.findOne({ artisan: session.user.id });

        if (!portfolio) {
            return errorResponse("Portfolio not found", 404);
        }

        // Check slug uniqueness if changing
        if (validated.slug && validated.slug !== portfolio.slug) {
            const existing = await Portfolio.findOne({ slug: validated.slug });
            if (existing) {
                return errorResponse("Slug already taken", 400);
            }
        }

        // Update fields
        if (validated.bio) {
            portfolio.bio = {
                en: validated.bio.en ?? portfolio.bio?.en ?? "",
                bn: validated.bio.bn ?? portfolio.bio?.bn,
            };
        }
        if (validated.slug) portfolio.slug = validated.slug;
        if (validated.isPublic !== undefined) portfolio.isPublic = validated.isPublic;
        if (validated.heroImage) portfolio.heroImage = validated.heroImage;
        if (validated.metaTitle) portfolio.metaTitle = validated.metaTitle;
        if (validated.metaDescription) portfolio.metaDescription = validated.metaDescription;

        await portfolio.save();

        // Update User metadata if provided
        if (validated.headline !== undefined || validated.craftsmanshipCategories !== undefined) {
            const updateData: any = {};
            if (validated.headline !== undefined) {
                updateData["artisanMetadata.headline"] = validated.headline;
            }
            if (validated.craftsmanshipCategories !== undefined) {
                updateData["artisanMetadata.craftsmanshipCategories"] = validated.craftsmanshipCategories;
            }

            await UserModel.findByIdAndUpdate(session.user.id, { $set: updateData });
        }

        // Clear cache
        portfolioCache.delete(`portfolio:${portfolio.slug}`);

        return successResponse(portfolio, "Portfolio updated successfully");
    } catch (error: any) {
        console.error("Portfolio update error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to update portfolio", 500);
    }
}