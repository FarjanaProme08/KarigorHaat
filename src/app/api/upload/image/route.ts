
import { NextRequest } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import {
    uploadToCloudinary,
    generateImageVariants,
    CloudinaryUploadResult,
} from "@/lib/cloudinary";
import type { ImageAsset } from "@/model/shared";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

export async function POST(request: NextRequest) {
    try {
        await requireAuth(request);

        const formData = await request.formData();
        const file = formData.get("file") as File;
        const folder = (formData.get("folder") as string) || "portfolios";
        const alt = (formData.get("alt") as string) || "";

        if (!file) {
            return errorResponse("No file provided", 400);
        }

        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
            return errorResponse(
                "Invalid file type. Only JPEG, PNG, and WebP are allowed",
                400
            );
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            return errorResponse("File size exceeds 10MB limit", 400);
        }

        // Upload to Cloudinary
        const result = await uploadToCloudinary(file, { folder });

        // Generate variants
        const variants = generateImageVariants(result.public_id);

        const imageAsset: ImageAsset = {
            url: variants.original,
            thumbnailUrl: variants.thumbnail,
            mediumUrl: variants.medium,
            publicId: result.public_id,
            alt,
            width: result.width,
            height: result.height,
        };

        return successResponse(imageAsset, "Image uploaded successfully");
    } catch (error: any) {
        console.error("Image upload error:", error);
        return errorResponse(error.message || "Failed to upload image", 500);
    }
}
