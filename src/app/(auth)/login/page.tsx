"use client";
import { useState } from "react";
import { signIn, getSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Mail, Lock, ArrowRight, Loader2, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // Detect if input looks like a phone number
  const isPhoneInput = /^[0-9+\s-]+$/.test(identifier) && identifier.length > 5;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await signIn("credentials", {
        email: identifier,
        password,
        redirect: false,
      });

      if (result?.error) {
        toast.error("Invalid email/mobile or password");
      } else {
        // Fetch the session to get user roles
        const session = await getSession();

        if (session?.user) {
          toast.success("Login successful!");

          // Determine redirect path based on role priority: ARTISAN > ADMIN > BUYER
          const roles = session.user.roles || [session.user.role];
          let redirectPath = "/dashboard"; // fallback

          if (roles.includes("ARTISAN")) {
            redirectPath = "/artisan";
          } else if (roles.includes("ADMIN")) {
            redirectPath = "/admin";

          } else if (roles.includes("BUYER")) {
            redirectPath = "/buyer";
          }

          // Use replace instead of push to avoid back button issues
          router.replace(redirectPath);
        }
      }
    } catch (error) {
      toast.error("Something went wrong");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="mb-8 space-y-2 text-center sm:text-left">
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900">
          Welcome back
        </h1>
        <p className="text-stone-500">
          Sign in to access your dashboard, orders, and more.
        </p>
      </div>

      <div className="flex flex-col gap-3 mb-6">
        <Button
          type="button"
          variant="outline"
          onClick={() => toast.info("Google login coming soon!")}
          className="w-full h-12 rounded-xl border-stone-200 text-stone-700 bg-white hover:bg-stone-50 flex items-center justify-center gap-3 shadow-sm transition-all"
        >
          <svg className="h-5 w-5" viewBox="0 0 24 24">
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          Continue with Google
        </Button>
        <Button
          type="button"
          onClick={() => toast.info("Facebook login coming soon!")}
          className="w-full h-12 rounded-xl border-transparent text-white bg-[#1877F2] hover:bg-[#1877F2]/90 flex items-center justify-center gap-3 shadow-sm transition-all"
        >
          <svg className="h-5 w-5 fill-current" viewBox="0 0 24 24">
            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
          </svg>
          Continue with Facebook
        </Button>
      </div>

      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-stone-200" />
        </div>
        <div className="relative flex justify-center text-xs uppercase font-medium">
          <span className="bg-white px-3 text-stone-500 rounded-full">
            Or continue with email
          </span>
        </div>
      </div>

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="identifier" className="text-stone-600 font-medium">
            Email or Phone Number
          </Label>
          <div className="relative group">
            {isPhoneInput ? (
              <Phone className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-emerald-600 transition-colors" />
            ) : (
              <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-emerald-600 transition-colors" />
            )}
            <Input
              id="identifier"
              type="text"
              placeholder="you@example.com or 01XXXXXXXXX"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="h-12 rounded-xl border-stone-200 bg-stone-50 pl-10 text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-emerald-500/20 transition-all"
              required
              autoComplete="username"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password" className="text-stone-600 font-medium">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-sm font-bold text-emerald-600 hover:text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative group">
            <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-emerald-600 transition-colors" />
            <Input
              id="password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-12 rounded-xl border-stone-200 bg-stone-50 pl-10 text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-emerald-500/20 transition-all"
              required
            />
          </div>
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99]"
        >
          {isLoading ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <>
              Sign in
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      <div className="mt-8">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-stone-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-stone-400">
              New to Sampurna?
            </span>
          </div>
        </div>

        <div className="mt-6 space-y-3">
          <Link href="/signup">
            <Button
              variant="outline"
              className="w-full h-12 rounded-xl border-stone-200 text-stone-700 hover:bg-stone-50 hover:text-stone-900"
            >
              Create a buyer account
            </Button>
          </Link>
          <div className="grid grid-cols-2 gap-3">
            <Link href="/signup-artisan">
              <Button
                variant="ghost"
                className="w-full h-10 rounded-xl text-stone-500 hover:text-emerald-700 hover:bg-emerald-50 border border-transparent hover:border-emerald-100"
              >
                Join as Artisan
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
