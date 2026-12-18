import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ReviewModel } from "@/model/Review";
import { ProductModel } from "@/model/Product";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ARTISAN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const rating = searchParams.get("rating");
    const subjectType = searchParams.get("subjectType");

    const artisanId = session.user.id;

    // Find all products owned by artisan
    const products = await ProductModel.find({ artisan: artisanId })
      .select("_id")
      .lean();
    const productIds = products.map((p: any) => p._id);

    const query: any = { isPublic: true }; // Only show visible reviews

    let typeConditions: any[] = [];

    if (!subjectType || subjectType === "all") {
      typeConditions.push({ subjectType: "ARTISAN", subjectId: artisanId });
      if (productIds.length > 0) {
        typeConditions.push({
          subjectType: "PRODUCT",
          subjectId: { $in: productIds },
        });
      }
      query.$or = typeConditions;
    } else if (subjectType === "ARTISAN") {
      query.subjectType = "ARTISAN";
      query.subjectId = artisanId;
    } else if (subjectType === "PRODUCT") {
      query.subjectType = "PRODUCT";
      query.subjectId = { $in: productIds };
    }

    if (rating && rating !== "all") {
      query.rating = parseInt(rating);
    }

    const skip = (page - 1) * limit;

    const reviews = await ReviewModel.find(query)
      .populate("reviewerId", "firstName lastName email")
      .populate("subjectId", "title name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await ReviewModel.countDocuments(query);

    return successResponse({
      reviews,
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
