import "next-auth";
import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    role: string;
    roles: string[];
    isEmailVerified: boolean;
    isMobileVerified: boolean;
    isKycVerified: boolean;
    kycStatus?: "NONE" | "PENDING" | "VERIFIED" | "REJECTED";
  }

  interface Session {
    user: {
      id: string;
      role: string;
      roles: string[];
      isEmailVerified: boolean;
      isMobileVerified: boolean;
      isKycVerified: boolean;
      kycStatus?: "NONE" | "PENDING" | "VERIFIED" | "REJECTED";
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    roles: string[];
    isEmailVerified: boolean;
    isMobileVerified: boolean;
    isKycVerified: boolean;
    kycStatus?: "NONE" | "PENDING" | "VERIFIED" | "REJECTED";
  }
}
