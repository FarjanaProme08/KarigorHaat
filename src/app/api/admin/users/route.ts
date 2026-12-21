import { NextRequest } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import {
  errorResponse,
  successResponse,
  parseQueryInt,
  requireAuth,
} from "@/lib/api-utils";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import bcrypt from "bcryptjs";
import { sendEmail, sendPasswordResetEmail } from "@/lib/email";
import crypto from "crypto";

/**
 * GET /api/admin/users
 *
 * Query params:
 * - search: text search on name/email/mobile
 * - role: filter by role (BUYER, ARTISAN, ADMIN, etc.)
 * - status: filter by status (ACTIVE, SUSPENDED, etc.)
 * - kycStatus: filter by KYC status (PENDING, VERIFIED, REJECTED)
 * - emailVerified: filter by email verification ("true" | "false")
 * - sort: "newest" | "oldest" | "name" (default: newest)
 * - page: page number (default: 1)
 * - limit: items per page (default: 20, max: 100)
 */
export async function GET(request: NextRequest) {
  try {
    // Check admin access
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);

    // Parse query parameters
    const search = searchParams.get("search")?.trim() || "";
    const role = searchParams.get("role")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";
    const kycStatus = searchParams.get("kycStatus")?.trim() || "";
    const emailVerified = searchParams.get("emailVerified")?.trim() || "";
    const sort = searchParams.get("sort") || "newest";
    const page = parseQueryInt(searchParams.get("page"), 1, 1);
    const limit = parseQueryInt(searchParams.get("limit"), 20, 1, 100);
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};

    // Search filter
    if (search) {
      const searchRegex = new RegExp(search, "i");
      query.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { email: searchRegex },
        { mobile: searchRegex },
        { "artisanMetadata.displayName": searchRegex },
      ];
    }

    // Role filter
    if (role) {
      query.roles = role;
    }

    // Status filter
    if (status) {
      query.status = status;
    }

    // KYC status filter
    if (kycStatus) {
      if (kycStatus === "NONE") {
        query["nidInfo.verificationStatus"] = { $exists: false };
      } else {
        query["nidInfo.verificationStatus"] = kycStatus;
      }
    }

    // Email verified filter
    if (emailVerified === "true") {
      query.isEmailVerified = true;
    } else if (emailVerified === "false") {
      query.isEmailVerified = { $ne: true };
    }

    // Get total count
    const total = await UserModel.countDocuments(query);

    // Sort options
    let sortObj: any = {};
    switch (sort) {
      case "oldest":
        sortObj = { createdAt: 1 };
        break;
      case "name":
        sortObj = { firstName: 1, lastName: 1 };
        break;
      case "newest":
      default:
        sortObj = { createdAt: -1 };
        break;
    }

    // Execute query
    const users = await UserModel.find(query)
      .select(
        "firstName lastName email mobile roles status isEmailVerified isMobileVerified nidInfo.verificationStatus profile.avatar artisanMetadata.displayName createdAt"
      )
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    // Get counts by role for filters
    const roleCounts = await UserModel.aggregate([
      { $unwind: "$roles" },
      { $group: { _id: "$roles", count: { $sum: 1 } } },
    ]);

    // Get counts by status for filters
    const statusCounts = await UserModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    return successResponse({
      users: users.map((u: any) => ({
        _id: u._id.toString(),
        firstName: u.firstName,
        lastName: u.lastName,
        displayName: u.artisanMetadata?.displayName,
        email: u.email,
        mobile: u.mobile,
        roles: u.roles,
        status: u.status,
        isEmailVerified: u.isEmailVerified,
        isMobileVerified: u.isMobileVerified,
        kycStatus: u.nidInfo?.verificationStatus || "NONE",
        avatar: u.profile?.avatar,
        createdAt: u.createdAt,
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        roles: roleCounts.reduce((acc, r) => {
          acc[r._id] = r.count;
          return acc;
        }, {} as Record<string, number>),
        statuses: statusCounts.reduce((acc, s) => {
          acc[s._id] = s.count;
          return acc;
        }, {} as Record<string, number>),
      },
    });
  } catch (error: any) {
    console.error("Admin users list error:", error);
    return errorResponse(error.message || "Failed to fetch users", 500);
  }
}

/**
 * Generate a random temporary password
 */
function generateTempPassword(length = 12): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  let password = "";
  const randomBytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    password += chars[randomBytes[i] % chars.length];
  }
  return password;
}

/**
 * Generate a 6-digit OTP
 */
function generateOtp(): string {
  return crypto.randomInt(100000, 999999).toString();
}

/**
 * PATCH /api/admin/users
 * Update user status, role, password, or send emails
 */
export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const body = await request.json();
    const { userId, action, value, subject, htmlBody } = body;

    if (!userId) {
      return errorResponse("User ID is required", 400);
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return errorResponse("User not found", 404);
    }

    switch (action) {
      case "updateStatus":
        if (
          !["PENDING_VERIFICATION", "ACTIVE", "SUSPENDED", "DELETED"].includes(
            value
          )
        ) {
          return errorResponse("Invalid status", 400);
        }
        user.status = value;
        break;

      case "updateRole":
        if (
          ![
            "BUYER",
            "ARTISAN",
            "ADMIN",
            "COURIER_PARTNER",
            "SUPPORT_AGENT",
          ].includes(value)
        ) {
          return errorResponse("Invalid role", 400);
        }
        if (!user.roles.includes(value)) {
          user.roles.push(value);
        }
        break;

      case "removeRole":
        user.roles = user.roles.filter((r: string) => r !== value);
        if (user.roles.length === 0) {
          user.roles = ["BUYER"]; // Default role
        }
        break;

      case "verifyKyc":
        if (user.nidInfo) {
          user.nidInfo.verificationStatus = "VERIFIED";
          user.nidInfo.verifiedAt = new Date();
        }
        if (user.status === "PENDING_VERIFICATION") {
          user.status = "ACTIVE";
        }
        break;

      case "rejectKyc":
        if (user.nidInfo) {
          user.nidInfo.verificationStatus = "REJECTED";
        }
        break;

      case "resetPassword": {
        const tempPassword = generateTempPassword();
        user.passwordHash = await bcrypt.hash(tempPassword, 10);
        await user.save();
        return successResponse(
          {
            userId: user._id.toString(),
            temporaryPassword: tempPassword,
          },
          "Password reset successfully. Share the temporary password with the user."
        );
      }

      case "sendResetEmail": {
        if (!user.email) {
          return errorResponse("User does not have an email address", 400);
        }
        const otp = generateOtp();
        // Store OTP info for verification
        if (!user.twoFactor) {
          (user as any).twoFactor = {};
        }
        user.twoFactor!.lastOtpSentAt = new Date();
        user.twoFactor!.lastOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();
        await sendPasswordResetEmail(user.email, otp);
        return successResponse(
          { userId: user._id.toString() },
          `Password reset email sent to ${user.email}`
        );
      }

      case "sendCustomEmail": {
        if (!user.email) {
          return errorResponse("User does not have an email address", 400);
        }
        if (!subject || !htmlBody) {
          return errorResponse("Subject and body are required", 400);
        }
        const wrappedHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #4F46E5, #EA580C); padding: 20px; border-radius: 12px 12px 0 0;">
              <h2 style="color: white; margin: 0;">KarigorHaat</h2>
            </div>
            <div style="padding: 24px; background: #ffffff; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 12px 12px;">
              ${htmlBody}
            </div>
            <p style="color: #9CA3AF; font-size: 12px; text-align: center; margin-top: 16px;">
              This email was sent by the KarigorHaat admin team.
            </p>
          </div>
        `;
        await sendEmail({ to: user.email, subject, html: wrappedHtml });
        return successResponse(
          { userId: user._id.toString() },
          `Email sent to ${user.email}`
        );
      }

      default:
        return errorResponse("Invalid action", 400);
    }

    await user.save();

    return successResponse(
      {
        userId: user._id.toString(),
        status: user.status,
        roles: user.roles,
        kycStatus: user.nidInfo?.verificationStatus,
      },
      "User updated successfully"
    );
  } catch (error: any) {
    console.error("Admin user update error:", error);
    return errorResponse(error.message || "Failed to update user", 500);
  }
}

/**
 * DELETE /api/admin/users
 * Soft delete a user
 */
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "ADMIN") {
      return errorResponse("Unauthorized", 403);
    }

    await dbConnect();

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return errorResponse("User ID is required", 400);
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return errorResponse("User not found", 404);
    }

    // Prevent deleting yourself
    if (user._id.toString() === session.user.id) {
      return errorResponse("Cannot delete your own account", 400);
    }

    // Soft delete
    user.status = "DELETED";
    user.isBlocked = true;
    await user.save();

    return successResponse(
      { userId: user._id.toString() },
      "User deleted successfully"
    );
  } catch (error: any) {
    console.error("Admin user delete error:", error);
    return errorResponse(error.message || "Failed to delete user", 500);
  }
}
