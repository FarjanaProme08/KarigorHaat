"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { XCircle, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export const dynamic = 'force-dynamic';

function PaymentFailContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const orderId = searchParams.get("order_id");
    const error = searchParams.get("error");
    const reason = searchParams.get("reason");

    const getErrorMessage = () => {
        switch (error) {
            case "validation_failed":
                return "Payment validation failed. Please try again.";
            case "validation_error":
                return "Could not validate payment with gateway.";
            case "processing_error":
                return "An error occurred while processing your payment.";
            case "payment_not_found":
                return "Payment record not found.";
            case "invalid_callback":
                return "Invalid payment callback received.";
            default:
                return reason || "Payment failed. Please try again.";
        }
    };

    const handleRetry = () => {
        if (orderId) {
            router.push(`/buyer/orders?retry=${orderId}`);
        } else {
            router.push("/buyer/orders");
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full">
                <div className="bg-white rounded-2xl shadow-xl p-8 text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    {/* Error Icon */}
                    <div className="flex justify-center">
                        <div className="rounded-full bg-red-100 p-4">
                            <XCircle className="h-16 w-16 text-red-600 animate-in zoom-in duration-500" />
                        </div>
                    </div>

                    {/* Error Message */}
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-stone-900">
                            Payment Failed
                        </h1>
                        <p className="text-stone-600">
                            {getErrorMessage()}
                        </p>
                    </div>

                    {/* Error Details */}
                    {error && (
                        <div className="bg-red-50 rounded-xl p-4 border border-red-200">
                            <p className="text-sm text-stone-600">Error Code</p>
                            <p className="text-sm font-mono text-red-700">
                                {error.toUpperCase()}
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
                            onClick={handleRetry}
                            className="w-full h-12 rounded-xl bg-stone-900 text-white hover:bg-stone-800 shadow-lg transition-all hover:scale-[1.02]"
                        >
                            <RefreshCcw className="mr-2 h-4 w-4" />
                            Try Again
                        </Button>
                        <Button
                            onClick={() => router.push("/buyer/orders")}
                            variant="outline"
                            className="w-full h-12 rounded-xl border-stone-200 hover:bg-stone-50 transition-all"
                        >
                            View My Orders
                        </Button>
                        <Button
                            onClick={() => router.push("/products")}
                            variant="ghost"
                            className="w-full h-12 rounded-xl hover:bg-stone-50 transition-all"
                        >
                            Continue Shopping
                        </Button>
                    </div>

                    {/* Support Info */}
                    <p className="text-xs text-stone-400 pt-4">
                        If you continue to experience issues, please contact our support team.
                    </p>
                </div>
            </div>
        </div>
    );
}

export default function PaymentFailPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center">
                <div className="text-red-600">Loading...</div>
            </div>
        }>
            <PaymentFailContent />
        </Suspense>
    );
}
