"use client";

import { useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import confetti from "canvas-confetti";

export const dynamic = 'force-dynamic';

function PaymentSuccessContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const orderId = searchParams.get("order_id");
    const amount = searchParams.get("amount");

    useEffect(() => {
        // Fire confetti celebration
        const duration = 3 * 1000;
        const animationEnd = Date.now() + duration;
        const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

        function randomInRange(min: number, max: number) {
            return Math.random() * (max - min) + min;
        }

        const interval = setInterval(function () {
            const timeLeft = animationEnd - Date.now();

            if (timeLeft <= 0) {
                return clearInterval(interval);
            }

            const particleCount = 50 * (timeLeft / duration);
            confetti({
                ...defaults,
                particleCount,
                origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 },
            });
            confetti({
                ...defaults,
                particleCount,
                origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 },
            });
        }, 250);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-white rounded-2xl shadow-xl p-8 text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {/* Success Icon */}
                    <div className="flex justify-center">
                        <div className="rounded-full bg-emerald-100 p-4">
                            <CheckCircle2 className="h-16 w-16 text-emerald-600 animate-in zoom-in duration-500" />
                        </div>
                    </div>

                    {/* Success Message */}
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-stone-900">
                            Payment Successful!
                        </h1>
                        <p className="text-stone-600">
                            Your payment has been processed successfully.
                        </p>
                    </div>

                    {/* Payment Details */}
                    {amount && (
                        <div className="bg-emerald-50 rounded-xl p-4 border border-emerald-200">
                            <p className="text-sm text-stone-600">Amount Paid</p>
                            <p className="text-2xl font-bold text-emerald-700">
                                ৳{parseFloat(amount).toFixed(2)}
                            </p>
                        </div>
                    )}

                    {/* Order Reference */}
                    {orderId && (
                        <div className="text-sm text-stone-500">
                            <p>Order ID: <span className="font-mono">{orderId}</span></p>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="space-y-3 pt-4">
                        <Button
                            onClick={() => router.push("/buyer/orders")}
                            className="w-full h-12 rounded-xl bg-stone-900 text-white hover:bg-stone-800 shadow-lg transition-all hover:scale-[1.02]"
                        >
                            View My Orders
                        </Button>
                        <Button
                            onClick={() => router.push("/products")}
                            variant="outline"
                            className="w-full h-12 rounded-xl border-stone-200 hover:bg-stone-50 transition-all"
                        >
                            Continue Shopping
                        </Button>
                    </div>

                    {/* Additional Info */}
                    <p className="text-xs text-stone-400 pt-4">
                        A confirmation email has been sent to you. You can track your order from your orders page.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function PaymentSuccessPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex items-center justify-center">
                <div className="text-emerald-600">Loading...</div>
            </div>
        }>
            <PaymentSuccessContent />
        </Suspense>
    );
}
