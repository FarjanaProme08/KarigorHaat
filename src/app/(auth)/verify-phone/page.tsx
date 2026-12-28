"use client";

import { useState, useEffect, Suspense, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Phone, ArrowLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@/components/ui/input-otp";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;

function VerifyPhoneForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mobileFromUrl = searchParams.get("mobile");
  const userId = searchParams.get("userId");
  const role = searchParams.get("role");

  // State
  const [step, setStep] = useState<"PHONE" | "OTP">("PHONE");
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingOTP, setIsSendingOTP] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(mobileFromUrl || "");
  const [otp, setOtp] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [attemptCount, setAttemptCount] = useState(0);

  // Refs
  const autoSendRef = useRef(false);
  const cooldownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup cooldown interval on unmount
  useEffect(() => {
    return () => {
      if (cooldownIntervalRef.current) {
        clearInterval(cooldownIntervalRef.current);
      }
    };
  }, []);

  // Start cooldown timer
  const startCooldown = useCallback(() => {
    setResendCooldown(RESEND_COOLDOWN_SECONDS);

    if (cooldownIntervalRef.current) {
      clearInterval(cooldownIntervalRef.current);
    }

    cooldownIntervalRef.current = setInterval(() => {
      setResendCooldown((prev) => {
        if (prev <= 1) {
          if (cooldownIntervalRef.current) {
            clearInterval(cooldownIntervalRef.current);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  // Auto-send OTP if mobile is provided in URL (for artisan signup flow)
  useEffect(() => {
    if (mobileFromUrl && !autoSendRef.current) {
      autoSendRef.current = true;
      handleSendOTP(mobileFromUrl);
    }
  }, [mobileFromUrl]);

  // Validate phone number
  const validatePhoneNumber = (phone: string): string | null => {
    const cleaned = phone.replace(/\D/g, "");
    if (!cleaned) return "Phone number is required";
    if (cleaned.length < 10) return "Phone number must be at least 10 digits";
    if (cleaned.length > 15) return "Phone number is too long";
    return null;
  };

  // Send OTP
  async function handleSendOTP(phone: string) {
    const validationError = validatePhoneNumber(phone);
    if (validationError) {
      toast.error(validationError);
      setStep("PHONE");
      return;
    }

    setIsSendingOTP(true);
    setOtpError("");

    try {
      const response = await fetch("/api/auth/phone-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: phone }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error cases
        if (response.status === 429) {
          toast.error("Too many requests. Please wait before trying again.");
        } else {
          throw new Error(data.message || "Failed to send OTP");
        }
        setStep("PHONE");
        return;
      }

      setPhoneNumber(phone);
      setStep("OTP");
      setOtp("");
      setAttemptCount(0);
      startCooldown();
      toast.success("OTP sent to your phone.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to send OTP");
      setStep("PHONE");
    } finally {
      setIsSendingOTP(false);
    }
  }

  // Verify OTP
  async function handleVerifyOTP(otpValue: string) {
    if (!otpValue || otpValue.length !== OTP_LENGTH) {
      setOtpError("Please enter the complete 6-digit code");
      return;
    }

    // Check attempt count to prevent brute force
    if (attemptCount >= 5) {
      setOtpError("Too many failed attempts. Please request a new code.");
      return;
    }

    setIsLoading(true);
    setOtpError("");

    try {
      const response = await fetch("/api/auth/phone-verify", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber, otp: otpValue }),
      });

      const data = await response.json();

      if (!response.ok) {
        setAttemptCount((prev) => prev + 1);

        // Handle specific error cases
        if (response.status === 400) {
          if (data.message?.includes("expired")) {
            setOtpError("Code has expired. Please request a new one.");
          } else if (data.message?.includes("Invalid")) {
            setOtpError(`Invalid code. ${5 - attemptCount - 1} attempts remaining.`);
          } else {
            setOtpError(data.message || "Verification failed");
          }
        } else {
          throw new Error(data.message || "Verification failed");
        }
        setOtp("");
        return;
      }

      toast.success("Phone verified successfully!");

      // Redirect artisans to KYC onboarding, otherwise go to dashboard
      if (role === "artisan" && userId) {
        router.push(
          `/kyc-verification?userId=${encodeURIComponent(userId)}&mobile=${encodeURIComponent(phoneNumber)}`
        );
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed");
      setOtp("");
    } finally {
      setIsLoading(false);
    }
  }

  // Handle OTP change
  const handleOTPChange = (value: string) => {
    setOtp(value);
    setOtpError("");

    // Auto-submit when all digits are entered
    if (value.length === OTP_LENGTH) {
      handleVerifyOTP(value);
    }
  };

  // Resend OTP
  const handleResendOTP = () => {
    if (resendCooldown > 0) return;
    handleSendOTP(phoneNumber);
  };

  // Go back to phone input
  const handleBack = () => {
    setStep("PHONE");
    setOtp("");
    setOtpError("");
    setAttemptCount(0);
  };

  // Format countdown display
  const formatCooldown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return mins > 0 ? `${mins}:${secs.toString().padStart(2, "0")}` : `${secs}s`;
  };

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header */}
      <div className="mb-8 space-y-2 text-center sm:text-left">
        <div className="flex items-center gap-3">
          {step === "OTP" && (
            <button
              onClick={handleBack}
              className="p-2 -ml-2 hover:bg-stone-100 rounded-lg transition-colors"
              disabled={isLoading}
            >
              <ArrowLeft className="h-5 w-5 text-stone-600" />
            </button>
          )}
          <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
            {step === "PHONE" ? "Verify phone number" : "Enter verification code"}
          </h1>
        </div>
        <p className="text-stone-500">
          {step === "PHONE" ? (
            "We'll send a 6-digit verification code to your mobile."
          ) : (
            <>
              Enter the code sent to{" "}
              <strong className="text-stone-900">{phoneNumber}</strong>
            </>
          )}
        </p>
      </div>

      {/* Phone Input Step */}
      {step === "PHONE" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendOTP(phoneNumber);
          }}
          className="space-y-6"
        >
          <div className="space-y-2">
            <Label htmlFor="phoneNumber" className="text-stone-600 font-medium">
              Phone Number
            </Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400" />
              <Input
                id="phoneNumber"
                type="tel"
                placeholder="01XXXXXXXXX"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                className="h-12 rounded-xl border-stone-200 bg-stone-50 pl-10 text-stone-900 placeholder:text-stone-400 focus:border-indigo-500 focus:ring-indigo-500/20 transition-all"
                disabled={isSendingOTP}
                autoComplete="tel"
              />
            </div>
            <p className="text-xs text-stone-400">
              Enter your Bangladeshi mobile number (e.g., 01712345678)
            </p>
          </div>
          <Button
            type="submit"
            className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
            disabled={isSendingOTP || !phoneNumber}
          >
            {isSendingOTP ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send OTP"
            )}
          </Button>
        </form>
      ) : (
        /* OTP Input Step */
        <div className="space-y-6">
          <div className="space-y-4">
            <Label className="text-stone-600 font-medium block text-center">
              Verification Code
            </Label>

            {/* OTP Input */}
            <div className="flex justify-center">
              <InputOTP
                maxLength={OTP_LENGTH}
                value={otp}
                onChange={handleOTPChange}
                disabled={isLoading}
                autoFocus
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} className="h-14 w-12 text-2xl" />
                  <InputOTPSlot index={1} className="h-14 w-12 text-2xl" />
                  <InputOTPSlot index={2} className="h-14 w-12 text-2xl" />
                </InputOTPGroup>
                <InputOTPSeparator />
                <InputOTPGroup>
                  <InputOTPSlot index={3} className="h-14 w-12 text-2xl" />
                  <InputOTPSlot index={4} className="h-14 w-12 text-2xl" />
                  <InputOTPSlot index={5} className="h-14 w-12 text-2xl" />
                </InputOTPGroup>
              </InputOTP>
            </div>

            {/* Error Message */}
            {otpError && (
              <p className="text-sm text-red-500 text-center animate-in fade-in">
                {otpError}
              </p>
            )}
          </div>

          {/* Verify Button */}
          <Button
            onClick={() => handleVerifyOTP(otp)}
            className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
            disabled={isLoading || otp.length !== OTP_LENGTH}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Verifying...
              </>
            ) : (
              "Verify Phone"
            )}
          </Button>

          {/* Resend Section */}
          <div className="text-center space-y-2">
            <p className="text-sm text-stone-500">
              Didn't receive the code?
            </p>
            <Button
              type="button"
              variant="ghost"
              className="text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50"
              onClick={handleResendOTP}
              disabled={resendCooldown > 0 || isSendingOTP}
            >
              {isSendingOTP ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : resendCooldown > 0 ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Resend in {formatCooldown(resendCooldown)}
                </>
              ) : (
                <>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Resend Code
                </>
              )}
            </Button>
          </div>

          {/* Change Number */}
          <div className="pt-4 border-t border-stone-100">
            <Button
              type="button"
              variant="ghost"
              className="w-full text-stone-500 hover:text-stone-900 hover:bg-stone-100"
              onClick={handleBack}
              disabled={isLoading}
            >
              Change Phone Number
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyPhonePage() {
  return (
    <Suspense
      fallback={
        <div className="w-full flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
        </div>
      }
    >
      <VerifyPhoneForm />
    </Suspense>
  );
}

