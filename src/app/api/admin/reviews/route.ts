import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ReviewModel } from "@/model/Review";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/reviews
 * Fetch reviews with filtering
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        await dbConnect();

        const { searchParams } = new URL(request.url);
        const page = parseInt(searchParams.get("page") || "1");
        const limit = parseInt(searchParams.get("limit") || "10");
        const rating = searchParams.get("rating");
        const subjectType = searchParams.get("subjectType");
        const isPublic = searchParams.get("isPublic");

        const query: FilterQuery<any> = {};

        if (rating && rating !== "all") {
            query.rating = parseInt(rating);
        }

        if (subjectType && subjectType !== "all") {
            query.subjectType = subjectType;
        }

        if (isPublic && isPublic !== "all") {
            query.isPublic = isPublic === "true";
        }

        const skip = (page - 1) * limit;

        const reviews = await ReviewModel.find(query)
            .populate("reviewerId", "firstName lastName email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        // Manual population for subjectId based on subjectType
        const populatedReviews = await Promise.all(reviews.map(async (review) => {
            if (review.subjectId) {
                if (review.subjectType === 'PRODUCT') {
                    const product = await dbConnect().then(() => 
                        import("@/model/Product").then(m => m.ProductModel.findById(review.subjectId).select("title").lean())
                    );
                    return { ...review, subjectId: product || { title: "Deleted Product" } };
                } else if (review.subjectType === 'ARTISAN') {
                    const artisan = await dbConnect().then(() => 
                        import("@/model/User").then(m => m.UserModel.findById(review.subjectId).select("firstName lastName").lean())
                    );
                    if (artisan) {
                        return { ...review, subjectId: { name: `${(artisan as any).firstName} ${(artisan as any).lastName}` } };
                    }
                    return { ...review, subjectId: { name: "Deleted Artisan" } };
                }
            }
            return review;
        }));

        const total = await ReviewModel.countDocuments(query);

        return successResponse({
            reviews: populatedReviews,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Fetch reviews error:", error);
        return errorResponse(error.message || "Failed to fetch reviews", 500);
    }
}

/**
 * PATCH /api/admin/reviews
 * Toggle visibility of a review
 */
export async function PATCH(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const body = await request.json();
        const { id, isPublic } = body;

        if (!id) {
            return errorResponse("Missing review ID", 400);
        }

        await dbConnect();

        const review = await ReviewModel.findByIdAndUpdate(
            id,
            { isPublic },
            { new: true }
        );

        if (!review) {
            return errorResponse("Review not found", 404);
        }

        return successResponse({
            message: `Review ${isPublic ? "published" : "hidden"} successfully`,
            review
        });
    } catch (error: any) {
        console.error("Update review error:", error);
        return errorResponse(error.message || "Failed to update review", 500);
    }
}

/**
 * DELETE /api/admin/reviews
 * Permanent delete of a review
 */
export async function DELETE(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const { searchParams } = new URL(request.url);
        const reviewId = searchParams.get("id");

        if (!reviewId) {
            return errorResponse("Missing review ID", 400);
        }

        await dbConnect();

        const review = await ReviewModel.findByIdAndDelete(reviewId);

        if (!review) {
            return errorResponse("Review not found", 404);
        }

        return successResponse({
            message: "Review deleted permanently",
        });
    } catch (error: any) {
        console.error("Delete review error:", error);
        return errorResponse(error.message || "Failed to delete review", 500);
    }
}
