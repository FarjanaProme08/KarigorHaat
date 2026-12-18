import { NextRequest } from "next/server";
import { requireRole, errorResponse, successResponse } from "@/lib/api-utils";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { UpdateArtisanMetadataSchema } from "@/lib/validation";
import { z } from "zod";

/**
 * PATCH /api/profile/artisan
 * Updates artisan-specific metadata
 * Requires ARTISAN role
 */
export async function PATCH(request: NextRequest) {
    try {
        // Require ARTISAN role
        const session = await requireRole(request, ["ARTISAN"]);
        await dbConnect();

        const body = await request.json();
        const validatedData = UpdateArtisanMetadataSchema.parse(body);

        const user = await UserModel.findById(session.user.id);

        if (!user) {
            return errorResponse("User not found", 404);
        }

        // Verify user has ARTISAN role
        if (!user.roles.includes("ARTISAN")) {
            return errorResponse("User is not an artisan", 403);
        }

        // Initialize artisan metadata if it doesn't exist
        if (!user.artisanMetadata) {
            user.artisanMetadata = {
                craftsmanshipCategories: [],
                isCustomOrderAvailable: false,
                availabilityStatus: "AVAILABLE",
            };
        }

        // Update artisan metadata fields
        if (validatedData.displayName !== undefined) {
            user.artisanMetadata.displayName = validatedData.displayName;
        }
        if (validatedData.headline !== undefined) {
            user.artisanMetadata.headline = validatedData.headline;
        }
        if (validatedData.craftsmanshipCategories !== undefined) {
            user.artisanMetadata.craftsmanshipCategories = validatedData.craftsmanshipCategories;
        }
        if (validatedData.yearsOfExperience !== undefined) {
            user.artisanMetadata.yearsOfExperience = validatedData.yearsOfExperience;
        }
        if (validatedData.isCustomOrderAvailable !== undefined) {
            user.artisanMetadata.isCustomOrderAvailable = validatedData.isCustomOrderAvailable;
        }
        if (validatedData.customOrderMinBudget !== undefined) {
            user.artisanMetadata.customOrderMinBudget = validatedData.customOrderMinBudget;
        }
        if (validatedData.availabilityStatus !== undefined) {
            user.artisanMetadata.availabilityStatus = validatedData.availabilityStatus;
        }
        if (validatedData.availableFrom !== undefined) {
            user.artisanMetadata.availableFrom = validatedData.availableFrom ? new Date(validatedData.availableFrom) : undefined;
        }

        await user.save();

        return successResponse(
            {
                artisanMetadata: user.artisanMetadata,
            },
            "Artisan profile updated successfully"
        );
    } catch (error: any) {
        console.error("Artisan profile update error:", error);

        if (error instanceof z.ZodError) {
            return errorResponse(error, 400);
        }

        return errorResponse(error.message || "Failed to update artisan profile", 500);
    }
}
