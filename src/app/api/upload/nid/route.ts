import { NextRequest, NextResponse } from "next/server";
import {
    uploadToCloudinary,
    generateImageVariants,
} from "@/lib/cloudinary";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB for NID images
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg", "application/pdf"];

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json(
                { message: "No file provided" },
                { status: 400 }
            );
        }

        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
            return NextResponse.json(
                { message: "Invalid file type. Only JPEG, PNG, WebP, and PDF are allowed" },
                { status: 400 }
            );
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            return NextResponse.json(
                { message: "File size exceeds 5MB limit" },
                { status: 400 }
            );
        }

        // Upload to Cloudinary with NID-specific folder
        const result = await uploadToCloudinary(file, {
            folder: "nid-documents",
        });

        // Generate variants
        const variants = generateImageVariants(result.public_id);

        return NextResponse.json({
            success: true,
            url: variants.original,
            publicId: result.public_id,
            thumbnailUrl: variants.thumbnail,
        });
    } catch (error: any) {
        console.error("NID upload error:", error);
        return NextResponse.json(
            { message: error.message || "Failed to upload NID image" },
            { status: 500 }
        );
    }
}
