import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OTPModel } from "@/model/OTP";
import { sendPasswordResetEmail } from "@/lib/email";
import { sendOTP } from "@/lib/sms";
import { normalizeMobile, validateMobile } from "@/lib/validation";
import { z } from "zod";

const forgotPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone number is required"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    // console.log("📧 Forgot password request received:", { body });

    const { identifier } = forgotPasswordSchema.parse(body);
    // console.log("✅ Validation passed. Identifier:", identifier);

    await dbConnect();

    const rawIdentifier = identifier.trim();
    const isEmail = rawIdentifier.includes("@");
    const normalizedIdentifier = isEmail
      ? rawIdentifier.toLowerCase()
      : validateMobile(rawIdentifier).isValid
        ? normalizeMobile(rawIdentifier)
        : rawIdentifier;

    let user;

    if (isEmail) {
      user = await UserModel.findOne({ email: normalizedIdentifier });
    } else {
      const localFormat = normalizedIdentifier.startsWith("+880")
        ? "0" + normalizedIdentifier.slice(4)
        : normalizedIdentifier;
      user = await UserModel.findOne({
        mobile: { $in: [normalizedIdentifier, localFormat, rawIdentifier] },
      });
    }

    if (!user) {
      // Don't reveal if user exists or not
      return NextResponse.json(
        { message: "If an account exists, a reset code has been sent." },
        { status: 200 }
      );
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Delete existing reset OTPs for this identifier
    await OTPModel.deleteMany({ identifier: normalizedIdentifier, type: "PASSWORD_RESET" });

    await OTPModel.create({
      identifier: normalizedIdentifier,
      otp,
      type: "PASSWORD_RESET",
      expiresAt,
    });

    // Send OTP via appropriate channel
    if (isEmail) {
      try {
        await sendPasswordResetEmail(normalizedIdentifier, otp);
      } catch (emailError) {
        console.error("❌ Email sending failed:", emailError);
        throw emailError;
      }
    } else {
      try {
        const smsResult = await sendOTP(normalizedIdentifier, otp);
        if (!smsResult.success) {
          console.error("❌ SMS sending failed:", smsResult.message);
        }
      } catch (smsError) {
        console.error("❌ SMS sending error:", smsError);
        throw smsError;
      }
    }

    return NextResponse.json(
      { message: "If an account exists, a reset code has been sent." },
      { status: 200 }
    );
  } catch (error) {
    console.error("💥 Forgot password error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors }, { status: 400 });
    }
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
