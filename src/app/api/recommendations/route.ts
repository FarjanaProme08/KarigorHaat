import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { UserInteractionModel } from "@/model/UserInteraction";
import { ProductModel } from "@/model/Product";
import { errorResponse, successResponse } from "@/lib/api-utils";
import mongoose from "mongoose";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    await dbConnect();

    const sessionId = request.cookies.get("sampurna_session_id")?.value;
    const userId = session?.user?.id;

    // Build the query to find recent interactions for this user/session
    const query: any = {};
    if (userId) {
      query.userId = userId;
    } else if (sessionId) {
      query.sessionId = sessionId;
    } else {
      // If we have neither a user nor a session, return general trending products
      const trendingProducts = await getTrendingProducts();
      return successResponse(trendingProducts);
    }

    // Fetch the last 15 interactions
    const recentInteractions = await UserInteractionModel.find(query)
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    if (recentInteractions.length === 0) {
      // No history, return general trending
      const trendingProducts = await getTrendingProducts();
      return successResponse(trendingProducts);
    }

    // Extract categories and search terms they interacted with most
    const categoriesTally: Record<string, number> = {};
    const viewedProductIds = new Set<string>();

    recentInteractions.forEach((interaction: any) => {
      // Weigh actual product views heavier than just searches
      const weight = interaction.actionType === "VIEW_PRODUCT" ? 2 : 1;

      if (interaction.actionType === "VIEW_PRODUCT" && interaction.targetId) {
        viewedProductIds.add(interaction.targetId.toString());
      }

      if (interaction.metadata?.category) {
        const cat = interaction.metadata.category;
        categoriesTally[cat] = (categoriesTally[cat] || 0) + weight;
      }
    });

    // Sort categories by frequency
    const topCategories = Object.entries(categoriesTally)
      .sort(([, a], [, b]) => b - a)
      .map(([cat]) => cat)
      .slice(0, 3); // Top 3 categories

    // Query for products matching those categories, excluding ones they just viewed
    // This provides "Discover New" functionality rather than "View Again"
    const productQuery: any = {
      isDeleted: false,
      status: "ACTIVE",
      category: { $in: topCategories },
    };

    if (viewedProductIds.size > 0) {
      productQuery._id = {
        $nin: Array.from(viewedProductIds).map(
          (id) => new mongoose.Types.ObjectId(id),
        ),
      };
    }

    let recommendedProducts = await ProductModel.find(productQuery)
      .populate("artisan", "firstName lastName profile.avatar")
      .sort({ viewCount: -1 }) // Sort by popularity within those categories
      .limit(8)
      .lean<any[]>();

    // If we didn't find enough recommendations based on personalization, pad with trending
    if (recommendedProducts.length < 4) {
      const trending = await getTrendingProducts(
        8 - recommendedProducts.length,
      );

      // Filter out duplicates
      const recIds = new Set(
        recommendedProducts.map((p: any) => p._id.toString()),
      );
      const newTrending = trending.filter(
        (t: any) => !recIds.has(t._id.toString()),
      );

      recommendedProducts = [...recommendedProducts, ...newTrending];
    }

    return successResponse(recommendedProducts);
  } catch (error: any) {
    console.error("Recommendations API Error:", error);
    return errorResponse("Failed to fetch recommendations", 500);
  }
}

// Fallback logic for when there is no user history
async function getTrendingProducts(limit: number = 8) {
  return await ProductModel.find({ isDeleted: false, status: "ACTIVE" })
    .populate("artisan", "firstName lastName profile.avatar")
    .sort({ viewCount: -1, createdAt: -1 })
    .limit(limit)
    .lean();
}
