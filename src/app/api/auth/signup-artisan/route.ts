import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OTPModel } from "@/model/OTP";
import bcrypt from "bcryptjs";
import { sendVerificationEmail } from "@/lib/email";
import { sendOTP } from "@/lib/sms";
import { z } from "zod";
import {
    validateEmail,
    validateMobile,
    validatePassword,
    validateNID,
    normalizeMobile,
} from "@/lib/validation";
import { ERROR_MESSAGES } from "@/lib/constants";

const artisanSignupSchema = z.object({
    firstName: z.string().min(2, "First name must be at least 2 characters"),
    lastName: z.string().min(2, "Last name must be at least 2 characters"),
    email: z.string().optional(),
    mobile: z.string(), // Required for artisans (MFS-linked)
    password: z.string().min(6, "Password must be at least 6 characters"),
    nidNumber: z.string().optional(), // Optional, collected in KYC step
    nidFrontImageUrl: z.string().optional(), // URL after upload
    nidBackImageUrl: z.string().optional(), // URL after upload
    mfsProvider: z.enum(["BKASH", "NAGAD", "ROCKET", "UPAY", "OTHER"]),
    mfsAccountNumber: z.string(),
    craftsmanshipCategories: z.array(z.string()).min(1, "At least one craft category is required"),
    district: z.string().optional(),
    displayName: z.string().optional(),
    yearsOfExperience: z.number().optional(),
});

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const parsed = artisanSignupSchema.parse(body);

        const {
            firstName,
            lastName,
            email,
            mobile,
            password,
            nidNumber,
            nidFrontImageUrl,
            nidBackImageUrl,
            mfsProvider,
            mfsAccountNumber,
            craftsmanshipCategories,
            district,
            displayName,
            yearsOfExperience,
        } = parsed;

        // Validate email if provided
        if (email) {
            const emailValidation = validateEmail(email);
            if (!emailValidation.isValid) {
                return NextResponse.json(
                    {
                        message: emailValidation.error?.en,
                        messagebn: emailValidation.error?.bn,
                    },
                    { status: 400 }
                );
            }
        }

        // Validate mobile (required for artisans)
        const mobileValidation = validateMobile(mobile);
        if (!mobileValidation.isValid) {
            return NextResponse.json(
                {
                    message: mobileValidation.error?.en,
                    messagebn: mobileValidation.error?.bn,
                },
                { status: 400 }
            );
        }
        const normalizedMobile = normalizeMobile(mobile);

        // Validate password
        const passwordValidation = validatePassword(password);
        if (!passwordValidation.isValid) {
            return NextResponse.json(
                {
                    message: passwordValidation.error?.en,
                    messagebn: passwordValidation.error?.bn,
                },
                { status: 400 }
            );
        }

        // Validate NID only if provided
        if (nidNumber) {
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
        }

        await dbConnect();

        // Check if user is authenticated (upgrading existing account)
        let authenticatedUser = null;
        try {
            const { getToken } = await import("next-auth/jwt");
            const token = await getToken({ req: req as any, secret: process.env.NEXTAUTH_SECRET });
            if (token?.id) {
                authenticatedUser = await UserModel.findById(token.id);
            }
        } catch (error) {
            // Not authenticated, proceed with normal signup
        }

        // If authenticated, this is an upgrade
        if (authenticatedUser) {
            // Check if user already has ARTISAN role
            if (authenticatedUser.roles.includes("ARTISAN")) {
                return NextResponse.json(
                    {
                        message: "You are already an artisan",
                        messagebn: "আপনি ইতিমধ্যে একজন কারিগর",
                    },
                    { status: 400 }
                );
            }

            // Upgrade existing user to ARTISAN
            authenticatedUser.roles.push("ARTISAN");

            // Update NID info if provided
            if (nidNumber) {
                authenticatedUser.nidInfo = {
                    nidNumber,
                    frontImage: nidFrontImageUrl ? { url: nidFrontImageUrl } : undefined,
                    backImage: nidBackImageUrl ? { url: nidBackImageUrl } : undefined,
                    verificationStatus: "PENDING",
                };
            }

            // Add MFS account if mobile is different or doesn't exist
            const maskedMfs = `****${mfsAccountNumber.slice(-4)}`;
            const hasMfsAccount = authenticatedUser.mfsAccounts?.some(
                (acc: any) => acc.accountNumberMasked === maskedMfs
            );

            if (!hasMfsAccount) {
                if (!authenticatedUser.mfsAccounts) {
                    authenticatedUser.mfsAccounts = [];
                }
                authenticatedUser.mfsAccounts.push({
                    provider: mfsProvider,
                    accountNumberMasked: maskedMfs,
                    isPrimary: authenticatedUser.mfsAccounts.length === 0,
                    verificationStatus: "UNVERIFIED",
                });
            }

            // Update artisan metadata
            authenticatedUser.artisanMetadata = {
                displayName: displayName || `${authenticatedUser.firstName} ${authenticatedUser.lastName}`,
                craftsmanshipCategories,
                yearsOfExperience,
                isCustomOrderAvailable: false,
                averageRating: 0,
                reviewCount: 0,
            };

            // Update profile address if provided
            if (district) {
                if (!authenticatedUser.profile) {
                    authenticatedUser.profile = {};
                }
                authenticatedUser.profile.primaryAddress = {
                    district,
                    line1: "",
                    country: "Bangladesh",
                };
            }

            // Update mobile if provided and different
            const normalizedMobile = normalizeMobile(mobile);
            if (normalizedMobile && authenticatedUser.mobile !== normalizedMobile) {
                authenticatedUser.mobile = normalizedMobile;
                authenticatedUser.isMobileVerified = false;
            }

            await authenticatedUser.save();

            return NextResponse.json(
                {
                    message: "Your account has been upgraded to artisan! Please refresh to see changes.",
                    messagebn: "আপনার অ্যাকাউন্ট কারিগরে আপগ্রেড করা হয়েছে! পরিবর্তনগুলি দেখতে রিফ্রেশ করুন।",
                    userId: authenticatedUser._id.toString(),
                    isUpgrade: true,
                },
                { status: 200 }
            );
        }

        // Normal signup flow for new users
        // Check for existing user
        const existingUser = await UserModel.findOne({
            $or: [
                ...(email ? [{ email: email.toLowerCase() }] : []),
                { mobile: normalizedMobile },
            ],
        });

        if (existingUser) {
            return NextResponse.json(
                {
                    message: ERROR_MESSAGES.USER_EXISTS.en,
                    messagebn: ERROR_MESSAGES.USER_EXISTS.bn,
                },
                { status: 400 }
            );
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);

        // Mask MFS account number (show last 4 digits)
        const maskedMfs = `****${mfsAccountNumber.slice(-4)}`;

        // Create artisan user
        const user = await UserModel.create({
            firstName,
            lastName,
            email: email?.toLowerCase(),
            mobile: normalizedMobile,
            passwordHash,
            roles: ["ARTISAN"],
            status: "PENDING_VERIFICATION", // Requires NID verification
            isEmailVerified: false,
            isMobileVerified: false,

            // NID Info (only set if nidNumber is provided during signup)
            nidInfo: nidNumber ? {
                nidNumber,
                frontImage: nidFrontImageUrl ? { url: nidFrontImageUrl } : undefined,
                backImage: nidBackImageUrl ? { url: nidBackImageUrl } : undefined,
                verificationStatus: "PENDING",
            } : undefined,

            // MFS Account
            mfsAccounts: [
                {
                    provider: mfsProvider,
                    accountNumberMasked: maskedMfs,
                    isPrimary: true,
                    verificationStatus: "UNVERIFIED",
                },
            ],

            // Artisan Metadata
            artisanMetadata: {
                displayName: displayName || `${firstName} ${lastName}`,
                craftsmanshipCategories,
                yearsOfExperience,
                isCustomOrderAvailable: false, // Default
                averageRating: 0,
                reviewCount: 0,
            },

            // Profile
            profile: {
                primaryAddress: district ? { district, line1: "", country: "Bangladesh" } : undefined,
            },
        });

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        // Send verification email if provided
        if (email) {
            await OTPModel.create({
                identifier: email.toLowerCase(),
                otp,
                type: "EMAIL",
                expiresAt,
            });
            await sendVerificationEmail(email, otp);
        }

        // Create OTP for mobile verification
        await OTPModel.create({
            identifier: normalizedMobile,
            otp,
            type: "PHONE",
            expiresAt,
        });
        try {
            const smsResult = await sendOTP(normalizedMobile, otp);
            if (!smsResult.success) {
                console.error("Artisan signup SMS failed:", smsResult.message);
            }
        } catch (smsError) {
            console.error("Artisan signup SMS error:", smsError);
        }

        return NextResponse.json(
            {
                message: "Artisan account created successfully. Please verify your mobile number.",
                messagebn: "কারিগর অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে। অনুগ্রহ করে আপনার মোবাইল নম্বর যাচাই করুন।",
                userId: user._id.toString(),
            },
            { status: 201 }
        );
    } catch (error) {
        console.error("Artisan signup error:", error);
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
