"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { CreditCard, Upload, AlertCircle, ArrowRight, Loader2, ShieldCheck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function KYCVerificationForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const userId = searchParams.get("userId");
    const mobile = searchParams.get("mobile");

    const [isLoading, setIsLoading] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [formData, setFormData] = useState({
        nidNumber: "",
        nidImageUrl: "",
    });

    useEffect(() => {
        if (!userId) {
            toast.error("User session not found. Please sign up first.");
            router.push("/signup-artisan");
        }
    }, [userId, router]);

    async function handleFileUpload(file: File) {
        if (!file) return;

        setIsUploading(true);
        try {
            const formDataObj = new FormData();
            formDataObj.append("file", file);

            const response = await fetch("/api/upload/nid", {
                method: "POST",
                body: formDataObj,
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.message || "Upload failed");
                return;
            }

            setFormData((prev) => ({ ...prev, nidImageUrl: data.url }));
            toast.success("NID image uploaded successfully");
        } catch (error) {
            toast.error("Failed to upload image");
        } finally {
            setIsUploading(false);
        }
    }

    async function onSubmit(e: React.FormEvent) {
        e.preventDefault();

        if (!formData.nidNumber) {
            toast.error("NID number is required");
            return;
        }

        if (!formData.nidImageUrl) {
            toast.error("Please upload your NID image");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch("/api/auth/kyc-verification", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId,
                    nidNumber: formData.nidNumber,
                    nidFrontImageUrl: formData.nidImageUrl,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.message || "KYC submission failed");
                return;
            }

            toast.success("KYC information submitted successfully!");
            router.push("/artisan");
        } catch (error) {
            toast.error("Something went wrong");
        } finally {
            setIsLoading(false);
        }
    }

    function handleSkip() {
        toast.info("You can complete KYC verification later from your dashboard.");
        router.push("/artisan");
    }

    return (
        <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="mb-8 space-y-4 text-center sm:text-left">
                <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-sm font-medium text-amber-700 border border-amber-200">
                    <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                    </span>
                    KYC Verification
                </div>
                <div className="space-y-3">
                    <h1 className="text-4xl font-serif font-medium tracking-tight text-stone-900">
                        Verify Your Identity
                    </h1>
                    <p className="text-lg text-stone-500 max-w-sm">
                        Complete your KYC verification to start selling on KarigorHaat.
                    </p>
                </div>
            </div>

            <form onSubmit={onSubmit} className="space-y-6">
                {/* Info Banner */}
                <div className="p-5 bg-blue-50/50 border border-blue-100 rounded-2xl flex gap-4 items-start">
                    <ShieldCheck className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                        <p className="text-sm font-medium text-blue-800">Why we need this</p>
                        <p className="text-sm text-blue-700 leading-relaxed">
                            Your NID verification helps us ensure trust and safety for all users on our platform.
                        </p>
                    </div>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="nidNumber" className="text-stone-600 font-medium">
                        National ID (NID) Number
                    </Label>
                    <div className="relative group">
                        <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-stone-400 group-focus-within:text-stone-600 transition-colors" />
                        <Input
                            id="nidNumber"
                            type="text"
                            placeholder="Enter your NID number"
                            value={formData.nidNumber}
                            onChange={(e) => setFormData({ ...formData, nidNumber: e.target.value })}
                            className="h-12 rounded-xl border-0 bg-stone-100/50 pl-10 text-stone-900 placeholder:text-stone-400 focus:ring-2 focus:ring-stone-900/10 transition-all shadow-none"
                            required
                        />
                    </div>
                    <p className="text-xs text-stone-400 mt-1">
                        Enter your 10 or 17 digit National ID number
                    </p>
                </div>

                <div className="space-y-2">
                    <Label htmlFor="nidImage" className="text-stone-600 font-medium">
                        Upload NID Image (Front)
                    </Label>
                    <div className="border-2 border-dashed border-stone-200 bg-stone-50/50 rounded-xl p-8 text-center hover:border-stone-400 hover:bg-stone-50 transition-all group cursor-pointer relative">
                        <input
                            id="nidImage"
                            type="file"
                            accept="image/*,.pdf"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handleFileUpload(file);
                            }}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div className="flex flex-col items-center gap-3 pointer-events-none">
                            <div className="h-12 w-12 rounded-full bg-white shadow-sm border border-stone-100 flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Upload className="h-6 w-6 text-stone-400 group-hover:text-stone-600 transition-colors" />
                            </div>
                            <div className="space-y-1">
                                <p className="text-sm font-medium text-stone-700 group-hover:text-stone-900">
                                    {isUploading ? "Uploading..." : formData.nidImageUrl ? "Image uploaded successfully ✓" : "Click to upload or drag and drop"}
                                </p>
                                <p className="text-xs text-stone-400">
                                    PNG, JPG or PDF (max. 5MB)
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Warning Banner */}
                <div className="p-5 bg-amber-50/50 border border-amber-100 rounded-2xl flex gap-4 items-start">
                    <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-amber-800 leading-relaxed">
                        Make sure your NID image is clear and all text is readable. Blurry or incomplete images may delay your verification.
                    </p>
                </div>

                <Button
                    type="submit"
                    disabled={isLoading || isUploading || !formData.nidNumber || !formData.nidImageUrl}
                    className="w-full h-12 rounded-xl bg-stone-900 text-stone-50 hover:bg-stone-800 shadow-lg shadow-stone-900/20 transition-all hover:scale-[1.01] active:scale-[0.99] mt-4"
                >
                    {isLoading ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                        <>
                            Complete Verification
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                    )}
                </Button>
            </form>

            {/* Skip for now section */}
            <div className="mt-6 p-5 bg-stone-50 border border-stone-200 rounded-2xl">
                <div className="flex gap-4 items-start">
                    <Clock className="h-5 w-5 text-stone-500 flex-shrink-0 mt-0.5" />
                    <div className="space-y-3 flex-1">
                        <div className="space-y-1">
                            <p className="text-sm font-medium text-stone-700">Not ready to verify now?</p>
                            <p className="text-sm text-stone-500 leading-relaxed">
                                You can skip this step and complete verification later. However, <span className="font-medium text-stone-700">you won&apos;t be able to sell products or accept orders</span> until your KYC is verified.
                            </p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleSkip}
                            className="h-10 rounded-xl border-stone-300 text-stone-600 hover:bg-stone-100 hover:text-stone-900"
                        >
                            Skip for now
                        </Button>
                    </div>
                </div>
            </div>

            <div className="mt-8 pt-6 border-t border-stone-100 text-center">
                <p className="text-sm text-stone-500">
                    Having trouble?{" "}
                    <Link href="/contact" className="font-medium text-stone-900 hover:underline underline-offset-4">
                        Contact Support
                    </Link>
                </p>
            </div>
        </div>
    );
}

export default function KYCVerificationPage() {
    return (
        <Suspense fallback={
            <div className="w-full flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-stone-400" />
            </div>
        }>
            <KYCVerificationForm />
        </Suspense>
    );
}
