import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OrderModel } from "@/model/Order";
import {
    errorResponse,
    successResponse,
    requireAuth,
    validateObjectId,
} from "@/lib/api-utils";

// GET /api/admin/users/[id] - Get comprehensive user details
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await requireAuth(request);

        // Authorization check
        if (session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        if (!validateObjectId(id)) {
            return errorResponse("Invalid user ID", 400);
        }

        await dbConnect();

        const user = await UserModel.findById(id).lean() as any;

        if (!user) {
            return errorResponse("User not found", 404);
        }

        // Fetch stats
        const totalOrders = await OrderModel.countDocuments({ buyerId: id });

        // Calculate total spend (if buyer) or earnings (if artisan)
        let totalSpend = 0;

        if (user.roles.includes("BUYER")) {
            const orders = await OrderModel.find({
                buyerId: id,
                paymentStatus: "PAID"
            }).select("totals.grandTotal");

            totalSpend = orders.reduce((sum, order) => sum + (order.totals?.grandTotal?.amount || 0), 0);
        }

        // Return sanitized but comprehensive user object
        const userDetails = {
            ...user,
            password: "", // Hide password
            stats: {
                totalOrders,
                totalSpend,
                // Add more stats as needed
            }
        };

        return successResponse({ user: userDetails });

    } catch (error: any) {
        console.error("User details fetch error:", error);
        return errorResponse(error.message || "Failed to fetch user details", 500);
    }
}

// PATCH /api/admin/users/[id] - Update user details (e.g. status, roles)
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const session = await requireAuth(request);

        if (session.user.role !== "ADMIN") {
            return errorResponse("Unauthorized", 403);
        }

        if (!validateObjectId(id)) {
            return errorResponse("Invalid user ID", 400);
        }

        const body = await request.json();
        const { status, roles, firstName, lastName, mobile } = body;

        await dbConnect();

        const updateData: any = {};
        if (status) updateData.status = status;
        if (roles) updateData.roles = roles;
        if (firstName) updateData.firstName = firstName;
        if (lastName) updateData.lastName = lastName;
        if (mobile) updateData.mobile = mobile;

        const updatedUser = await UserModel.findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true }
        ).select("-password").lean();

        if (!updatedUser) {
            return errorResponse("User not found", 404);
        }

        return successResponse({ user: updatedUser, message: "User updated successfully" });

    } catch (error: any) {
        console.error("User update error:", error);
        return errorResponse(error.message || "Failed to update user", 500);
    }
}
