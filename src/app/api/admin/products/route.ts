import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ProductModel } from "@/model/Product";
import { errorResponse, successResponse } from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { FilterQuery } from "mongoose";

/**
 * GET /api/admin/products
 * Fetch products with filtering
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
        const status = searchParams.get("status");
        const search = searchParams.get("search");

        const query: FilterQuery<any> = { isDeleted: false };

        if (status && status !== "all") {
            query.status = status;
        }

        if (search) {
            query.$or = [
                { title: { $regex: search, $options: "i" } },
                { category: { $regex: search, $options: "i" } },
            ];
        }

        const skip = (page - 1) * limit;

        const products = await ProductModel.find(query)
            .populate("artisan", "firstName lastName email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const total = await ProductModel.countDocuments(query);

        return successResponse({
            products,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit),
            },
        });
    } catch (error: any) {
        console.error("Fetch products error:", error);
        return errorResponse(error.message || "Failed to fetch products", 500);
    }
}

/**
 * PATCH /api/admin/products
 * Update product status
 */
export async function PATCH(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);
        if (!session || session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        const body = await request.json();
        const { productId, action } = body;

        if (!productId || !action) {
            return errorResponse("Missing required fields", 400);
        }

        await dbConnect();

        let update: any = {};

        switch (action) {
            case "activate":
                update.status = "ACTIVE";
                break;
            case "deactivate":
                update.status = "INACTIVE";
                break;
            case "archive":
                update.status = "ARCHIVED";
                break;
            default:
                return errorResponse("Invalid action", 400);
        }

        const product = await ProductModel.findByIdAndUpdate(productId, update, {
            new: true,
        }).populate("artisan", "firstName lastName");

        if (!product) {
            return errorResponse("Product not found", 404);
        }

        return successResponse({
            product,
            message: "Product updated successfully",
        });
    } catch (error: any) {
        console.error("Update product error:", error);
        return errorResponse(error.message || "Failed to update product", 500);
    }
}
