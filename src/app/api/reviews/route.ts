import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ReviewModel as Review } from "@/model/Review";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { UserModel } from "@/model/User";
import { ProductModel } from "@/model/Product";
import { OrderModel } from "@/model/Order";
import { errorResponse, successResponse, requireAuth } from "@/lib/api-utils";
import { CreateReviewSchema } from "@/lib/validation";
import { portfolioCache } from "@/lib/cache-utils";

// GET reviews
export async function GET(request: NextRequest) {
  try {
    await dbConnect();

    const searchParams = request.nextUrl.searchParams;
    const subjectId = searchParams.get("subjectId");
    const subjectType = searchParams.get("subjectType");
    const rating = searchParams.get("rating");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const action = searchParams.get("action");

    if (action === "check-eligibility") {
      const session = await requireAuth(request);
      if (!subjectId || subjectType !== "ARTISAN") {
        return errorResponse("subjectId and subjectType=ARTISAN are required", 400);
      }

      // Check if user has a delivered order with this artisan
      const deliveredOrder = await OrderModel.findOne({
        buyerId: session.user.id,
        "items.artisanId": subjectId,
        status: "DELIVERED",
      });

      return successResponse({
        eligible: !!deliveredOrder,
        reason: deliveredOrder ? null : "You can only review artisans you have purchased from and received products from.",
      });
    }

    if (!subjectId || !subjectType) {
      return errorResponse("subjectId and subjectType are required", 400);
    }

    const query: any = { subjectId, subjectType };
    if (rating && rating !== "all") {
      query.rating = Number(rating);
    }

    // Only show public reviews
    query.isPublic = true;

    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("reviewerId", "firstName lastName avatar"),
      Review.countDocuments(query),
    ]);

    return successResponse({
      reviews,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    console.error("Fetch reviews error:", error);
    return errorResponse("Failed to fetch reviews", 500);
  }
}

// POST create review
export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    await dbConnect();

    const body = await request.json();
    const validated = CreateReviewSchema.parse(body);
    const { subjectId, subjectType } = validated;

    if (subjectType === "ARTISAN") {
      const artisan = await UserModel.findById(subjectId);
      if (!artisan || !artisan.roles.includes("ARTISAN")) {
        return errorResponse("Artisan not found", 404);
      }

      // ── Verify Purchase for Artisan Review ──
      const deliveredOrder = await OrderModel.findOne({
        buyerId: session.user.id,
        "items.artisanId": subjectId,
        status: "DELIVERED",
      });

      if (!deliveredOrder) {
        return errorResponse(
          "You must have a delivered order from this artisan to leave a review.",
          403
        );
      }
    } else if (subjectType === "PRODUCT") {
      const product = await ProductModel.findById(subjectId);
      if (!product) {
        return errorResponse("Product not found", 404);
      }
    }

    // Check if user already reviewed this subject
    const existingReviewQuery: any = {
      subjectId,
      subjectType,
      reviewerId: session.user.id,
    };

    if (validated.orderId) {
      existingReviewQuery.orderId = validated.orderId;
    }

    const existingReview = await Review.findOne(existingReviewQuery);

    if (existingReview) {
      return errorResponse("You have already reviewed this item", 400);
    }

    // Create review
    const review = await Review.create({
      subjectId,
      subjectType,
      reviewerId: session.user.id,
      orderId: validated.orderId,
      rating: validated.rating,
      title: validated.title,
      comment: validated.comment,
      isPublic: true,
    });

    // Update statistics
    if (subjectType === "ARTISAN") {
      await updatePortfolioRating(subjectId);
    } else if (subjectType === "PRODUCT") {
      await updateProductRating(subjectId);
    }

    return successResponse(review, "Review submitted successfully", 201);
  } catch (error: any) {
    console.error("Review creation error:", error);
    if (error.name === "ZodError") {
      return errorResponse("Validation error", 400, error.errors);
    }
    return errorResponse(error.message || "Failed to submit review", 500);
  }
}

// Helper function to update portfolio rating
async function updatePortfolioRating(artisanId: string) {
  const reviews = await Review.find({
    subjectId: artisanId,
    subjectType: "ARTISAN",
    isPublic: true,
  }).select("rating");

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  // Calculate rating distribution
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  reviews.forEach((r) => {
    const rating = Math.round(r.rating) as 1 | 2 | 3 | 4 | 5;
    if (rating >= 1 && rating <= 5) {
      ratingDistribution[rating]++;
    }
  });

  // Update portfolio
  const portfolio = await Portfolio.findOne({ artisan: artisanId });
  if (portfolio) {
    portfolio.averageRating = averageRating;
    portfolio.reviewCount = totalReviews;
    portfolio.ratingDistribution = ratingDistribution;
    await portfolio.save();

    // Clear cache
    portfolioCache.delete(`portfolio:${portfolio.slug}`);
  }

  // Update artisan metadata
  await UserModel.findByIdAndUpdate(artisanId, {
    "artisanMetadata.averageRating": averageRating,
    "artisanMetadata.reviewCount": totalReviews,
  });
}

// Helper function to update product rating
async function updateProductRating(productId: string) {
  const reviews = await Review.find({
    subjectId: productId,
    subjectType: "PRODUCT",
    isPublic: true,
  }).select("rating");

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
      : 0;

  await ProductModel.findByIdAndUpdate(productId, {
    averageRating,
    reviewCount: totalReviews,
  });
}
