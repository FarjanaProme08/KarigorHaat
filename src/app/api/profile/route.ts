import { NextRequest, NextResponse } from "next/server";
import { requireAuth, errorResponse, successResponse } from "@/lib/api-utils";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { UpdateProfileSchema } from "@/lib/validation";
import { z } from "zod";

/**
 * GET /api/profile
 * Returns the current user's profile information
 */
export async function GET(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const user = await UserModel.findById(session.user.id).select(
            "-passwordHash -twoFactor"
        );

        if (!user) {
            return errorResponse("User not found", 404);
        }

        return successResponse({
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email,
            mobile: user.mobile,
            roles: user.roles,
            profile: user.profile,
            artisanMetadata: user.artisanMetadata,
            isEmailVerified: user.isEmailVerified,
            isMobileVerified: user.isMobileVerified,
        });
    } catch (error: any) {
        console.error("Profile fetch error:", error);
        return errorResponse(error.message || "Failed to fetch profile", 500);
    }
}

/**
 * PATCH /api/profile
 * Updates the current user's basic profile information
 * Supports: profile fields, mobile number, and password change
 */
export async function PATCH(request: NextRequest) {
    try {
        const session = await requireAuth(request);
        await dbConnect();

        const body = await request.json();

        const user = await UserModel.findById(session.user.id);

        if (!user) {
            return errorResponse("User not found", 404);
        }

        // Handle password change separately
        if (body.changePassword) {
            const { currentPassword, newPassword } = body.changePassword;
            if (!currentPassword || !newPassword) {
                return errorResponse("Current password and new password are required", 400);
            }
            if (newPassword.length < 6) {
                return errorResponse("New password must be at least 6 characters", 400);
            }

            const bcrypt = (await import("bcryptjs")).default;

            if (!user.passwordHash) {
                return errorResponse("No password set on this account", 400);
            }

            const isValid = await bcrypt.compare(currentPassword, user.passwordHash);
            if (!isValid) {
                return errorResponse("Current password is incorrect", 400);
            }

            user.passwordHash = await bcrypt.hash(newPassword, 10);
            await user.save();

            return successResponse(null, "Password changed successfully");
        }

        // Handle mobile update
        if (body.mobile !== undefined) {
            if (body.mobile) {
                const cleaned = body.mobile.trim().replace(/\s/g, "");
                const bdMobileRegex = /^(\+?880|0)?1[3-9]\d{8}$/;
                if (!bdMobileRegex.test(cleaned)) {
                    return errorResponse("Invalid Bangladesh phone number", 400);
                }
                user.mobile = cleaned;
            } else {
                user.mobile = undefined;
            }
        }

        // Validate and apply profile updates
        const { changePassword: _cp, mobile: _mob, ...profileFields } = body;

        if (Object.keys(profileFields).length > 0) {
            const validatedData = UpdateProfileSchema.parse(profileFields);

            // Update basic user fields
            if (validatedData.firstName !== undefined) {
                user.firstName = validatedData.firstName;
            }
            if (validatedData.lastName !== undefined) {
                user.lastName = validatedData.lastName;
            }

            // Initialize profile if it doesn't exist
            if (!user.profile) {
                user.profile = {};
            }

            // Update profile fields
            if (validatedData.bio !== undefined) {
                user.profile.bio = validatedData.bio;
            }
            if (validatedData.avatar !== undefined) {
                user.profile.avatar = validatedData.avatar;
            }
            if (validatedData.dateOfBirth !== undefined) {
                user.profile.dateOfBirth = new Date(validatedData.dateOfBirth);
            }
            if (validatedData.gender !== undefined) {
                user.profile.gender = validatedData.gender;
            }
            if (validatedData.primaryAddress !== undefined) {
                user.profile.primaryAddress = validatedData.primaryAddress;
            }
            if (validatedData.addresses !== undefined) {
                user.profile.addresses = validatedData.addresses;
            }
            if (validatedData.socialLinks !== undefined) {
                user.profile.socialLinks = validatedData.socialLinks;
            }
        }

        await user.save();

        return successResponse(
            {
                firstName: user.firstName,
                lastName: user.lastName,
                email: user.email,
                mobile: user.mobile,
                profile: user.profile,
            },
            "Profile updated successfully"
        );
    } catch (error: any) {
        console.error("Profile update error:", error);

        if (error instanceof z.ZodError) {
            return errorResponse(error, 400);
        }

        return errorResponse(error.message || "Failed to update profile", 500);
    }
}

