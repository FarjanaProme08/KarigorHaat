import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { ProductModel } from "@/model/Product";
import { PortfolioModel } from "@/model/Portfolio";
import { attachActiveCouponsToProducts } from "@/lib/coupon-helpers";
import {
    errorResponse,
    successResponse,
    requireAuth,
    requireArtisan,
    validateObjectId,
} from "@/lib/api-utils";
import { UpdateProductSchema } from "@/lib/validation";

interface RouteParams {
    params: Promise<{ productId: string }>;
}

// GET /api/products/[productId] - Get single product details
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        await dbConnect();
        const { productId } = await params;

        if (!validateObjectId(productId)) {
            return errorResponse("Invalid product ID", 400);
        }

        const product = await ProductModel.findOne({ _id: productId, isDeleted: false })
            .populate("artisan", "firstName lastName artisanMetadata.displayName artisanMetadata.averageRating address")
            .lean() as any;

        if (!product) {
            return errorResponse("Product not found", 404);
        }

        // Check access: ACTIVE products are public, others require ownership
        if (product.status !== "ACTIVE") {
            const session = await getSession(request);
            if (!session?.user?.id || session.user.id !== product.artisan._id.toString()) {
                return errorResponse("Product not found", 404);
            }
        }

        // Fetch portfolio slug for artisan
        const portfolio = await PortfolioModel.findOne({ artisan: product.artisan._id })
            .select("slug")
            .lean() as { slug: string } | null;

        // Add portfolio slug to artisan object
        if (portfolio?.slug) {
            product.artisan.portfolioSlug = portfolio.slug;
        }

        const [enrichedProduct] = await attachActiveCouponsToProducts([product]);

        return successResponse(enrichedProduct);
    } catch (error: any) {
        console.error("Product fetch error:", error);
        return errorResponse(error.message || "Failed to fetch product", 500);
    }
}

// PATCH /api/products/[productId] - Update product (Artisan only, owns product)
export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const { productId } = await params;

        if (!validateObjectId(productId)) {
            return errorResponse("Invalid product ID", 400);
        }

        const body = await request.json();
        const validated = UpdateProductSchema.parse(body);

        // Find product and verify ownership
        const product = await ProductModel.findOne({
            _id: productId,
            isDeleted: false
        });

        if (!product) {
            return errorResponse("Product not found", 404);
        }

        if (product.artisan.toString() !== session.user.id) {
            return errorResponse("Forbidden: You can only update your own products", 403);
        }

        // Update product
        Object.assign(product, validated);
        await product.save();

        return successResponse(product, "Product updated successfully");
    } catch (error: any) {
        console.error("Product update error:", error);
        if (error.name === "ZodError") {
            return errorResponse("Validation error", 400, error.errors);
        }
        return errorResponse(error.message || "Failed to update product", 500);
    }
}

// DELETE /api/products/[productId] - Soft delete/archive product (Artisan only)
export async function DELETE(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const session = await requireArtisan(request);
        await dbConnect();

        const { productId } = await params;

        if (!validateObjectId(productId)) {
            return errorResponse("Invalid product ID", 400);
        }

        // Find product and verify ownership
        const product = await ProductModel.findOne({
            _id: productId,
            isDeleted: false
        });

        if (!product) {
            return errorResponse("Product not found", 404);
        }

        if (product.artisan.toString() !== session.user.id) {
            return errorResponse("Forbidden: You can only delete your own products", 403);
        }

        // If it's a draft, actually REMOVE it from the database (prevent waste)
        // Otherwise, just archive it
        if (product.status === "DRAFT") {
            await ProductModel.deleteOne({ _id: productId });
            return successResponse({ success: true }, "Draft deleted completely");
        } else {
            product.status = "ARCHIVED";
            await product.save();
            return successResponse({ success: true }, "Product archived successfully");
        }
    } catch (error: any) {
        console.error("Product delete error:", error);
        return errorResponse(error.message || "Failed to archive product", 500);
    }
}

// Helper to get session without throwing
async function getSession(request: NextRequest) {
    try {
        return await requireAuth(request);
    } catch {
        return null;
    }
}
