"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import {
    Loader2,
    Wallet,
    Clock,
    CheckCircle2,
    XCircle,
    AlertCircle,
    FileText,
} from "lucide-react";
import { toast } from "sonner";

interface Payout {
    _id: string;
    artisanId: {
        _id: string;
        firstName: string;
        lastName: string;
        email?: string;
    };
    orders: Array<{
        orderCode: string;
        artisanEarning: { amount: number };
    }>;
    totalEarnings: { amount: number };
    totalPlatformFee: { amount: number };
    netAmount: { amount: number };
    status: string;
    requestedAt?: string;
    completedAt?: string;
    createdAt: string;
}

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    PENDING: { color: "bg-muted text-muted-foreground dark:bg-muted/50 dark:text-muted-foreground", icon: Clock, label: "Pending" },
    REQUESTED: { color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: AlertCircle, label: "Requested" },
    PROCESSING: { color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400", icon: Loader2, label: "Processing" },
    COMPLETED: { color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: CheckCircle2, label: "Completed" },
    REJECTED: { color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: XCircle, label: "Rejected" },
};

export default function AdminPayoutsPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [payouts, setPayouts] = useState<Payout[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("all");
    const [processing, setProcessing] = useState<string | null>(null);

    // Dialog states
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showReferenceDialog, setShowReferenceDialog] = useState(false);
    const [selectedPayout, setSelectedPayout] = useState<Payout | null>(null);
    const [selectedAction, setSelectedAction] = useState<"approve" | "reject" | "complete" | null>(null);
    const [transactionRef, setTransactionRef] = useState("");
    const [adminNote, setAdminNote] = useState("");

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
            fetchPayouts();
        }
    }, [status, statusFilter]);

    const fetchPayouts = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams();
            if (statusFilter !== "all") params.set("status", statusFilter);

            const response = await fetch(`/api/payouts?${params}`);
            const data = await response.json();

            if (!response.ok) throw new Error(data.error);
            setPayouts(data.data.payouts || []);
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setLoading(false);
        }
    };

    const openActionDialog = (payout: Payout, action: "approve" | "reject" | "complete") => {
        setSelectedPayout(payout);
        setSelectedAction(action);
        setTransactionRef("");
        setAdminNote("");
        setShowConfirmDialog(true);
    };

    const proceedToReference = () => {
        setShowConfirmDialog(false);
        if (selectedAction === "complete") {
            setShowReferenceDialog(true);
        } else {
            executeAction();
        }
    };

    const executeAction = async () => {
        if (!selectedPayout || !selectedAction) return;

        setShowReferenceDialog(false);
        setProcessing(selectedPayout._id);
        try {
            const response = await fetch("/api/payouts", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    payoutId: selectedPayout._id,
                    action: selectedAction,
                    transactionRef: transactionRef || undefined,
                    adminNote: adminNote || undefined,
                }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error);

            toast.success(`Payout ${selectedAction}d successfully`);
            fetchPayouts();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setProcessing(null);
            setSelectedPayout(null);
            setSelectedAction(null);
        }
    };

    const getStatusConfig = (status: string) => {
        return STATUS_CONFIG[status] || STATUS_CONFIG.PENDING;
    };

    // Calculate totals
    const totalRequested = payouts
        .filter((p) => p.status === "REQUESTED")
        .reduce((acc, p) => acc + p.netAmount.amount, 0);

    const totalProcessing = payouts
        .filter((p) => p.status === "PROCESSING")
        .reduce((acc, p) => acc + p.netAmount.amount, 0);

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    return (
        <div className="p-6 lg:p-8">
            <div className="max-w-6xl mx-auto">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold text-foreground">Artisan Payouts</h1>
                    <p className="text-muted-foreground mt-1">Manage artisan payout requests</p>
                </div>

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <Card className="border-blue-500/20 bg-blue-500/5 dark:bg-blue-950/20 ">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-blue-600 dark:text-blue-400 text-sm font-medium">Requested</p>
                                    <p className="text-2xl font-bold text-foreground">
                                        ৳{totalRequested.toLocaleString()}
                                    </p>
                                    <p className="text-sm text-blue-600/70 dark:text-blue-400/70">
                                        {payouts.filter((p) => p.status === "REQUESTED").length} requests
                                    </p>
                                </div>
                                <AlertCircle className="h-10 w-10 text-blue-500/30" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="border-purple-500/20 bg-purple-500/5 dark:bg-purple-950/20">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-purple-600 dark:text-purple-400 text-sm font-medium">Processing</p>
                                    <p className="text-2xl font-bold text-foreground">
                                        ৳{totalProcessing.toLocaleString()}
                                    </p>
                                    <p className="text-sm text-purple-600/70 dark:text-purple-400/70">
                                        {payouts.filter((p) => p.status === "PROCESSING").length} in progress
                                    </p>
                                </div>
                                <Loader2 className="h-10 w-10 text-purple-500/30" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="bg-card border-border shadow-sm">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-muted-foreground text-sm font-medium">Total Payouts</p>
                                    <p className="text-2xl font-bold text-foreground">{payouts.length}</p>
                                    <p className="text-sm text-muted-foreground font-medium uppercase text-[10px] tracking-wider mt-1">All time</p>
                                </div>
                                <Wallet className="h-10 w-10 text-muted-foreground/20" />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Filter */}
                <Card className="mb-6 bg-card border-border shadow-sm">
                    <CardContent className="p-4">
                        <div className="flex gap-4">
                            <Select value={statusFilter} onValueChange={setStatusFilter}>
                                <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary">
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent className="bg-card border-border text-foreground">
                                    <SelectItem value="all">All Status</SelectItem>
                                    <SelectItem value="REQUESTED">Requested</SelectItem>
                                    <SelectItem value="PROCESSING">Processing</SelectItem>
                                    <SelectItem value="COMPLETED">Completed</SelectItem>
                                    <SelectItem value="REJECTED">Rejected</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </CardContent>
                </Card>

                {/* Payouts List */}
                <Card className="bg-card border-border shadow-sm overflow-hidden">
                    <CardHeader className="bg-muted/50 border-b border-border mb-6">
                        <CardTitle className="text-foreground text-lg">Payout Requests</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {payouts.length === 0 ? (
                            <div className="text-center py-12 text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border m-6">
                                <Wallet className="h-12 w-12 mx-auto mb-4 text-muted-foreground/20" />
                                <p className="font-medium">No payout requests</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {payouts.map((payout) => {
                                    const statusConfig = getStatusConfig(payout.status);
                                    const StatusIcon = statusConfig.icon;
                                    const isProcessingThis = processing === payout._id;

                                    return (
                                        <div
                                            key={payout._id}
                                            className={`border rounded-xl p-4 transition-all hover:shadow-md ${payout.status === "REQUESTED" ? "border-blue-500/30 bg-blue-500/5 dark:bg-blue-950/10 shadow-blue-500/5" : "border-border bg-card shadow-sm"}`}
                                        >
                                            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                                                <div className="space-y-2">
                                                    <div className="flex items-center gap-3">
                                                        <span className="font-bold text-foreground">
                                                            {payout.artisanId.firstName} {payout.artisanId.lastName}
                                                        </span>
                                                        <Badge className={`border-none shadow-none font-bold ${statusConfig.color}`}>
                                                            <StatusIcon className="h-3 w-3 mr-1" />
                                                            {statusConfig.label}
                                                        </Badge>
                                                    </div>
                                                    {payout.artisanId.email && (
                                                        <p className="text-sm text-muted-foreground">{payout.artisanId.email}</p>
                                                    )}
                                                    <div className="flex flex-wrap gap-2 text-xs">
                                                        <span className="text-muted-foreground font-medium">
                                                            {payout.orders.length} order{payout.orders.length > 1 ? "s" : ""}
                                                        </span>
                                                        <span className="text-border">•</span>
                                                        <span className="text-muted-foreground font-medium">
                                                            Earnings: <span className="text-foreground">৳{payout.totalEarnings.amount.toLocaleString()}</span>
                                                        </span>
                                                        <span className="text-border">•</span>
                                                        <span className="text-red-600 dark:text-red-400 font-medium">
                                                            Fee: ৳{payout.totalPlatformFee.amount.toLocaleString()}
                                                        </span>
                                                    </div>
                                                    {payout.requestedAt && (
                                                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">
                                                            Requested: {new Date(payout.requestedAt).toLocaleString()}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="flex flex-col items-end gap-3">
                                                    <span className="text-xl font-black text-primary">
                                                        ৳{payout.netAmount.amount.toLocaleString()}
                                                    </span>

                                                    {payout.status === "REQUESTED" && (
                                                        <div className="flex gap-2">
                                                             <Button
                                                                size="sm"
                                                                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg shadow-primary/20"
                                                                onClick={() => openActionDialog(payout, "approve")}
                                                                disabled={isProcessingThis}
                                                            >
                                                                {isProcessingThis ? <Loader2 className="h-4 w-4 animate-spin" /> : "Approve"}
                                                            </Button>
                                                             <Button
                                                                size="sm"
                                                                variant="destructive"
                                                                className="font-bold"
                                                                onClick={() => openActionDialog(payout, "reject")}
                                                                disabled={isProcessingThis}
                                                            >
                                                                Reject
                                                            </Button>
                                                        </div>
                                                    )}

                                                    {payout.status === "PROCESSING" && (
                                                        <Button
                                                            size="sm"
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-500/20"
                                                            onClick={() => openActionDialog(payout, "complete")}
                                                            disabled={isProcessingThis}
                                                        >
                                                            {isProcessingThis ? <Loader2 className="h-4 w-4 animate-spin" /> : "Mark Complete"}
                                                        </Button>
                                                    )}

                                                    {payout.status === "COMPLETED" && payout.completedAt && (
                                                        <div className="flex flex-col items-end gap-2">
                                                            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold uppercase tracking-wider">
                                                                Completed: {new Date(payout.completedAt).toLocaleDateString()}
                                                            </span>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="border-border bg-background text-foreground hover:bg-muted font-medium transition-all"
                                                                onClick={() => window.open(`/api/payouts/${payout._id}/invoice`, "_blank")}
                                                            >
                                                                <FileText className="h-4 w-4 mr-1 text-primary/60" />
                                                                Invoice
                                                            </Button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

             {/* Confirmation Dialog */}
            <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogContent className="sm:max-w-md bg-card border-border text-foreground shadow-2xl">
                     <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-foreground font-bold">
                            {selectedAction === "approve" && <CheckCircle2 className="h-5 w-5 text-emerald-500" />}
                            {selectedAction === "reject" && <XCircle className="h-5 w-5 text-red-500" />}
                            {selectedAction === "complete" && <Wallet className="h-5 w-5 text-primary" />}
                            <span>Confirm {selectedAction === "approve" ? "Approval" : selectedAction === "reject" ? "Rejection" : "Completion"}</span>
                        </DialogTitle>
                    </DialogHeader>
                     <div className="py-4 font-medium">
                        <p className="text-muted-foreground">
                            Are you sure you want to {selectedAction} this payout request?
                        </p>
                        {selectedPayout && (
                            <div className="mt-4 p-4 bg-muted/30 rounded-xl space-y-2 border border-border/50 shadow-inner">
                                <p className="text-sm font-bold text-foreground">
                                    {selectedPayout.artisanId.firstName} {selectedPayout.artisanId.lastName}
                                </p>
                                <p className="text-xl text-primary font-black">
                                    ৳{selectedPayout.netAmount.amount.toLocaleString()}
                                </p>
                                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                                    {selectedPayout.orders.length} order(s)
                                </p>
                            </div>
                        )}
                    </div>
                     <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setShowConfirmDialog(false)}
                            className="border-border hover:bg-muted font-medium"
                        >
                            Cancel
                        </Button>
                        <Button
                            className={
                                selectedAction === "approve" ? "bg-emerald-600 hover:bg-emerald-700 text-white font-bold" :
                                    selectedAction === "reject" ? "bg-red-600 hover:bg-red-700 text-white font-bold" :
                                        "bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
                            }
                            onClick={proceedToReference}
                        >
                            Yes, {selectedAction === "approve" ? "Approve" : selectedAction === "reject" ? "Reject" : "Complete"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

             {/* Reference/Notes Dialog (for Complete action) */}
            <Dialog open={showReferenceDialog} onOpenChange={setShowReferenceDialog}>
                <DialogContent className="sm:max-w-md bg-card border-border text-foreground shadow-2xl">
                     <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-primary font-bold">
                            <Wallet className="h-5 w-5" />
                            Add Transaction Details
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                         <div className="space-y-2">
                            <label className="text-sm font-bold text-foreground">
                                Transaction Reference
                            </label>
                            <Input
                                placeholder="Enter transaction reference number"
                                value={transactionRef}
                                onChange={(e) => setTransactionRef(e.target.value)}
                                className="bg-background border-border text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary shadow-inner"
                            />
                        </div>
                         <div className="space-y-2">
                            <label className="text-sm font-bold text-foreground">
                                Admin Notes (Optional)
                            </label>
                            <Textarea
                                placeholder="Add any notes or remarks..."
                                value={adminNote}
                                onChange={(e) => setAdminNote(e.target.value)}
                                rows={3}
                                className="bg-background border-border text-foreground placeholder:text-muted-foreground/50 focus-visible:ring-primary shadow-inner"
                            />
                        </div>
                    </div>
                     <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setShowReferenceDialog(false)}
                            className="border-border hover:bg-muted font-medium"
                        >
                            Cancel
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-500/20"
                            onClick={executeAction}
                        >
                            Complete Payout
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
