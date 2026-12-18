import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OTPModel } from "@/model/OTP";
import { sendPasswordResetEmail } from "@/lib/email";
import { sendOTP } from "@/lib/sms";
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

    // Determine if identifier is email or phone
    const isEmail = identifier.includes("@");
    // console.log("🔍 Identifier type:", isEmail ? "EMAIL" : "PHONE");

    let user;

    if (isEmail) {
      user = await UserModel.findOne({ email: identifier });
      // console.log("👤 User lookup by email:", user ? `Found: ${user._id}` : "Not found");
    } else {
      // For phone, we might need to handle formatting options,
      // but for now let's assume exact match or simple normalization if needed.
      // The user model stores 'mobile'.
      user = await UserModel.findOne({ mobile: identifier });
      // console.log("👤 User lookup by mobile:", user ? `Found: ${user._id}` : "Not found");
    }

    if (!user) {
      // console.log("⚠️ User not found, but returning success message for security");
      // Don't reveal if user exists or not
      return NextResponse.json(
        { message: "If an account exists, a reset code has been sent." },
        { status: 200 }
      );
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    // console.log("🔑 Generated OTP:", otp, "Expires:", expiresAt);

    // Delete existing reset OTPs for this identifier
    const deleteResult = await OTPModel.deleteMany({ identifier, type: "PASSWORD_RESET" });
    // console.log("🗑️ Deleted old OTPs:", deleteResult.deletedCount);

    await OTPModel.create({
      identifier,
      otp,
      type: "PASSWORD_RESET",
      expiresAt,
    });
    // console.log("💾 OTP saved to database");

    // Send OTP via appropriate channel
    if (isEmail) {
      // console.log("📧 Attempting to send email to:", identifier);
      try {
        await sendPasswordResetEmail(identifier, otp);
        // console.log("✅ Email sent successfully");
      } catch (emailError) {
        console.error("❌ Email sending failed:", emailError);
        throw emailError;
      }
    } else {
      // console.log("📱 Attempting to send SMS to:", identifier);
      try {
        const smsResult = await sendOTP(identifier, otp);
        // console.log("📱 SMS result:", smsResult);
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
