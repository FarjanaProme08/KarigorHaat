import NextAuth, { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { dbConnect } from "@/lib/db";
import { UserModel } from "@/model/User";
import bcrypt from "bcryptjs";
import { SignJWT } from "jose";

/**
 * Normalize Bangladesh phone number to multiple formats for searching
 * Returns array of possible formats to search in database
 */
function getPhoneVariants(phone: string): string[] {
  // Remove all non-digit characters except +
  let cleaned = phone.trim().replace(/[^\d+]/g, "");

  // Extract the core number (last 10 digits for BD numbers)
  let coreNumber = cleaned;

  // Remove country code variations
  if (cleaned.startsWith("+880")) {
    coreNumber = cleaned.substring(4);
  } else if (cleaned.startsWith("880")) {
    coreNumber = cleaned.substring(3);
  } else if (cleaned.startsWith("0")) {
    coreNumber = cleaned.substring(1);
  }

  // Generate all possible formats users might have registered with
  return [
    `+880${coreNumber}`, // E.164 format: +8801521778877
    `0${coreNumber}`, // Local format: 01521778877
    coreNumber, // Just digits: 1521778877
    `880${coreNumber}`, // Without +: 8801521778877
  ];
}

export const authOptions: AuthOptions = {
  // @ts-expect-error - trustHost is valid in NextAuth but types might be outdated
  trustHost: true,
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials");
        }

        await dbConnect();

        // Check if input is email or phone number
        const identifier = credentials.email.trim();
        const isEmail = identifier.includes("@");

        let user;

        if (isEmail) {
          // Search by email
          user = await UserModel.findOne({ email: identifier.toLowerCase() });
        } else {
          // Search by phone - try multiple formats
          const phoneVariants = getPhoneVariants(identifier);
          user = await UserModel.findOne({ mobile: { $in: phoneVariants } });
        }

        if (!user) {
          throw new Error("User not found");
        }

        if (!user.passwordHash) {
          throw new Error("Please login with your social account");
        }

        const isValid = await bcrypt.compare(
          credentials.password,
          user.passwordHash,
        );

        if (!isValid) {
          throw new Error("Invalid password");
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          role: user.roles[0], // Primary role for backwards compatibility
          roles: user.roles, // All roles for priority-based routing
          isEmailVerified: user.isEmailVerified,
          isMobileVerified: user.isMobileVerified,
          isKycVerified: user.nidInfo?.verificationStatus === "VERIFIED",
          kycStatus: user.nidInfo?.verificationStatus || "NONE",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      // On initial sign in, populate token with user data
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.roles = user.roles;
        token.isEmailVerified = user.isEmailVerified;
        token.isMobileVerified = user.isMobileVerified;
        token.isKycVerified = user.isKycVerified;
        token.kycStatus = user.kycStatus;
      }

      // On session update (when update() is called), check if it's a manual role switch
      if (trigger === "update") {
        // If session contains a role field, it's a manual role switch - preserve it
        if (session?.user?.role) {
          token.role = session.user.role;
        }

        // Always refresh roles array from database to get latest available roles
        if (token.id) {
          try {
            await dbConnect();
            const freshUser = (await UserModel.findById(
              token.id,
            ).lean()) as any;

            if (freshUser) {
              token.roles = freshUser.roles;
              // Only update role if it wasn't manually set
              if (!session?.user?.role) {
                token.role = freshUser.roles[0]; // Primary role
              }
              token.isEmailVerified = freshUser.isEmailVerified;
              token.isMobileVerified = freshUser.isMobileVerified;
              token.isKycVerified =
                freshUser.nidInfo?.verificationStatus === "VERIFIED";
              token.kycStatus = freshUser.nidInfo?.verificationStatus || "NONE";
            }
          } catch (error) {
            console.error("Error refreshing user data in JWT callback:", error);
          }
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as string;
        session.user.roles = token.roles as string[];
        session.user.isEmailVerified = token.isEmailVerified as boolean;
        session.user.isMobileVerified = token.isMobileVerified as boolean;
        session.user.isKycVerified = token.isKycVerified as boolean;
        session.user.kycStatus = token.kycStatus as
          | "NONE"
          | "PENDING"
          | "VERIFIED"
          | "REJECTED"
          | undefined;
      }

      // Expose a signed JWT for WebSocket auth (Sampurna-Server verifies this)
      const secret = process.env.NEXTAUTH_SECRET;
      if (secret) {
        (session as any).accessToken = await new SignJWT({
          id: token.id as string,
          role: token.role as string,
          name: token.name as string,
          email: token.email as string,
        })
          .setProtectedHeader({ alg: "HS256" })
          .setExpirationTime("7d")
          .sign(new TextEncoder().encode(secret));
      }

      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  session: {
    strategy: "jwt",
  },
  secret: process.env.NEXTAUTH_SECRET,
};

const handler = NextAuth(authOptions);

export { handler as GET, handler as POST };
