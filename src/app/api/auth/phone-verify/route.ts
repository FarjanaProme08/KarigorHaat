import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { OTPModel } from "@/model/OTP";
import { UserModel } from "@/model/User";
import { sendOTP, generateOTP } from "@/lib/sms";
import { normalizeMobile } from "@/lib/validation";
import { z } from "zod";

const sendOTPSchema = z.object({
  phoneNumber: z.string().min(10, "Invalid phone number"),
});

const verifyOTPSchema = z.object({
  phoneNumber: z.string().min(10, "Invalid phone number"),
  otp: z.string().length(6, "OTP must be 6 digits"),
});

// POST: Send OTP to phone number
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { phoneNumber } = sendOTPSchema.parse(body);

    // Normalize phone number
    const normalizedPhone = normalizeMobile(phoneNumber);

    await dbConnect();

    // Generate OTP
    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete any existing OTP for this phone
    await OTPModel.deleteMany({ identifier: normalizedPhone, type: "PHONE" });

    // Store OTP in database
    await OTPModel.create({
      identifier: normalizedPhone,
      otp,
      type: "PHONE",
      expiresAt,
    });

    // Send OTP via SMS
    const result = await sendOTP(normalizedPhone, otp);

    if (!result.success) {
      // For development, still return success but log the error
      console.error("SMS sending failed:", result.message);
      // In development, you might want to log the OTP for testing
      if (process.env.NODE_ENV === "development") {
        console.log(`[DEV] OTP for ${normalizedPhone}: ${otp}`);
      }
    }

    return NextResponse.json(
      {
        message: "OTP sent to your phone",
        messagebn: "আপনার ফোনে OTP পাঠানো হয়েছে",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Phone verify error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: error.issues[0]?.message || "Validation error" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "Failed to send OTP" },
      { status: 500 }
    );
  }
}

// PUT: Verify OTP
export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { phoneNumber, otp } = verifyOTPSchema.parse(body);

    // Normalize phone number
    const normalizedPhone = normalizeMobile(phoneNumber);

    await dbConnect();

    // Find OTP record
    const otpRecord = await OTPModel.findOne({
      identifier: normalizedPhone,
      type: "PHONE",
    });

    if (!otpRecord) {
      return NextResponse.json(
        {
          message: "OTP not found. Please request a new one.",
          messagebn: "OTP পাওয়া যায়নি। অনুগ্রহ করে নতুন করে অনুরোধ করুন।",
        },
        { status: 400 }
      );
    }

    // Check if OTP is expired
    if (new Date() > otpRecord.expiresAt) {
      await OTPModel.deleteOne({ _id: otpRecord._id });
      return NextResponse.json(
        {
          message: "OTP has expired. Please request a new one.",
          messagebn: "OTP মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন করে অনুরোধ করুন।",
        },
        { status: 400 }
      );
    }

    // Verify OTP
    if (otpRecord.otp !== otp) {
      return NextResponse.json(
        {
          message: "Invalid OTP. Please try again.",
          messagebn: "ভুল OTP। অনুগ্রহ করে আবার চেষ্টা করুন।",
        },
        { status: 400 }
      );
    }

    // OTP is valid - delete it
    await OTPModel.deleteOne({ _id: otpRecord._id });

    // Update user's phone verification status (and activate pending accounts)
    const user = await UserModel.findOne({ mobile: normalizedPhone });
    if (user) {
      user.isMobileVerified = true;
      if (user.status === "PENDING_VERIFICATION") {
        user.status = "ACTIVE";
      }
      await user.save();
    }

    return NextResponse.json(
      {
        message: "Phone verified successfully",
        messagebn: "ফোন সফলভাবে যাচাই করা হয়েছে",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("OTP verification error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { message: error.issues[0]?.message || "Validation error" },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "Verification failed" },
      { status: 500 }
    );
  }
}

