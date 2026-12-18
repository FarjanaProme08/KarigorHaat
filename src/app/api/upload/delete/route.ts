
import { NextRequest } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import { deleteFromCloudinary } from "@/lib/cloudinary";

export async function DELETE(request: NextRequest) {
    try {
        await requireAuth(request);

        const { publicId } = await request.json();

        if (!publicId) {
            return errorResponse("Public ID is required", 400);
        }

        await deleteFromCloudinary(publicId);

        return successResponse({ deleted: true }, "Image deleted successfully");
    } catch (error: any) {
        console.error("Image delete error:", error);
        return errorResponse(error.message || "Failed to delete image", 500);
    }
}
