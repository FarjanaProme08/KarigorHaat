"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    AlertTriangle,
    CheckCircle2,
    XCircle,
    Eye,
    ShieldAlert,
    Search,
    ChevronLeft,
    ChevronRight,
    Shield,
    ShieldOff,
    User,
    Calendar,
    X,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface FraudAlert {
    _id: string;
    entityType: "ORDER" | "PAYMENT" | "USER";
    entityId: string;
    riskScore: number;
    reasonCodes: string[];
    description: string;
    status: "OPEN" | "INVESTIGATING" | "DISMISSED" | "CONFIRMED_FRAUD";
    assignedToId?: { firstName: string; lastName: string };
    resolvedAt?: string;
    resolutionNote?: string;
    createdAt: string;
}

interface AlertsData {
    alerts: FraudAlert[];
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

const STATUS_CONFIG: Record<string, { color: string; icon: any; label?: string }> = {
    OPEN: { color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: AlertTriangle, label: "Open" },
    INVESTIGATING: { color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400", icon: Search, label: "Investigating" },
    DISMISSED: { color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400", icon: XCircle, label: "Dismissed" },
    CONFIRMED_FRAUD: { color: "bg-red-500 text-white dark:bg-red-600", icon: ShieldAlert, label: "Confirmed Fraud" },
};

// ============================================================================
// Main Component
// ============================================================================

function FraudAlertsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [data, setData] = useState<AlertsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [selectedAlert, setSelectedAlert] = useState<FraudAlert | null>(null);
    const [resolutionNote, setResolutionNote] = useState("");

    // Fetch alerts
    const fetchAlerts = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(searchParams.toString());
            const res = await fetch(`/api/admin/fraud-alerts?${params.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error || "Failed to fetch alerts");
            }
        } catch (error) {
            toast.error("Failed to fetch alerts");
        } finally {
            setLoading(false);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchAlerts();
    }, [fetchAlerts]);

    // Update filter
    const updateFilter = (key: string, value: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "all") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete("page");
        router.push(`/admin/fraud-alerts?${params.toString()}`);
    };

    // Handle resolution
    const handleResolution = async (action: string) => {
        if (!selectedAlert) return;

        setActionLoading(selectedAlert._id);
        try {
            const res = await fetch("/api/admin/fraud-alerts", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    alertId: selectedAlert._id,
                    action,
                    note: resolutionNote,
                }),
            });
            const json = await res.json();
            if (json.success) {
                toast.success(json.message);
                fetchAlerts();
                setSelectedAlert(null);
                setResolutionNote("");
            } else {
                toast.error(json.error);
            }
        } catch (error) {
            toast.error("Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Pagination
    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        router.push(`/admin/fraud-alerts?${params.toString()}`);
    };

    const clearFilters = () => {
        router.push("/admin/fraud-alerts");
    };

    const hasFilters = searchParams.get("status");

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Fraud Alerts</h1>
                <p className="text-muted-foreground mt-1">
                    Monitor and resolve security alerts and suspicious activities
                </p>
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
                            <SelectItem value="OPEN">Open</SelectItem>
                            <SelectItem value="INVESTIGATING">Investigating</SelectItem>
                            <SelectItem value="DISMISSED">Dismissed</SelectItem>
                            <SelectItem value="CONFIRMED_FRAUD">Confirmed Fraud</SelectItem>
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
                </div>

                {data && (
                    <p className="mt-4 text-sm text-muted-foreground font-medium">
                        Showing{" "}
                        <span className="text-foreground font-bold">{data.alerts.length}</span>{" "}
                        of{" "}
                        <span className="text-foreground font-bold">
                            {data.pagination.total}
                        </span>{" "}
                        alerts
                    </p>
                )}
            </div>

            {/* Table */}
            <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-8 flex items-center justify-center">
                        <Loader2 className="animate-spin h-8 w-8 text-primary" />
                    </div>
                ) : data?.alerts.length === 0 ? (
                    <div className="p-8 text-center bg-background/50">
                        <Shield className="h-12 w-12 mx-auto text-muted-foreground/20 mb-4" />
                        <p className="text-muted-foreground font-medium">No fraud alerts found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-muted/50 border-b border-border">
                                <tr>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Risk Score
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Entity
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Reason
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
                                {data?.alerts.map((alert) => {
                                    const statusConfig =
                                        STATUS_CONFIG[alert.status] || STATUS_CONFIG.OPEN;
                                    const StatusIcon = statusConfig.icon;
                                    const riskColor =
                                        alert.riskScore > 80
                                            ? "text-red-500"
                                            : alert.riskScore > 50
                                                ? "text-amber-500"
                                                : "text-emerald-500";

                                    return (
                                        <tr
                                            key={alert._id}
                                            className="hover:bg-muted/30 transition-colors cursor-pointer group"
                                            onClick={() => setSelectedAlert(alert)}
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span className={`font-bold ${riskColor} text-sm`}>
                                                        {alert.riskScore}
                                                    </span>
                                                    <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden border border-border/10">
                                                        <div
                                                            className={`h-full ${alert.riskScore > 80
                                                                ? "bg-red-500"
                                                                : alert.riskScore > 50
                                                                    ? "bg-amber-500"
                                                                    : "bg-emerald-500"
                                                                }`}
                                                            style={{ width: `${alert.riskScore}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div>
                                                    <p className="text-foreground font-semibold text-sm group-hover:text-primary transition-colors">
                                                        {alert.entityType}
                                                    </p>
                                                    <p className="text-xs text-muted-foreground font-mono">
                                                        {alert.entityId.slice(-8)}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-1">
                                                    {alert.reasonCodes.slice(0, 2).map((code) => (
                                                        <Badge
                                                            key={code}
                                                            variant="outline"
                                                            className="text-[10px] border-border bg-background text-muted-foreground font-medium px-1.5 py-0"
                                                        >
                                                            {code.replace(/_/g, " ")}
                                                        </Badge>
                                                    ))}
                                                    {alert.reasonCodes.length > 2 && (
                                                        <Badge
                                                            variant="outline"
                                                            className="text-[10px] border-border bg-background text-muted-foreground font-medium px-1.5 py-0"
                                                        >
                                                            +{alert.reasonCodes.length - 2}
                                                        </Badge>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge className={`text-xs border-none shadow-none ${statusConfig.color}`}>
                                                    <StatusIcon className="h-3 w-3 mr-1" />
                                                    {statusConfig.label || alert.status}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                                                    <Calendar className="h-3.5 w-3.5 text-primary/40" />
                                                    {new Date(alert.createdAt).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all opacity-0 group-hover:opacity-100"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedAlert(alert);
                                                    }}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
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
                    <div className="px-4 py-3 border-t border-border bg-muted/20 flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Page {data.pagination.page} of {data.pagination.totalPages}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page - 1)}
                                disabled={data.pagination.page === 1}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-all"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page + 1)}
                                disabled={data.pagination.page >= data.pagination.totalPages}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 transition-all"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Details Dialog */}
            <Dialog
                open={!!selectedAlert}
                onOpenChange={(o) => {
                    if (!o) {
                        setSelectedAlert(null);
                        setResolutionNote("");
                    }
                }}
            >
                <DialogContent className="bg-card border-border max-w-2xl text-foreground shadow-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-foreground font-bold text-xl">
                            <ShieldAlert className="h-6 w-6 text-red-500" />
                            Fraud Alert Details
                        </DialogTitle>
                    </DialogHeader>

                    {selectedAlert && (
                        <div className="space-y-6">
                             {/* Risk Summary */}
                            <div className="flex items-center justify-between bg-muted/30 p-4 rounded-xl border border-border/50 shadow-inner">
                                <div>
                                    <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-1">Risk Score</p>
                                    <p
                                        className={`text-3xl font-black ${selectedAlert.riskScore > 80
                                            ? "text-red-500"
                                            : selectedAlert.riskScore > 50
                                                ? "text-amber-500"
                                                : "text-emerald-500"
                                            }`}
                                    >
                                        {selectedAlert.riskScore}/100
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-1">Status</p>
                                    <Badge
                                        className={`mt-1 border-none shadow-none text-xs font-bold ${STATUS_CONFIG[selectedAlert.status].color
                                            }`}
                                    >
                                        {selectedAlert.status.replace(/_/g, " ")}
                                    </Badge>
                                </div>
                            </div>

                             {/* Details Grid */}
                            <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                                    <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-1">Entity Type</p>
                                    <p className="text-foreground font-semibold">
                                        {selectedAlert.entityType}
                                    </p>
                                </div>
                                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                                    <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-1">Entity ID</p>
                                    <p className="text-foreground font-mono break-all font-medium">
                                        {selectedAlert.entityId}
                                    </p>
                                </div>
                                 <div className="col-span-2 bg-muted/30 p-3 rounded-lg border border-border/50">
                                    <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-2">Reason Codes</p>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedAlert.reasonCodes.map((code) => (
                                            <Badge
                                                key={code}
                                                variant="secondary"
                                                className="bg-background border border-border text-foreground font-medium text-[10px] tracking-tight"
                                            >
                                                {code}
                                            </Badge>
                                        ))}
                                    </div>
                                </div>
                            </div>

                             {/* Description */}
                            <div>
                                <p className="text-muted-foreground font-medium text-[10px] uppercase tracking-wider mb-2">Description</p>
                                <div className="bg-muted/20 p-4 rounded-xl border border-border/30 shadow-inner">
                                    <p className="text-foreground/90 text-sm leading-relaxed">
                                        {selectedAlert.description || "No description provided."}
                                    </p>
                                </div>
                            </div>

                             {/* Resolution Form */}
                            {selectedAlert.status !== "DISMISSED" &&
                                selectedAlert.status !== "CONFIRMED_FRAUD" && (
                                    <div className="space-y-4 pt-4 border-t border-border">
                                        <p className="text-foreground font-bold text-sm tracking-tight">Resolution Action</p>
                                        <Textarea
                                            placeholder="Add resolution note explaining the decision..."
                                            value={resolutionNote}
                                            onChange={(e) => setResolutionNote(e.target.value)}
                                            className="bg-background border-border text-foreground min-h-[100px] placeholder:text-muted-foreground/50 text-sm focus-visible:ring-primary shadow-inner"
                                        />
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                variant="outline"
                                                onClick={() => setSelectedAlert(null)}
                                                className="border-border hover:bg-muted font-medium transition-all"
                                            >
                                                Cancel
                                            </Button>
                                            <Button
                                                variant="outline"
                                                className="border-red-500 text-red-500 hover:bg-red-500/10 font-bold transition-all shadow-sm"
                                                onClick={() => handleResolution("confirm_fraud")}
                                                disabled={actionLoading === selectedAlert._id}
                                            >
                                                Confirm Fraud
                                            </Button>
                                            <Button
                                                className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold transition-all shadow-lg shadow-primary/20"
                                                onClick={() => handleResolution("dismiss")}
                                                disabled={actionLoading === selectedAlert._id}
                                            >
                                                Dismiss Alert
                                            </Button>
                                        </div>
                                    </div>
                                )}
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function FraudAlertsPageWrapper() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="animate-spin h-8 w-8 text-primary" />
                </div>
            }
        >
            <FraudAlertsPage />
        </Suspense>
    );
}
