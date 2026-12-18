
import { NextRequest } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import {
    uploadMultipleImages,
    generateImageVariants,
} from "@/lib/cloudinary";
import type { ImageAsset } from "@/model/shared";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILES = 10;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];

export async function POST(request: NextRequest) {
    try {
        await requireAuth(request);

        const formData = await request.formData();
        const files: File[] = [];
        const folder = (formData.get("folder") as string) || "portfolios";

        // Extract all files
        for (const [key, value] of formData.entries()) {
            if (key.startsWith("file") && value instanceof File) {
                files.push(value);
            }
        }

        if (files.length === 0) {
            return errorResponse("No files provided", 400);
        }

        if (files.length > MAX_FILES) {
            return errorResponse(`Maximum ${MAX_FILES} files allowed`, 400);
        }

        // Validate all files
        for (const file of files) {
            if (!ALLOWED_TYPES.includes(file.type)) {
                return errorResponse(
                    `Invalid file type for ${file.name}. Only JPEG, PNG, and WebP are allowed`,
                    400
                );
            }

            if (file.size > MAX_FILE_SIZE) {
                return errorResponse(
                    `File ${file.name} exceeds 10MB limit`,
                    400
                );
            }
        }

        // Upload all files
        const results = await uploadMultipleImages(files, { folder });

        // Generate variants for all images
        const imageAssets: ImageAsset[] = results.map((result, index) => {
            const variants = generateImageVariants(result.public_id);
            return {
                url: variants.original,
                thumbnailUrl: variants.thumbnail,
                mediumUrl: variants.medium,
                publicId: result.public_id,
                alt: files[index].name.replace(/\.[^/.]+$/, ""),
                width: result.width,
                height: result.height,
            };
        });

        return successResponse(imageAssets, "Images uploaded successfully");
    } catch (error: any) {
        console.error("Multiple images upload error:", error);
        return errorResponse(error.message || "Failed to upload images", 500);
    }
}
