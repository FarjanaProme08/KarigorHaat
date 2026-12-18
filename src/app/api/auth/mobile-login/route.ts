import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

function getPhoneVariants(phone: string): string[] {
  let cleaned = phone.trim().replace(/[^\d+]/g, "");
  let coreNumber = cleaned;
  if (cleaned.startsWith("+880")) {
    coreNumber = cleaned.substring(4);
  } else if (cleaned.startsWith("880")) {
    coreNumber = cleaned.substring(3);
  } else if (cleaned.startsWith("0")) {
    coreNumber = cleaned.substring(1);
  }
  return [
    `+880${coreNumber}`,
    `0${coreNumber}`,
    coreNumber,
    `880${coreNumber}`,
  ];
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password } = body;

    if (!identifier || !password) {
      return NextResponse.json({ error: "Missing credentials" }, { status: 400 });
    }

    await dbConnect();

    const isEmail = identifier.includes("@");
    let user;

    if (isEmail) {
      user = await UserModel.findOne({ email: identifier.toLowerCase().trim() });
    } else {
      const phoneVariants = getPhoneVariants(identifier);
      user = await UserModel.findOne({ mobile: { $in: phoneVariants } });
    }

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    // Must be an Artisan to use the Artisan App
    if (!user.roles.includes("ARTISAN")) {
      return NextResponse.json({ error: "Access denied: Artisan role required" }, { status: 403 });
    }

    if (!user.passwordHash) {
      return NextResponse.json({ error: "Please login with your social account" }, { status: 400 });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (!isValid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const secret = process.env.NEXTAUTH_SECRET;
    if (!secret) {
      console.error("NEXTAUTH_SECRET is not defined");
      return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }

    const primaryRole = user.roles.includes("ARTISAN") ? "ARTISAN" : user.roles[0];

    // Create a signed JWT using nextauth secret. 
    // Sampurna-Server socket auth middleware verifies this using NEXTAUTH_SECRET.
    const token = await new SignJWT({
      id: user._id.toString(),
      role: primaryRole,
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime("30d") // 30 days for mobile session
      .sign(new TextEncoder().encode(secret));

    return NextResponse.json({
      token,
      user: {
        id: user._id.toString(),
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        mobile: user.mobile,
        role: primaryRole,
        roles: user.roles,
        avatar: user.profile?.avatar?.url || null,
      },
    });
  } catch (error: any) {
    console.error("Mobile login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
