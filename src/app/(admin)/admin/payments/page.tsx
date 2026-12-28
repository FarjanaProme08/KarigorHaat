"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    CreditCard,
    DollarSign,
    Calendar,
    Search,
    ChevronLeft,
    ChevronRight,
    Download,
    CheckCircle2,
    XCircle,
    Clock,
    RotateCcw,
    Wallet,
    X,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface Payment {
    _id: string;
    amount: { amount: number; currency: string };
    status: string;
    gateway: string;
    mfsProvider?: string;
    payerId?: { firstName: string; lastName: string; email: string };
    gatewayPaymentId?: string;
    isRefund?: boolean;
    refundedPaymentId?: string;
    createdAt: string;
}

interface PaymentsData {
    payments: Payment[];
    stats: { totalRevenue: number };
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    PAID: { color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: CheckCircle2, label: "Paid" },
    PENDING: { color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: Clock, label: "Pending" },
    CAPTURED: { color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400", icon: CheckCircle2, label: "Captured" },
    FAILED: { color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: XCircle, label: "Failed" },
    REFUNDED: { color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400", icon: RotateCcw, label: "Refunded" },
};

// ============================================================================
// Main Component
// ============================================================================

function PaymentsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [data, setData] = useState<PaymentsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [refundTarget, setRefundTarget] = useState<Payment | null>(null);
    const [refundAmount, setRefundAmount] = useState("");
    const [refundReason, setRefundReason] = useState("");
    const [refunding, setRefunding] = useState(false);

    // Fetch payments
    const fetchPayments = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(searchParams.toString());
            const res = await fetch(`/api/admin/payments?${params.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error || "Failed to fetch payments");
            }
        } catch (error) {
            toast.error("Failed to fetch payments");
        } finally {
            setLoading(false);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchPayments();
    }, [fetchPayments]);

    // Update filter
    const updateFilter = (key: string, value: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "all") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete("page");
        router.push(`/admin/payments?${params.toString()}`);
    };

    // Pagination
    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        router.push(`/admin/payments?${params.toString()}`);
    };

    const clearFilters = () => {
        router.push("/admin/payments");
    };

    const hasFilters = searchParams.get("status") || searchParams.get("gateway");

    const formatCurrency = (amount: number, currency = "BDT") => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: currency,
            minimumFractionDigits: 0,
        }).format(amount);
    };

    const handleExportCsv = () => {
        if (!data?.payments.length) {
            toast.error("No payments available to export");
            return;
        }
        const headers = ["Transaction ID", "Payer", "Email", "Amount", "Currency", "Method", "Status", "Date"];
        const rows = data.payments.map((p) => [
            p.gatewayPaymentId || p._id,
            p.payerId ? `${p.payerId.firstName} ${p.payerId.lastName}` : "Guest / Unknown",
            p.payerId?.email || "",
            String(p.amount.amount),
            p.amount.currency || "BDT",
            p.mfsProvider || p.gateway,
            p.status,
            new Date(p.createdAt).toISOString(),
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `karigorhaat-payments-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        toast.success("Payments exported to CSV");
    };

    const openRefundModal = (payment: Payment) => {
        setRefundTarget(payment);
        setRefundAmount(String(payment.amount.amount));
        setRefundReason("");
    };

    const handleRefund = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!refundTarget) return;
        const parsedAmount = Number(refundAmount);
        if (!Number.isFinite(parsedAmount) || parsedAmount <= 0 || parsedAmount > refundTarget.amount.amount) {
            toast.error(`Enter a valid amount up to ${refundTarget.amount.amount}`);
            return;
        }
        setRefunding(true);
        try {
            const res = await fetch("/api/payment/refund", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    paymentId: refundTarget._id,
                    refundAmount: parsedAmount,
                    refundReason: refundReason.trim() || "Admin initiated refund",
                }),
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || json.message || "Refund failed");
            }
            toast.success("Refund initiated successfully");
            setRefundTarget(null);
            await fetchPayments();
        } catch (err: any) {
            toast.error(err.message || "Failed to process refund");
        } finally {
            setRefunding(false);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Payments</h1>
                <p className="text-muted-foreground mt-1">
                    Monitor revenue and incoming transactions
                </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-card border-border shadow-sm">
                    <CardContent className="p-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-slate-400 text-sm font-medium">
                                    Total Revenue
                                </p>
                                <p className="text-2xl font-bold text-white mt-1">
                                    {loading
                                        ? "..."
                                        : formatCurrency(data?.stats.totalRevenue || 0)}
                                </p>
                            </div>
                            <div className="h-10 w-10 bg-indigo-500/20 rounded-lg flex items-center justify-center">
                                <DollarSign className="h-5 w-5 text-indigo-400" />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters */}
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-4">
                    <Select
                        value={searchParams.get("status") || "all"}
                        onValueChange={(v) => updateFilter("status", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border text-foreground">
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="PAID">Paid</SelectItem>
                            <SelectItem value="CAPTURED">Captured</SelectItem>
                            <SelectItem value="PENDING">Pending</SelectItem>
                            <SelectItem value="FAILED">Failed</SelectItem>
                            <SelectItem value="REFUNDED">Refunded</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={searchParams.get("gateway") || "all"}
                        onValueChange={(v) => updateFilter("gateway", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary">
                            <SelectValue placeholder="All Gateways" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border text-foreground">
                            <SelectItem value="all">All Gateways</SelectItem>
                            <SelectItem value="SSLCOMMERZ">SSLCommerz</SelectItem>
                            <SelectItem value="BKASH">bKash</SelectItem>
                            <SelectItem value="NAGAD">Nagad</SelectItem>
                            <SelectItem value="MANUAL">Manual</SelectItem>
                        </SelectContent>
                    </Select>

                    {hasFilters && (
                        <Button
                            variant="ghost"
                            onClick={clearFilters}
                            className="text-muted-foreground hover:text-foreground hover:bg-muted"
                        >
                            <X className="h-4 w-4 mr-1" />
                            Clear
                        </Button>
                    )}

                    <Button
                        variant="outline"
                        onClick={handleExportCsv}
                        disabled={!data?.payments.length}
                        className="ml-auto border-border bg-background text-foreground hover:bg-muted transition-colors"
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Export
                    </Button>
                </div>

                {data && (
                    <p className="mt-4 text-sm text-muted-foreground font-medium">
                        Showing{" "}
                        <span className="text-foreground font-bold">{data.payments.length}</span>{" "}
                        of{" "}
                        <span className="text-foreground font-bold">
                            {data.pagination.total}
                        </span>{" "}
                        transactions
                    </p>
                )}
            </div>

            {/* Table */}
            <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-8 flex items-center justify-center">
                        <Loader2 className="animate-spin h-8 w-8 text-primary" />
                    </div>
                ) : data?.payments.length === 0 ? (
                    <div className="p-8 text-center bg-background/50">
                        <CreditCard className="h-12 w-12 mx-auto text-muted-foreground/20 mb-4" />
                        <p className="text-muted-foreground font-medium">No payments found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-muted/50 border-b border-border">
                                <tr>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Transaction ID
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Payer
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Amount
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Method
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Date
                                    </th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border/50">
                                {data?.payments.map((payment) => {
                                    const statusConfig =
                                        STATUS_CONFIG[payment.status] || STATUS_CONFIG.PENDING;
                                    const StatusIcon = statusConfig.icon;

                                    return (
                                        <tr
                                            key={payment._id}
                                            className="hover:bg-muted/30 transition-colors group"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="font-mono text-xs text-muted-foreground group-hover:text-primary transition-colors">
                                                    {payment.gatewayPaymentId || payment._id}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                {payment.payerId ? (
                                                    <div>
                                                        <p className="text-sm text-foreground font-semibold group-hover:text-primary transition-colors">
                                                            {payment.payerId.firstName} {payment.payerId.lastName}
                                                        </p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {payment.payerId.email}
                                                        </p>
                                                    </div>
                                                ) : (
                                                    <span className="text-sm text-muted-foreground/60 italic">Guest / Unknown</span>
                                                )}

                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-foreground font-bold group-hover:text-primary transition-colors">
                                                    {formatCurrency(payment.amount.amount, payment.amount.currency)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <Wallet className="h-4 w-4 text-muted-foreground/40 group-hover:text-primary/50 transition-colors" />
                                                    <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                                                        {payment.mfsProvider || payment.gateway}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge className={`text-xs border-none shadow-none font-bold ${statusConfig.color}`}>
                                                    <StatusIcon className="h-3 w-3 mr-1" />
                                                    {statusConfig.label}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                                                    <Calendar className="h-3.5 w-3.5 text-primary/40" />
                                                    {new Date(payment.createdAt).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                {payment.status === "PAID" && !payment.isRefund && !payment.refundedPaymentId ? (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => openRefundModal(payment)}
                                                        className="border-orange-500/30 text-orange-600 hover:bg-orange-500/10"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                                                        Refund
                                                    </Button>
                                                ) : (
                                                    <span className="text-xs text-muted-foreground">-</span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {data && data.pagination.totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-slate-700 flex items-center justify-between">
                        <p className="text-sm text-slate-400">
                            Page {data.pagination.page} of {data.pagination.totalPages}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page - 1)}
                                disabled={data.pagination.page === 1}
                                className="text-slate-400 hover:text-white disabled:opacity-50"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page + 1)}
                                disabled={data.pagination.page >= data.pagination.totalPages}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-all font-medium"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            <Dialog open={!!refundTarget} onOpenChange={(open) => !open && setRefundTarget(null)}>
                <DialogContent className="bg-card border-border text-foreground sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Issue Payment Refund</DialogTitle>
                        <DialogDescription>
                            Refund transaction{" "}
                            <span className="font-mono text-xs text-foreground">
                                {refundTarget?.gatewayPaymentId || refundTarget?._id}
                            </span>
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleRefund} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="refundAmount">
                                Refund Amount ({refundTarget?.amount.currency || "BDT"})
                            </Label>
                            <Input
                                id="refundAmount"
                                type="number"
                                step="0.01"
                                min="1"
                                max={refundTarget?.amount.amount}
                                value={refundAmount}
                                onChange={(e) => setRefundAmount(e.target.value)}
                                required
                            />
                            <p className="text-xs text-muted-foreground">
                                Max refundable:{" "}
                                {refundTarget
                                    ? formatCurrency(refundTarget.amount.amount, refundTarget.amount.currency)
                                    : ""}
                            </p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="refundReason">Reason</Label>
                            <Input
                                id="refundReason"
                                placeholder="e.g. Buyer requested cancellation"
                                value={refundReason}
                                onChange={(e) => setRefundReason(e.target.value)}
                                required
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={() => setRefundTarget(null)}
                                disabled={refunding}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={refunding}
                                className="bg-orange-600 hover:bg-orange-700 text-white"
                            >
                                {refunding && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                                Confirm Refund
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function PaymentsPageWrapper() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full" />
                </div>
            }
        >
            <PaymentsPage />
        </Suspense>
    );
}
