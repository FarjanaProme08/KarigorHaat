"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { toast } from "sonner";
import { User, Mail, Phone, Lock, CheckCircle, AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ArtisanSignupPage() {
    const { data: session } = useSession();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        mobile: "",
        email: "",
        password: "",
        confirmPassword: "",
    });

    const isUpgrade = !!session?.user;

    // Prefill form data for authenticated users
    useEffect(() => {
        if (session?.user) {
            const nameParts = session.user.name?.split(" ") || ["", ""];
            setFormData(prev => ({
                ...prev,
                firstName: nameParts[0] || "",
                lastName: nameParts.slice(1).join(" ") || "",
                email: session.user.email || "",
            }));
        }
    }, [session]);

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();

        // Validate passwords match (only for new signups)
        if (!isUpgrade && formData.password !== formData.confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        // Validate mobile is provided (required for artisans)
        if (!formData.mobile) {
            toast.error("Mobile number is required for artisan registration");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch("/api/auth/signup-artisan", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    email: formData.email || undefined,
                    mobile: formData.mobile,
                    password: isUpgrade ? undefined : formData.password,
                    mfsProvider: "BKASH", // Default, can be made selectable
                    mfsAccountNumber: formData.mobile, // Using mobile as MFS account
                    craftsmanshipCategories: ["Other Handicrafts"], // Default, can be made selectable
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.message || "Signup failed");
                return;
            }

            if (data.isUpgrade) {
                toast.success("Account upgraded! Redirecting to artisan dashboard...");
                // Force page reload to update session
                window.location.href = "/artisan";
            } else {
                toast.success("Account created! Please verify your phone number.");
                router.push(`/verify-phone?mobile=${encodeURIComponent(formData.mobile)}&userId=${encodeURIComponent(data.userId)}&role=artisan`);
            }
        } catch (error) {
            toast.error("Something went wrong");
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mb-8 space-y-4 text-center sm:text-left">
                <div className="inline-flex items-center gap-2 rounded-full bg-stone-100 px-4 py-1.5 text-sm font-medium text-stone-600 border border-stone-200">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-stone-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-stone-500"></span>
                    </span>
                    {isUpgrade ? "Artisan Upgrade" : "Artisan Registration"}
                </div>
                <div className="space-y-3">
                    <h1 className="text-4xl font-serif font-medium tracking-tight text-stone-900">
                        {isUpgrade ? "Upgrade to Artisan" : "Join as an Artisan"}
                    </h1>
                    <p className="text-lg text-stone-500 max-w-sm">
                        {isUpgrade
                            ? "Add artisan capabilities to your existing account."
                            : "Showcase your craft to the world and earn with dignity."}
                    </p>
                </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-6">
                {/* Warning Banner */}
                <div className="p-5 bg-amber-50/50 border border-amber-100 rounded-2xl flex gap-4 items-start">
                    <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800 leading-relaxed">
                        We require a mobile number linked to MFS (bKash/Nagad) for direct payments.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="firstName" className="text-stone-600 font-medium">
                            Given Name
                        </Label>
                        <div className="relative group">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                            <Input
                                id="firstName"
                                type="text"
                                placeholder="Given name"
                                value={formData.firstName}
                                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                                className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                                required
                            />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-stone-600 font-medium">
                            Surname
                        </Label>
                        <div className="relative group">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                            <Input
                                id="lastName"
                                type="text"
                                placeholder="Surname"
                                value={formData.lastName}
                                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                                className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                                required
                            />
                        </div>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="mobile" className="text-stone-600 font-medium">
                        Mobile Number (MFS-linked)
                    </Label>
                    <div className="relative group">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                        <Input
                            id="mobile"
                            type="tel"
                            placeholder="017xxxxxxxx"
                            value={formData.mobile}
                            onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                            className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                            required
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="email" className="text-stone-600 font-medium">
                        Email Address <span className="text-stone-400 font-normal">(Optional)</span>
                    </Label>
                    <div className="relative group">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                        />
                    </div>
                </div>

                {!isUpgrade && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="password" className="text-stone-600 font-medium">
                                Password
                            </Label>
                            <div className="relative group">
                                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                                <Input
                                    id="password"
                                    type="password"
                                    placeholder="Create a password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                                    required
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirmPassword" className="text-stone-600 font-medium">
                                Confirm Password
                            </Label>
                            <div className="relative group">
                                <CheckCircle className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                                <Input
                                    id="confirmPassword"
                                    type="password"
                                    placeholder="Confirm your password"
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                                    required
                                />
                            </div>
                        </div>
                    </div>
                )}

                <Button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99] mt-4"
                >
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <>
                            {isUpgrade ? "Upgrade to Artisan" : "Create Artisan Account"}
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                    )}
                </Button>
            </form>

            {!isUpgrade && (
                <div className="mt-8 pt-6 border-t border-stone-100 text-center space-y-4">
                    <p className="text-sm text-stone-500">
                        Already have an account?{" "}
                        <Link href="/login" className="font-medium text-stone-900 hover:underline underline-offset-4">
                            Sign in
                        </Link>
                    </p>
                    <div className="text-xs text-stone-400">
                        — OR —
                    </div>
                    <Link
                        href="/signup"
                        className="inline-block text-sm font-medium text-stone-500 hover:text-stone-900 transition-colors"
                    >
                        Not an artisan? <span className="underline underline-offset-4">Create a buyer account</span>
                    </Link>
                </div>
            )}
        </div>
    );
}
