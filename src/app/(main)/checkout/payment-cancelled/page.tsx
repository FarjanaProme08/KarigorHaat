"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    XCircle,
    CreditCard,
    Package,
    ShoppingBag,
    Loader2,
    ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

export const dynamic = 'force-dynamic';

function PaymentCancelledContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get("order_id");
    const [mounted, setMounted] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Resume payment for the same order
    const handleResumePayment = async () => {
        if (!orderId) {
            toast.error("Order not found. Redirecting to checkout...");
            router.push("/checkout");
            return;
        }

        setIsRetrying(true);
        try {
            const response = await fetch("/api/payment/init", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Failed to initialize payment");
            }

            // Redirect to SSLCommerz gateway
            window.location.href = data.gatewayUrl;
        } catch (err: unknown) {
            console.error("Resume payment error:", err);
            const message = err instanceof Error ? err.message : "Failed to resume payment";
            toast.error(message);
            setIsRetrying(false);
        }
    };

    if (!mounted) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-yellow-50 flex items-center justify-center p-4">
            <Card className="max-w-2xl w-full shadow-xl">
                <CardHeader className="text-center pb-6">
                    <div className="flex justify-center mb-6">
                        <div className="bg-amber-100 p-4 rounded-full">
                            <XCircle className="h-16 w-16 text-amber-600" />
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold text-gray-900">
                        Payment Cancelled
                    </CardTitle>
                    <p className="text-gray-600 mt-2">
                        No worries — your order is still saved!
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Info Message */}
                    <div className="bg-amber-50 rounded-lg p-6 border border-amber-200">
                        <p className="text-amber-900">
                            You cancelled the payment before it was completed. Your order has been saved and you can resume payment anytime.
                        </p>
                    </div>

                    {/* What's Next */}
                    <div className="bg-emerald-50 rounded-lg p-6 border border-emerald-200">
                        <h3 className="font-semibold text-emerald-900 mb-3">What would you like to do?</h3>
                        <div className="space-y-2 text-sm text-emerald-800">
                            <p>✓ <strong>Resume Payment</strong> — Complete your order with online payment</p>
                            <p>✓ <strong>View Your Order</strong> — Check your pending order details</p>
                            <p>✓ <strong>Continue Shopping</strong> — Browse more products</p>
                        </div>
                    </div>

                    {/* Primary Action: Resume Payment */}
                    {orderId && (
                        <Button
                            onClick={handleResumePayment}
                            disabled={isRetrying}
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-14 text-lg"
                            size="lg"
                        >
                            {isRetrying ? (
                                <>
                                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                    Initializing Payment...
                                </>
                            ) : (
                                <>
                                    <CreditCard className="mr-2 h-5 w-5" />
                                    Resume Payment
                                    <ArrowRight className="ml-2 h-5 w-5" />
                                </>
                            )}
                        </Button>
                    )}

                    {/* Secondary Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {orderId && (
                            <Button
                                onClick={() => router.push("/buyer/orders")}
                                variant="outline"
                                className="w-full"
                                size="lg"
                            >
                                <Package className="mr-2 h-5 w-5" />
                                View My Orders
                            </Button>
                        )}
                        <Button
                            onClick={() => router.push("/products")}
                            variant="outline"
                            className={orderId ? "w-full" : "w-full sm:col-span-2"}
                            size="lg"
                        >
                            <ShoppingBag className="mr-2 h-5 w-5" />
                            Continue Shopping
                        </Button>
                    </div>

                    {/* Alternative Payment Suggestion */}
                    <div className="border-t pt-4 text-center">
                        <p className="text-sm text-gray-600">
                            Having trouble with online payment?{" "}
                            <button
                                onClick={() => router.push("/checkout")}
                                className="text-emerald-600 font-medium hover:underline"
                            >
                                Try Cash on Delivery
                            </button>
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function PaymentCancelledPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-amber-50 via-white to-yellow-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
        }>
            <PaymentCancelledContent />
        </Suspense>
    );
}
