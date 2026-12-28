import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import { OTPModel } from "@/model/OTP";
import bcrypt from "bcryptjs";
import { normalizeMobile, validateMobile } from "@/lib/validation";
import { z } from "zod";

const resetPasswordSchema = z.object({
  identifier: z.string().min(1, "Email or phone number is required"),
  otp: z.string().length(6),
  newPassword: z.string().min(6),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { identifier, otp, newPassword } = resetPasswordSchema.parse(body);

    await dbConnect();

    const rawIdentifier = identifier.trim();
    const isEmail = rawIdentifier.includes("@");
    const normalizedIdentifier = isEmail
      ? rawIdentifier.toLowerCase()
      : validateMobile(rawIdentifier).isValid
        ? normalizeMobile(rawIdentifier)
        : rawIdentifier;

    const otpRecord = await OTPModel.findOne({
      identifier: normalizedIdentifier,
      otp,
      type: "PASSWORD_RESET",
      expiresAt: { $gt: new Date() },
    });

    if (!otpRecord) {
      return NextResponse.json(
        { message: "Invalid or expired OTP" },
        { status: 400 }
      );
    }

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
      return NextResponse.json({ message: "User not found" }, { status: 404 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = passwordHash;
    await user.save();

    // Delete OTP
    await OTPModel.deleteOne({ _id: otpRecord._id });

    return NextResponse.json(
      { message: "Password reset successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Reset password error:", error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ message: (error as any).errors }, { status: 400 });
    }
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
