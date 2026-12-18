import { NextRequest } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { v2 as cloudinary } from "cloudinary";

const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "image",
  "image/jpg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
  "application/pdf": "raw",
  "application/msword": "raw",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "raw",
  "text/plain": "raw",
};

/**
 * POST /api/upload/file
 * General-purpose file upload (images, PDFs, documents)
 * Returns a publicly accessible Cloudinary URL
 */
export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "uploads";

    if (!file) {
      return errorResponse("No file provided", 400);
    }

    // Validate file type
    const resourceType = ALLOWED_TYPES[file.type];
    if (!resourceType) {
      return errorResponse(
        "Invalid file type. Allowed: JPEG, PNG, WebP, GIF, PDF, DOC, DOCX, TXT",
        400,
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return errorResponse("File size exceeds 15MB limit", 400);
    }

    // For images, reuse the existing configured uploadToCloudinary helper
    if (resourceType === "image") {
      const result = await uploadToCloudinary(file, { folder });
      return successResponse(
        {
          url: result.secure_url,
          publicId: result.public_id,
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        },
        "File uploaded successfully",
      );
    }

    // For raw files (PDF, DOC, TXT), upload with resource_type: "raw"
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const result: any = await new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "raw",
          use_filename: true,
          unique_filename: true,
          access_mode: "public",
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        },
      );
      uploadStream.end(buffer);
    });

    return successResponse(
      {
        url: result.secure_url,
        publicId: result.public_id,
        filename: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      },
      "File uploaded successfully",
    );
  } catch (error: any) {
    console.error("File upload error:", error);
    return errorResponse(error.message || "Failed to upload file", 500);
  }
}
