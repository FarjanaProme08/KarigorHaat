import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { z } from "zod";
import { validateNID } from "@/lib/validation";

const kycVerificationSchema = z.object({
    userId: z.string().min(1, "User ID is required"),
    nidNumber: z.string().min(1, "NID number is required"),
    nidFrontImageUrl: z.string().min(1, "NID image is required"),
    nidBackImageUrl: z.string().optional(),
});

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const parsed = kycVerificationSchema.parse(body);

        const { userId, nidNumber, nidFrontImageUrl, nidBackImageUrl } = parsed;

        // Validate NID
        const nidValidation = validateNID(nidNumber);
        if (!nidValidation.isValid) {
            return NextResponse.json(
                {
                    message: nidValidation.error?.en,
                    messagebn: nidValidation.error?.bn,
                },
                { status: 400 }
            );
        }

        await dbConnect();

        // Find the user
        const user = await UserModel.findById(userId);

        if (!user) {
            return NextResponse.json(
                {
                    message: "User not found",
                    messagebn: "ব্যবহারকারী পাওয়া যায়নি",
                },
                { status: 404 }
            );
        }

        // Check if user is an artisan
        if (!user.roles.includes("ARTISAN")) {
            return NextResponse.json(
                {
                    message: "KYC verification is only available for artisans",
                    messagebn: "KYC যাচাই শুধুমাত্র কারিগরদের জন্য প্রযোজ্য",
                },
                { status: 400 }
            );
        }

        // Update NID info
        user.nidInfo = {
            nidNumber,
            frontImage: { url: nidFrontImageUrl },
            backImage: nidBackImageUrl ? { url: nidBackImageUrl } : undefined,
            verificationStatus: "PENDING",
        };

        await user.save();

        return NextResponse.json(
            {
                message: "KYC information submitted successfully. Verification is pending.",
                messagebn: "KYC তথ্য সফলভাবে জমা দেওয়া হয়েছে। যাচাই প্রক্রিয়াধীন।",
                userId: user._id.toString(),
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("KYC verification error:", error);
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                {
                    message: error.issues[0]?.message || "Validation error",
                    errors: error.issues,
                },
                { status: 400 }
            );
        }
        return NextResponse.json(
            {
                message: "Internal server error",
                messagebn: "অভ্যন্তরীণ সার্ভার ত্রুটি",
            },
            { status: 500 }
        );
    }
}
