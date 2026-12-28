import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OTPModel } from "@/model/OTP";
import { sendVerificationEmail } from "@/lib/email";
import { generateOTP } from "@/lib/sms";
import { z } from "zod";

const verifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

const resendSchema = z.object({
  email: z.string().email(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { email, otp } = verifySchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    await dbConnect();

    const otpRecord = await OTPModel.findOne({
      identifier: normalizedEmail,
      otp,
      type: "EMAIL",
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    user.isEmailVerified = true;
    if (user.status === "PENDING_VERIFICATION") {
      user.status = "ACTIVE";
    }
    await user.save();

    // Delete OTP
    await OTPModel.deleteOne({ _id: otpRecord._id });

    return NextResponse.json(
      { message: "Email verified successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Verify error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors }, { status: 400 });
    }
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { email } = resendSchema.parse(body);
    const normalizedEmail = email.trim().toLowerCase();

    await dbConnect();

    const user = await UserModel.findOne({ email: normalizedEmail });
    if (!user) {
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    if (user.isEmailVerified) {
      return NextResponse.json(
        { message: "Email is already verified" },
        { status: 400 }
      );
    }

    const otp = generateOTP();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await OTPModel.deleteMany({ identifier: normalizedEmail, type: "EMAIL" });
    await OTPModel.create({
      identifier: normalizedEmail,
      otp,
      type: "EMAIL",
      expiresAt,
    });

    await sendVerificationEmail(normalizedEmail, otp);

    return NextResponse.json(
      { message: "Verification code sent to your email" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Resend verify error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors }, { status: 400 });
    }
    return NextResponse.json(
      { message: "Failed to resend verification code" },
      { status: 500 }
    );
  }
}
