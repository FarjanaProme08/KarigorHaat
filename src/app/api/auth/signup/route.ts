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
  normalizeMobile,
} from "@/lib/validation";
import { ERROR_MESSAGES } from "@/lib/constants";

const buyerSignupSchema = z.object({
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().optional(),
  mobile: z.string().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = buyerSignupSchema.parse(body);
    const { firstName, lastName, email, mobile, password } = parsed;

    // Validate that at least email OR mobile is provided
    if (!email && !mobile) {
      return NextResponse.json(
        {
          message: "Email or mobile number is required",
          messagebn: "ইমেইল বা মোবাইল নম্বর আবশ্যক",
        },
        { status: 400 }
      );
    }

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

    // Validate and normalize mobile if provided
    let normalizedMobile: string | undefined;
    if (mobile) {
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
      normalizedMobile = normalizeMobile(mobile);
    }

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

    await dbConnect();

    // Check for existing user
    const existingUser = await UserModel.findOne({
      $or: [
        ...(email ? [{ email: email.toLowerCase() }] : []),
        ...(normalizedMobile ? [{ mobile: normalizedMobile }] : []),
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

    // Create user
    const user = await UserModel.create({
      firstName,
      lastName,
      email: email?.toLowerCase(),
      mobile: normalizedMobile,
      passwordHash,
      roles: ["BUYER"],
      status: "PENDING_VERIFICATION",
      isEmailVerified: false,
      isMobileVerified: false,
    });

    // Generate OTP and send verification
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    if (email) {
      await OTPModel.create({
        identifier: email.toLowerCase(),
        otp,
        type: "EMAIL",
        expiresAt,
      });
      await sendVerificationEmail(email, otp);
    }

    if (normalizedMobile) {
      await OTPModel.create({
        identifier: normalizedMobile,
        otp,
        type: "PHONE",
        expiresAt,
      });
      try {
        const smsResult = await sendOTP(normalizedMobile, otp);
        if (!smsResult.success) {
          console.error("Signup SMS failed:", smsResult.message);
        }
      } catch (smsError) {
        console.error("Signup SMS error:", smsError);
      }
    }

    return NextResponse.json(
      {
        message: "Account created successfully. Please verify your email/mobile.",
        messagebn: "অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে। অনুগ্রহ করে আপনার ইমেইল/মোবাইল যাচাই করুন।",
        userId: user._id.toString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup error:", error);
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
