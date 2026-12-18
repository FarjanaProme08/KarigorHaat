"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Loader2,
    TrendingUp,
    Package,
    Truck,
    CheckCircle2,
    DollarSign,
    Users,
} from "lucide-react";
import { toast } from "sonner";

interface Stats {
    totalOrders: number;
    ordersByStatus: Record<string, number>;
    totalRevenue: number;
    totalPlatformFees: number;
    payoutStats: {
        pending: number;
        requested: number;
        completed: number;
    };
}

export default function AdminSalesReportsPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [orders, setOrders] = useState<any[]>([]);
    const [payouts, setPayouts] = useState<any[]>([]);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (status === "authenticated") {
            if (session?.user?.role !== "ADMIN") {
                router.push("/");
                return;
            }
            fetchData();
        }
    }, [status]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [ordersRes, payoutsRes] = await Promise.all([
                fetch("/api/orders"),
                fetch("/api/payouts"),
            ]);

            const ordersData = await ordersRes.json();
            const payoutsData = await payoutsRes.json();

            if (ordersRes.ok) setOrders(ordersData.data.orders || []);
            if (payoutsRes.ok) setPayouts(payoutsData.data.payouts || []);
        } catch (error: any) {
            toast.error("Failed to load reports");
        } finally {
            setLoading(false);
        }
    };

    // Calculate stats
    const stats = {
        totalOrders: orders.length,
        processingOrders: orders.filter((o) => o.status === "PROCESSING").length,
        shippedOrders: orders.filter((o) => o.status === "SHIPPED").length,
        deliveredOrders: orders.filter((o) => o.status === "DELIVERED").length,
        cancelledOrders: orders.filter((o) => o.status === "CANCELLED").length,
        paidOrders: orders.filter((o) => o.paymentStatus === "PAID").length,
        pendingPayment: orders.filter((o) => o.paymentStatus === "PENDING").length,
        totalRevenue: orders.reduce((acc, o) => acc + (o.totals?.grandTotal?.amount || 0), 0),
        totalPlatformFees: payouts
            .filter((p) => p.status === "COMPLETED")
            .reduce((acc, p) => acc + (p.totalPlatformFee?.amount || 0), 0),
        pendingPayouts: payouts
            .filter((p) => ["PENDING", "REQUESTED", "PROCESSING"].includes(p.status))
            .reduce((acc, p) => acc + (p.netAmount?.amount || 0), 0),
        completedPayouts: payouts
            .filter((p) => p.status === "COMPLETED")
            .reduce((acc, p) => acc + (p.netAmount?.amount || 0), 0),
    };

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-purple-600" />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-white">Sales Reports</h1>
                    <p className="text-slate-400 mt-1">Platform performance overview</p>
                </div>

                {/* Revenue Section */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card className="border-purple-500/30 bg-purple-500/10">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-purple-400 text-sm">Total Revenue</p>
                                    <p className="text-3xl font-bold mt-1 text-white">
                                        ৳{stats.totalRevenue.toLocaleString()}
                                    </p>
                                    <p className="text-purple-300 text-sm mt-2">
                                        From {stats.totalOrders} orders
                                    </p>
                                </div>
                                <TrendingUp className="h-12 w-12 text-purple-500/50" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-emerald-500/30 bg-emerald-500/10">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-emerald-400 text-sm">Platform Earnings</p>
                                    <p className="text-3xl font-bold mt-1 text-white">
                                        ৳{stats.totalPlatformFees.toLocaleString()}
                                    </p>
                                    <p className="text-emerald-300 text-sm mt-2">10% commission</p>
                                </div>
                                <DollarSign className="h-12 w-12 text-emerald-500/50" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-amber-500/30 bg-amber-500/10">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-amber-400 text-sm">Paid to Artisans</p>
                                    <p className="text-3xl font-bold mt-1 text-white">
                                        ৳{stats.completedPayouts.toLocaleString()}
                                    </p>
                                    <p className="text-amber-300 text-sm mt-2">Completed payouts</p>
                                </div>
                                <Users className="h-12 w-12 text-amber-500/50" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Order Stats */}
                <Card className="mb-8 bg-slate-800/50 border-slate-700">
                    <CardHeader>
                        <CardTitle className="text-white">Order Statistics</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                            <div className="text-center p-4 bg-slate-900/50 border border-slate-700 rounded-lg">
                                <Package className="h-8 w-8 mx-auto text-slate-500 mb-2" />
                                <p className="text-2xl font-bold text-white">{stats.totalOrders}</p>
                                <p className="text-sm text-slate-400">Total Orders</p>
                            </div>
                            <div className="text-center p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                <Package className="h-8 w-8 mx-auto text-blue-500 mb-2" />
                                <p className="text-2xl font-bold text-blue-400">{stats.processingOrders}</p>
                                <p className="text-sm text-blue-500">Processing</p>
                            </div>
                            <div className="text-center p-4 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                                <Truck className="h-8 w-8 mx-auto text-purple-500 mb-2" />
                                <p className="text-2xl font-bold text-purple-400">{stats.shippedOrders}</p>
                                <p className="text-sm text-purple-500">Shipped</p>
                            </div>
                            <div className="text-center p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                <CheckCircle2 className="h-8 w-8 mx-auto text-emerald-500 mb-2" />
                                <p className="text-2xl font-bold text-emerald-400">{stats.deliveredOrders}</p>
                                <p className="text-sm text-emerald-500">Delivered</p>
                            </div>
                            <div className="text-center p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
                                <Package className="h-8 w-8 mx-auto text-red-500 mb-2" />
                                <p className="text-2xl font-bold text-red-400">{stats.cancelledOrders}</p>
                                <p className="text-sm text-red-500">Cancelled</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Payment Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white">Payment Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                                    <div>
                                        <p className="font-medium text-amber-400">Pending Payment</p>
                                        <p className="text-sm text-amber-500">Awaiting COD collection</p>
                                    </div>
                                    <p className="text-2xl font-bold text-amber-400">{stats.pendingPayment}</p>
                                </div>
                                <div className="flex items-center justify-between p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                    <div>
                                        <p className="font-medium text-emerald-400">Paid</p>
                                        <p className="text-sm text-emerald-500">Payment received</p>
                                    </div>
                                    <p className="text-2xl font-bold text-emerald-400">{stats.paidOrders}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white">Payout Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                                    <div>
                                        <p className="font-medium text-blue-400">Pending Payouts</p>
                                        <p className="text-sm text-blue-500">Awaiting request/approval</p>
                                    </div>
                                    <p className="text-xl font-bold text-blue-400">
                                        ৳{stats.pendingPayouts.toLocaleString()}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                                    <div>
                                        <p className="font-medium text-emerald-400">Completed Payouts</p>
                                        <p className="text-sm text-emerald-500">Paid to artisans</p>
                                    </div>
                                    <p className="text-xl font-bold text-emerald-400">
                                        ৳{stats.completedPayouts.toLocaleString()}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
