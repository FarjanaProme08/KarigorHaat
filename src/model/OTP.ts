import { Schema, model, models } from "mongoose";

export interface IOTP {
  identifier: string; // email or phone number
  otp: string;
  type: "EMAIL" | "PHONE" | "PASSWORD_RESET";
  expiresAt: Date;
}

const OTPSchema = new Schema<IOTP>(
  {
    identifier: { type: String, required: true, index: true },
    otp: { type: String, required: true },
    type: {
      type: String,
      enum: ["EMAIL", "PHONE", "PASSWORD_RESET"],
      required: true,
    },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL index to automatically delete expired OTPs
OTPSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const OTPModel = models.OTP || model<IOTP>("OTP", OTPSchema);
