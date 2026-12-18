import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import {
    errorResponse,
    successResponse,
    requireAuth,
} from "@/lib/api-utils";

// POST /api/user/role/add-buyer - Add BUYER role to authenticated user
export async function POST(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const user = await UserModel.findById(session.user.id);

        if (!user) {
            return errorResponse("User not found", 404);
        }

        // Check if user already has BUYER role
        if (user.roles.includes("BUYER")) {
            return errorResponse("User already has BUYER role", 400);
        }

        // Add BUYER role
        user.roles.push("BUYER");
        await user.save();

        return successResponse(
            { roles: user.roles },
            "BUYER role added successfully. Please refresh your session."
        );
    } catch (error: any) {
        console.error("Add buyer role error:", error);
        return errorResponse(error.message || "Failed to add buyer role", 500);
    }
}
