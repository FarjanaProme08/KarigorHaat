"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Package, ShoppingBag, Loader2 } from "lucide-react";
import confetti from "canvas-confetti";
import { useCartStore } from "@/lib/store";

export const dynamic = 'force-dynamic';

function PaymentSuccessContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get("order_id");
    const amount = searchParams.get("amount");
    const [mounted, setMounted] = useState(false);
    const [confettiTriggered, setConfettiTriggered] = useState(false);
    const clearCart = useCartStore((state) => state.clearCart);

    // Effect for mounting and cart clearing
    useEffect(() => {
        setMounted(true);

        // IMPORTANT: Clear cart on confirmed payment success
        // This is the ONLY place cart should be cleared for online payments
        clearCart();

        // Clean up pending payment order ID from session storage
        sessionStorage.removeItem("pendingPaymentOrderId");
    }, [clearCart]);

    // Separate effect for confetti with proper timing to handle SSLCommerz redirect
    useEffect(() => {
        if (!mounted || confettiTriggered) return;

        // Use requestAnimationFrame to ensure browser has completed painting
        // This fixes the issue where confetti doesn't show on redirect from SSLCommerz
        const rafId = requestAnimationFrame(() => {
            setConfettiTriggered(true);

            // Trigger confetti animation
            const duration = 3 * 1000;
            const animationEnd = Date.now() + duration;

            const randomInRange = (min: number, max: number) => {
                return Math.random() * (max - min) + min;
            };

            const interval = setInterval(() => {
                const timeLeft = animationEnd - Date.now();

                if (timeLeft <= 0) {
                    return clearInterval(interval);
                }

                const particleCount = 50 * (timeLeft / duration);

                confetti({
                    particleCount,
                    startVelocity: 30,
                    spread: 360,
                    origin: {
                        x: randomInRange(0.1, 0.3),
                        y: Math.random() - 0.2,
                    },
                });
                confetti({
                    particleCount,
                    startVelocity: 30,
                    spread: 360,
                    origin: {
                        x: randomInRange(0.7, 0.9),
                        y: Math.random() - 0.2,
                    },
                });
            }, 250);

            // Cleanup interval after duration
            setTimeout(() => clearInterval(interval), duration + 100);
        });

        return () => cancelAnimationFrame(rafId);
    }, [mounted, confettiTriggered]);

    if (!mounted) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50 flex items-center justify-center p-4">
            <Card className="max-w-2xl w-full shadow-xl">
                <CardHeader className="text-center pb-6">
                    <div className="flex justify-center mb-6">
                        <div className="relative">
                            <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-20"></div>
                            <div className="relative bg-emerald-100 p-4 rounded-full">
                                <CheckCircle className="h-16 w-16 text-emerald-600" />
                            </div>
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold text-gray-900">
                        Payment Successful!
                    </CardTitle>
                    <p className="text-gray-600 mt-2">
                        Your order has been placed and payment confirmed
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Payment Details */}
                    {amount && (
                        <div className="bg-emerald-50 rounded-lg p-6 border border-emerald-200">
                            <div className="flex justify-between items-center">
                                <span className="text-gray-600">Amount Paid</span>
                                <span className="text-2xl font-bold text-emerald-600">
                                    ৳{parseFloat(amount).toLocaleString()}
                                </span>
                            </div>
                        </div>
                    )}

                    {/* Order Info */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-3 text-gray-700">
                            <Package className="h-5 w-5 text-emerald-600" />
                            <div>
                                <p className="font-medium">Order Confirmation</p>
                                <p className="text-sm text-gray-500">
                                    Your order is being processed
                                </p>
                            </div>
                        </div>
                        <div className="border-t pt-3 pl-8">
                            <p className="text-sm text-gray-600">
                                ✓ Payment has been verified
                            </p>
                            <p className="text-sm text-gray-600">
                                ✓ Order has been confirmed
                            </p>
                            <p className="text-sm text-gray-600">
                                ✓ You will receive updates via notification
                            </p>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                        <Button
                            onClick={() => router.push("/buyer/orders")}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                            size="lg"
                        >
                            <Package className="mr-2 h-5 w-5" />
                            View My Orders
                        </Button>
                        <Button
                            onClick={() => router.push("/products")}
                            variant="outline"
                            className="w-full"
                            size="lg"
                        >
                            <ShoppingBag className="mr-2 h-5 w-5" />
                            Continue Shopping
                        </Button>
                    </div>

                    {/* Additional Info */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                        <p className="text-sm text-blue-800">
                            <span className="font-medium">Thank you for your purchase!</span>
                            <br />
                            We&apos;ll send you an update when your order is shipped.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function PaymentSuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        }>
            <PaymentSuccessContent />
        </Suspense>
    );
}
