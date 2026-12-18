// app/api/portfolio/[slug]/reviews/route.ts
import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { ReviewModel as Review } from "@/model/Review";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse, parseQueryInt } from "@/lib/api-utils";
import type { PaginatedResponse, ReviewsSummary } from "@/types/api";

export async function GET(
    request: NextRequest,
    props: { params: Promise<{ slug: string }> }
) {
    const params = await props.params;
    try {
        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseQueryInt(searchParams.get("page"), 1, 1);
        const limit = parseQueryInt(searchParams.get("limit"), 10, 1, 50);
        const sort = searchParams.get("sort") || "recent"; // recent, helpful, rating_high, rating_low
        const rating = searchParams.get("rating"); // Filter by specific rating
        const verified = searchParams.get("verified") === "true";

        // Find portfolio
        const portfolio = await Portfolio.findOne({
            slug: params.slug,
            isPublic: true,
        }).lean();

        if (!portfolio) {
            console.log(`[Reviews API] Portfolio not found for slug: ${params.slug}`);
            return errorResponse("Portfolio not found", 404);
        }

        console.log(`[Reviews API] Found portfolio for artisan: ${portfolio.artisan}`);

        // Build query
        const query: any = {
            subjectId: portfolio.artisan,
            subjectType: "ARTISAN",
            isPublic: true,
        };

        if (rating) {
            query.rating = parseInt(rating);
        }

        if (verified) {
            query.$or = [{ orderId: { $exists: true } }, { customOrderId: { $exists: true } }];
        }

        console.log(`[Reviews API] Querying reviews with:`, JSON.stringify(query));

        // Build sort
        let sortOptions: any = {};
        switch (sort) {
            case "helpful":
                sortOptions = { helpfulCount: -1, createdAt: -1 };
                break;
            case "rating_high":
                sortOptions = { rating: -1, createdAt: -1 };
                break;
            case "rating_low":
                sortOptions = { rating: 1, createdAt: -1 };
                break;
            case "recent":
            default:
                sortOptions = { createdAt: -1 };
        }

        // Execute query with pagination
        const skip = (page - 1) * limit;
        const [reviewsData, total] = await Promise.all([
            Review.find(query)
                .sort(sortOptions)
                .skip(skip)
                .limit(limit)
                .populate("reviewerId", "firstName lastName profile.avatar")
                .lean(),
            Review.countDocuments(query),
        ]);

        console.log(`[Reviews API] Found ${reviewsData.length} reviews out of ${total} total`);

        // Map reviews to match frontend expectation (reviewerId -> customer)
        const reviews = reviewsData.map((review: any) => ({
            ...review,
            customer: review.reviewerId,
            reviewerId: undefined, // Optional: remove the old field
            isVerifiedPurchase: !!(review.orderId || review.customOrderId),
        }));

        // Get summary (cached in portfolio)
        const summary: ReviewsSummary = {
            averageRating: portfolio.averageRating || 0,
            totalReviews: portfolio.reviewCount || 0,
            ratingDistribution: portfolio.ratingDistribution || {
                1: 0,
                2: 0,
                3: 0,
                4: 0,
                5: 0,
            },
            verifiedPurchaseCount: await Review.countDocuments({
                subjectId: portfolio.artisan,
                subjectType: "ARTISAN",
                isPublic: true,
                $or: [{ orderId: { $exists: true } }, { customOrderId: { $exists: true } }],
            }),
        };

        const totalPages = Math.ceil(total / limit);

        const response = {
            summary,
            reviews: {
                items: reviews,
                pagination: {
                    page,
                    limit,
                    total,
                    totalPages,
                    hasMore: page < totalPages,
                },
            },
        };

        return successResponse(response);
    } catch (error) {
        console.error("Reviews fetch error:", error);
        return errorResponse("Failed to fetch reviews", 500, error);
    }
}
