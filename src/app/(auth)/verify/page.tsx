"use client";

import { useState, Suspense } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
} from "@/components/ui/card";

const verifySchema = z.object({
  otp: z.string().length(6, "OTP must be 6 digits"),
});

function VerifyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const userId = searchParams.get("userId");
  const mobile = searchParams.get("mobile");
  const role = searchParams.get("role");
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<z.infer<typeof verifySchema>>({
    resolver: zodResolver(verifySchema),
    defaultValues: {
      otp: "",
    },
  });

  if (!email) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-red-500">
            Invalid request. Email is missing.
          </p>
        </CardContent>
      </Card>
    );
  }

  async function onSubmit(values: z.infer<typeof verifySchema>) {
    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          otp: values.otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Verification failed");
      }

      toast.success("Email verified successfully!");

      // Redirect based on role
      if (role === "artisan" && userId) {
        // Artisan flow: redirect to KYC verification
        router.push(`/kyc-verification?userId=${encodeURIComponent(userId)}&mobile=${encodeURIComponent(mobile || "")}`);
      } else {
        // Regular user flow: redirect to login
        router.push("/login");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Verification failed");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-8 space-y-2 text-center sm:text-left">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          Verify your email
        </h1>
        <p className="text-stone-500">
          We sent a 6-digit code to <strong className="text-stone-900">{email}</strong>.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="otp"
            render={({ field }) => (
              <FormItem className="space-y-2">
                <FormLabel className="text-stone-600 font-medium">Verification Code</FormLabel>
                <FormControl>
                  <Input
                    placeholder="123456"
                    maxLength={6}
                    className="h-14 text-center text-3xl tracking-[0.5em] font-mono rounded-xl border-stone-200 bg-stone-50 text-stone-900 placeholder:text-stone-300 focus:border-emerald-500 focus:ring-emerald-500/20 transition-all"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
            disabled={isLoading}
          >
            {isLoading ? "Verifying..." : "Verify Email"}
          </Button>
        </form>
      </Form>

      <div className="mt-6 text-center">
        <p className="text-sm text-stone-500">
          Didn't receive the code?{" "}
          <button className="font-medium text-emerald-600 hover:text-emerald-700 hover:underline underline-offset-4">
            Resend
          </button>
        </p>
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyForm />
    </Suspense>
  );
}

