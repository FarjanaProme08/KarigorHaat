import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        if (!session?.user?.id) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        await dbConnect();

        const user = await UserModel.findById(session.user.id).select('nidInfo').lean();

        if (!user) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            );
        }

        const kycStatus = (user as any).nidInfo?.verificationStatus || "NONE";

        return NextResponse.json({
            kycStatus,
            isKycVerified: kycStatus === "VERIFIED",
        });
    } catch (error) {
        console.error("KYC status fetch error:", error);
        return NextResponse.json(
            { message: "Failed to fetch KYC status" },
            { status: 500 }
        );
    }
}
