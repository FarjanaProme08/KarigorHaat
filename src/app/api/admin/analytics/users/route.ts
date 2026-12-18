import { NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { errorResponse, successResponse } from "@/lib/api-utils";

function getDateFilter(range: string): Date | null {
    if (range === "all") return null;
    const now = new Date();
    if (range === "7d") {
        now.setDate(now.getDate() - 7);
    } else {
        now.setDate(now.getDate() - 30);
    }
    return now;
}

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session || session.user?.role !== "ADMIN") {
            return errorResponse("Unauthorized", 401);
        }

        await dbConnect();

        const range = request.nextUrl.searchParams.get("range") || "30d";
        const sinceDate = getDateFilter(range);

        // Base match: exclude deleted users
        const baseMatch: any = { status: { $ne: "DELETED" } };

        // 1. Total users count (always all-time for total)
        const totalUsers = await UserModel.countDocuments(baseMatch);

        // 2. Users by status
        const statusDistribution = await UserModel.aggregate([
            { $match: baseMatch },
            { $group: { _id: "$status", count: { $sum: 1 } } },
            { $project: { status: "$_id", count: 1, _id: 0 } },
            { $sort: { count: -1 } },
        ]);

        // 3. Users by role
        const roleDistribution = await UserModel.aggregate([
            { $match: baseMatch },
            { $unwind: "$roles" },
            { $group: { _id: "$roles", count: { $sum: 1 } } },
            { $project: { role: "$_id", count: 1, _id: 0 } },
            { $sort: { count: -1 } },
        ]);

        // 4. Users by KYC verification status
        const kycDistribution = await UserModel.aggregate([
            { $match: baseMatch },
            {
                $group: {
                    _id: {
                        $ifNull: ["$nidInfo.verificationStatus", "NONE"],
                    },
                    count: { $sum: 1 },
                },
            },
            { $project: { kycStatus: "$_id", count: 1, _id: 0 } },
            { $sort: { count: -1 } },
        ]);

        // 5. Registration trend — daily signups within the selected range
        const trendMatch: any = { ...baseMatch };
        if (sinceDate) {
            trendMatch.createdAt = { $gte: sinceDate };
        }

        const registrationTrend = await UserModel.aggregate([
            { $match: trendMatch },
            {
                $group: {
                    _id: {
                        $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
                    },
                    count: { $sum: 1 },
                },
            },
            { $project: { date: "$_id", count: 1, _id: 0 } },
            { $sort: { date: 1 } },
        ]);

        // 6. New signups count within range
        const newSignups = registrationTrend.reduce(
            (sum: number, day: any) => sum + day.count,
            0,
        );

        // 7. Verification stats (always all-time)
        const verifiedEmail = await UserModel.countDocuments({
            isEmailVerified: true,
            ...baseMatch,
        });
        const verifiedMobile = await UserModel.countDocuments({
            isMobileVerified: true,
            ...baseMatch,
        });

        return successResponse(
            {
                totalUsers,
                newSignups,
                statusDistribution,
                roleDistribution,
                kycDistribution,
                registrationTrend,
                verificationStats: {
                    emailVerified: verifiedEmail,
                    mobileVerified: verifiedMobile,
                },
            },
            "User analytics fetched successfully",
        );
    } catch (error: any) {
        console.error("Admin User Analytics API Error:", error);
        return errorResponse("Failed to fetch user analytics", 500);
    }
}
