"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    XCircle,
    AlertTriangle,
    ShoppingCart,
    RefreshCw,
    Loader2,
    CreditCard,
    ArrowLeft,
    Phone,
} from "lucide-react";
import { toast } from "sonner";

export const dynamic = 'force-dynamic';

function PaymentFailureContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const orderId = searchParams.get("order_id");
    const error = searchParams.get("error");
    const reason = searchParams.get("reason");
    const [mounted, setMounted] = useState(false);
    const [isRetrying, setIsRetrying] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Map error codes to user-friendly messages
    const getErrorMessage = () => {
        switch (error) {
            case "invalid_callback":
                return "Invalid payment callback received. Please try again.";
            case "payment_not_found":
                return "Payment record not found. Please contact support.";
            case "validation_failed":
                return "Payment validation failed. Your payment was not processed.";
            case "validation_error":
                return "Unable to verify payment. Please check your payment status.";
            case "amount_mismatch":
                return "Payment amount doesn't match order total. Payment cancelled.";
            case "processing_error":
                return "An error occurred while processing your payment.";
            case "payment_cancelled":
                return "You cancelled the payment. Your order is still saved.";
            case "invalid_signature":
                return "Security verification failed. Please try again.";
            default:
                return reason || "Payment was unsuccessful. Please try again.";
        }
    };

    const getRecommendedAction = () => {
        if (error === "payment_not_found" || error === "validation_error") {
            return "If money was deducted from your account, please contact customer support.";
        }
        if (error === "payment_cancelled") {
            return "Your cart and order details are still saved. You can retry payment anytime.";
        }
        return "Your cart is still intact. You can retry payment or change payment method.";
    };

    // Retry payment for the same order
    const handleRetryPayment = async () => {
        if (!orderId) {
            toast.error("Order ID not found. Please try from checkout.");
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
        } catch (err: any) {
            console.error("Retry payment error:", err);
            toast.error(err.message || "Failed to retry payment. Please try again.");
            setIsRetrying(false);
        }
    };

    if (!mounted) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
            <Card className="max-w-2xl w-full shadow-xl">
                <CardHeader className="text-center pb-6">
                    <div className="flex justify-center mb-6">
                        <div className="bg-red-100 p-4 rounded-full">
                            <XCircle className="h-16 w-16 text-red-600" />
                        </div>
                    </div>
                    <CardTitle className="text-3xl font-bold text-gray-900">
                        Payment Unsuccessful
                    </CardTitle>
                    <p className="text-gray-600 mt-2">
                        Don&apos;t worry, your cart is still saved
                    </p>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Error Message */}
                    <div className="bg-red-50 rounded-lg p-6 border border-red-200">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <p className="font-medium text-red-900">
                                    {getErrorMessage()}
                                </p>
                                <p className="text-sm text-red-700 mt-2">
                                    {getRecommendedAction()}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* What's Next Options */}
                    <div className="bg-emerald-50 rounded-lg p-6 border border-emerald-200">
                        <h3 className="font-semibold text-emerald-900 mb-3">What would you like to do?</h3>
                        <div className="space-y-2 text-sm text-emerald-800">
                            <p>✓ <strong>Retry Payment</strong> - Try paying again for the same order</p>
                            <p>✓ <strong>Edit Cart</strong> - Go back to your cart (items are saved)</p>
                            <p>✓ <strong>Choose COD</strong> - Pay cash on delivery instead</p>
                        </div>
                    </div>

                    {/* Primary Action: Retry Payment */}
                    {orderId && (
                        <Button
                            onClick={handleRetryPayment}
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
                                    Retry Payment
                                </>
                            )}
                        </Button>
                    )}

                    {/* Secondary Actions */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Button
                            onClick={async () => {
                                if (orderId) {
                                    try {
                                        // Restore cart from failed order
                                        const response = await fetch(`/api/orders/${orderId}/items`);
                                        if (response.ok) {
                                            const data = await response.json();
                                            // Clear existing cart and add order items
                                            const { clearCart, addItem } = (await import("@/lib/store")).useCartStore.getState();
                                            clearCart();
                                            data.items.forEach((item: any) => {
                                                addItem(item);
                                            });
                                            toast.success(`Cart restored from order ${data.orderCode}`);
                                        }
                                    } catch (err) {
                                        console.error("Error restoring cart:", err);
                                    }
                                }
                                router.push("/cart");
                            }}
                            variant="outline"
                            className="w-full"
                            size="lg"
                        >
                            <ShoppingCart className="mr-2 h-5 w-5" />
                            Restore & View Cart
                        </Button>
                    </div>

                    {/* Help Section */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                            <Phone className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
                            <div>
                                <h4 className="font-medium text-blue-900">Need Help?</h4>
                                <p className="text-sm text-blue-800 mt-1">
                                    If money was deducted or you need assistance, contact our support team.
                                </p>
                                {orderId && (
                                    <p className="text-xs text-blue-700 mt-2 font-mono bg-blue-100 px-2 py-1 rounded inline-block">
                                        Order ID: {orderId}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Alternative Payment Method */}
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

export default function PaymentFailurePage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-red-600" />
            </div>
        }>
            <PaymentFailureContent />
        </Suspense>
    );
}
