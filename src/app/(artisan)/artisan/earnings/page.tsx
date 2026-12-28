"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Loader2,
    Wallet,
    TrendingUp,
    Clock,
    CheckCircle2,
    ArrowRight,
    Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { calculatePlatformFee, type CommissionTier } from "@/lib/commission";

interface PayoutOrder {
    orderId: string;
    orderCode: string;
    orderTotal: { amount: number };
    platformFee: { amount: number };
    artisanEarning: { amount: number };
    deliveredAt: string;
}

interface Payout {
    _id: string;
    orders: PayoutOrder[];
    totalEarnings: { amount: number };
    totalPlatformFee: { amount: number };
    netAmount: { amount: number };
    commissionTier?: CommissionTier;
    artisanId?: { commissionTier?: CommissionTier };
    status: string;
    requestedAt?: string;
    completedAt?: string;
    createdAt: string;
}

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
    PENDING: { color: "bg-amber-500/10 text-amber-700 dark:text-amber-400", label: "Pending" },
    REQUESTED: { color: "bg-blue-500/10 text-blue-700 dark:text-blue-400", label: "Requested" },
    PROCESSING: { color: "bg-purple-500/10 text-purple-700 dark:text-purple-400", label: "Processing" },
    COMPLETED: { color: "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400", label: "Completed" },
    REJECTED: { color: "bg-red-500/10 text-red-700 dark:text-red-400", label: "Rejected" },
};

export default function ArtisanEarningsPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [payouts, setPayouts] = useState<Payout[]>([]);
    const [summary, setSummary] = useState<{
        pendingAmount: number;
        pendingOrderCount: number;
    } | null>(null);
    const [loading, setLoading] = useState(true);
    const [requesting, setRequesting] = useState(false);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (status === "authenticated") {
            if (session?.user?.role !== "ARTISAN") {
                router.push("/");
                return;
            }
            fetchPayouts();
        }
    }, [status]);

    const fetchPayouts = async () => {
        try {
            setLoading(true);
            const response = await fetch("/api/payouts");
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to fetch payouts");
            }

            setPayouts(data.data.payouts || []);
            setSummary(data.data.summary);
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    const handleRequestPayout = async () => {
        if (!confirm("Request payout for your pending earnings?")) return;

        setRequesting(true);
        try {
            const response = await fetch("/api/payouts", { method: "POST" });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to request payout");
            }

            toast.success("Payout requested successfully!");
            fetchPayouts();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setRequesting(false);
        }
    };

    const getStatusConfig = (status: string) => {
        return STATUS_CONFIG[status] || { color: "bg-gray-100 text-gray-800", label: status };
    };

    // Calculate totals
    const totalEarned = payouts
        .filter((p) => p.status === "COMPLETED")
        .reduce((acc, p) => acc + p.netAmount.amount, 0);

    const resolvePayoutTier = (payout: Payout): CommissionTier => {
        const explicitTier =
            payout.commissionTier ||
            payout.artisanId?.commissionTier ||
            (session?.user as { commissionTier?: CommissionTier } | undefined)?.commissionTier;
        if (explicitTier === "women_subsidized" || explicitTier === "standard") {
            return explicitTier;
        }
        if (
            payout.totalEarnings.amount > 0 &&
            payout.totalPlatformFee.amount / payout.totalEarnings.amount <= 0.06
        ) {
            return "women_subsidized";
        }
        return "standard";
    };

    const isSubsidizedArtisan =
        (session?.user as { commissionTier?: CommissionTier } | undefined)?.commissionTier ===
            "women_subsidized" ||
        payouts.some((p) => resolvePayoutTier(p) === "women_subsidized");

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-foreground">Earnings</h1>
                    <p className="text-muted-foreground mt-1">Track your earnings and request payouts</p>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card className="bg-linear-to-br from-amber-500/90 to-amber-600/90 dark:from-amber-500/20 dark:to-amber-600/20 text-white dark:text-amber-400 border-0 shadow-md">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-amber-50 dark:text-amber-400/70 text-sm">Pending Balance</p>
                                    <p className="text-3xl font-bold mt-1">
                                        ৳{(summary?.pendingAmount || 0).toLocaleString()}
                                    </p>
                                    <p className="text-amber-50 dark:text-amber-400/70 text-sm mt-2">
                                        {summary?.pendingOrderCount || 0} orders
                                    </p>
                                </div>
                                <Wallet className="h-12 w-12 text-amber-100/50 dark:text-amber-400/30" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted-foreground text-sm">Total Earned</p>
                                    <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400 mt-1">
                                        ৳{totalEarned.toLocaleString()}
                                    </p>
                                    <p className="text-muted-foreground text-sm mt-2">After platform fees</p>
                                </div>
                                <TrendingUp className="h-12 w-12 text-indigo-500/20 dark:text-indigo-400/20" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted-foreground text-sm">Platform Fee</p>
                                    <p className="text-2xl font-bold text-foreground mt-1">
                                        {isSubsidizedArtisan ? "5% Women Artisan Discount" : "10%"}
                                    </p>
                                    <p className="text-muted-foreground text-sm mt-2">Deducted on payout</p>
                                </div>
                                <Receipt className="h-12 w-12 text-muted-foreground/20" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Request Payout Button */}
                {summary && summary.pendingAmount > 0 && !payouts.some((p) => p.status === "REQUESTED" || p.status === "PROCESSING") && (
                    <Card className="mb-8 border-amber-500/30 bg-amber-500/10">
                        <CardContent className="p-6 flex items-center justify-between">
                            <div>
                                <h3 className="font-semibold text-amber-700 dark:text-amber-400">Ready to withdraw?</h3>
                                <p className="text-sm text-amber-600 dark:text-amber-500">
                                    You have ৳{summary.pendingAmount.toLocaleString()} available for payout
                                </p>
                            </div>
                             <Button
                                onClick={handleRequestPayout}
                                disabled={requesting}
                                className="bg-amber-600 hover:bg-amber-700 text-white shadow-sm"
                            >
                                {requesting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Requesting...
                                    </>
                                ) : (
                                    <>
                                        Request Payout
                                        <ArrowRight className="h-4 w-4 ml-2" />
                                    </>
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Payout History */}
                <Card>
                    <CardHeader>
                        <CardTitle>Payout History</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {payouts.length === 0 ? (
                            <div className="text-center py-8 text-muted-foreground">
                                <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
                                <p className="text-foreground">No payout records yet</p>
                                <p className="text-sm">Complete orders to start earning</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {payouts.map((payout) => {
                                    const statusConfig = getStatusConfig(payout.status);
                                    const tier = resolvePayoutTier(payout);
                                    const grossPrice = payout.totalEarnings.amount;
                                    const calculated = calculatePlatformFee(Math.max(0, grossPrice), tier);
                                    const feeAmount =
                                        payout.totalPlatformFee?.amount !== undefined && !payout.commissionTier
                                            ? payout.totalPlatformFee.amount
                                            : calculated.feeAmount;
                                    const netPayout =
                                        payout.netAmount?.amount !== undefined && !payout.commissionTier
                                            ? payout.netAmount.amount
                                            : calculated.netPayout;
                                    const feeLabel =
                                        tier === "women_subsidized"
                                            ? "5% Women Artisan Discount"
                                            : "10%";
                                    return (
                                        <div
                                            key={payout._id}
                                            className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors"
                                        >
                                            <div className="flex items-center justify-between mb-3">
                                                <Badge className={statusConfig.color}>
                                                    {payout.status === "COMPLETED" ? (
                                                        <CheckCircle2 className="h-3 w-3 mr-1" />
                                                    ) : (
                                                        <Clock className="h-3 w-3 mr-1" />
                                                    )}
                                                    {statusConfig.label}
                                                </Badge>
                                                <span className="text-lg font-bold text-amber-600 dark:text-amber-400">
                                                    ৳{netPayout.toLocaleString()}
                                                </span>
                                            </div>

                                            <div className="text-sm text-muted-foreground space-y-1">
                                                <div className="flex justify-between">
                                                    <span>Gross Price</span>
                                                    <span className="text-foreground">৳{grossPrice.toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between text-red-600 dark:text-red-400">
                                                    <span>Platform Fee ({feeLabel})</span>
                                                    <span>-৳{feeAmount.toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between font-medium pt-1 border-t border-border">
                                                    <span className="text-foreground">Net Payout</span>
                                                    <span className="text-foreground">৳{netPayout.toLocaleString()}</span>
                                                </div>
                                            </div>

                                            <div className="mt-3 pt-3 border-t border-border">
                                                <p className="text-xs text-muted-foreground mb-2">
                                                    {payout.orders.length} order{payout.orders.length > 1 ? "s" : ""} included
                                                </p>
                                                <div className="flex flex-wrap gap-1">
                                                    {payout.orders.slice(0, 3).map((o) => (
                                                        <span
                                                            key={o.orderId}
                                                            className="text-xs bg-muted px-2 py-1 rounded text-foreground"
                                                        >
                                                            {o.orderCode}
                                                        </span>
                                                    ))}
                                                    {payout.orders.length > 3 && (
                                                        <span className="text-xs text-gray-500">
                                                            +{payout.orders.length - 3} more
                                                        </span>
                                                    )}
                                                </div>
                                            </div>

                                            {payout.completedAt && (
                                                <p className="text-xs text-green-600 mt-2">
                                                    Completed on {new Date(payout.completedAt).toLocaleDateString()}
                                                </p>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
