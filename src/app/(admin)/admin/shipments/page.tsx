"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Truck,
    Search,
    ChevronLeft,
    ChevronRight,
    Eye,
    CheckCircle2,
    Clock,
    MapPin,
    Package,
    ArrowRight,
    ExternalLink,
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
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";

// ============================================================================
// Types
// ============================================================================

interface Shipment {
    _id: string;
    orderId: { code: string };
    artisanId?: { firstName: string; lastName: string };
    courierName: string;
    trackingNumber: string;
    trackingUrl?: string;
    status: string;
    statusHistory: {
        status: string;
        description: string;
        locationText: string;
        changedAt: string;
    }[];
    estimatedDeliveryAt?: string;
    createdAt: string;
}

interface ShipmentsData {
    shipments: Shipment[];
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
    CREATED: { color: "bg-muted text-muted-foreground border-border", icon: Package, label: "Created" },
    PICKED_UP: { color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20", icon: Truck, label: "Picked Up" },
    IN_TRANSIT: { color: "bg-primary/10 text-primary border-primary/20", icon: MapPin, label: "In Transit" },
    OUT_FOR_DELIVERY: { color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", icon: Truck, label: "Out for Delivery" },
    DELIVERED: { color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: CheckCircle2, label: "Delivered" },
    RETURNED: { color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20", icon: ArrowRight, label: "Returned" },
    CANCELLED: { color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20", icon: X, label: "Cancelled" },
};

// ============================================================================
// Main Component
// ============================================================================

function ShipmentsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [data, setData] = useState<ShipmentsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(
        null
    );

    // Update states
    const [updateStatus, setUpdateStatus] = useState("");
    const [updateLocation, setUpdateLocation] = useState("");
    const [updateNote, setUpdateNote] = useState("");

    // Fetch shipments
    const fetchShipments = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(searchParams.toString());
            const res = await fetch(`/api/admin/shipments?${params.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error || "Failed to fetch shipments");
            }
        } catch (error) {
            toast.error("Failed to fetch shipments");
        } finally {
            setLoading(false);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchShipments();
    }, [fetchShipments]);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            if (search) {
                params.set("search", search);
            } else {
                params.delete("search");
            }
            params.delete("page");
            router.push(`/admin/shipments?${params.toString()}`);
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    // Update filter
    const updateFilter = (key: string, value: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "all") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete("page");
        router.push(`/admin/shipments?${params.toString()}`);
    };

    // Handle status update
    const handleUpdate = async () => {
        if (!selectedShipment) return;

        setActionLoading(selectedShipment._id);
        try {
            const res = await fetch("/api/admin/shipments", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    shipmentId: selectedShipment._id,
                    status: updateStatus || undefined,
                    locationText: updateLocation,
                    description: updateNote,
                }),
            });
            const json = await res.json();
            if (json.success) {
                toast.success(json.message);
                fetchShipments();
                setSelectedShipment(json.data.shipment);
                setUpdateStatus("");
                setUpdateLocation("");
                setUpdateNote("");
            } else {
                toast.error(json.error);
            }
        } catch (error) {
            toast.error("Update failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Pagination
    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        router.push(`/admin/shipments?${params.toString()}`);
    };

    const clearFilters = () => {
        setSearch("");
        router.push("/admin/shipments");
    };

    const hasFilters = searchParams.get("search") || searchParams.get("status");

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Shipments</h1>
                <p className="text-muted-foreground mt-1">
                    Track logistics and delivery status
                </p>
            </div>

            {/* Filters */}
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-4">
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search by tracking number..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-colors"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    {/* Status Filter */}
                    <Select
                        value={searchParams.get("status") || "all"}
                        onValueChange={(v) => updateFilter("status", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="CREATED">Created</SelectItem>
                            <SelectItem value="PICKED_UP">Picked Up</SelectItem>
                            <SelectItem value="IN_TRANSIT">In Transit</SelectItem>
                            <SelectItem value="OUT_FOR_DELIVERY">Out for Delivery</SelectItem>
                            <SelectItem value="DELIVERED">Delivered</SelectItem>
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
                    <p className="mt-4 text-sm text-muted-foreground">
                        Showing{" "}
                        <span className="text-foreground font-medium">{data.shipments.length}</span>{" "}
                        of{" "}
                        <span className="text-foreground font-medium">
                            {data.pagination.total}
                        </span>{" "}
                        shipments
                    </p>
                )}
            </div>

            {/* Table */}
            <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-8 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : data?.shipments.length === 0 ? (
                    <div className="p-8 text-center bg-card">
                        <Truck className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                        <p className="text-muted-foreground font-medium">No shipments found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-muted/50 border-b border-border">
                                <tr>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Order Code
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Tracking
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Courier
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Last Update
                                    </th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {data?.shipments.map((shipment) => {
                                    const statusConfig =
                                        STATUS_CONFIG[shipment.status] || STATUS_CONFIG.CREATED;
                                    const StatusIcon = statusConfig.icon;

                                    return (
                                        <tr
                                            key={shipment._id}
                                            className="hover:bg-muted/30 transition-colors cursor-pointer group"
                                            onClick={() => setSelectedShipment(shipment)}
                                        >
                                            <td className="px-4 py-3">
                                                <p className="text-foreground font-semibold font-mono tracking-tight">
                                                    {shipment.orderId.code}
                                                </p>
                                                {shipment.artisanId && (
                                                    <p className="text-xs text-muted-foreground">
                                                        by {shipment.artisanId.firstName} {shipment.artisanId.lastName}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm text-foreground/80 font-mono">
                                                        {shipment.trackingNumber}
                                                    </span>
                                                    {shipment.trackingUrl && (
                                                         <a
                                                             href={shipment.trackingUrl}
                                                             target="_blank"
                                                             rel="noreferrer"
                                                             onClick={(e) => e.stopPropagation()}
                                                             className="text-primary hover:text-primary-foreground hover:bg-primary/20 p-1 rounded transition-colors"
                                                         >
                                                             <ExternalLink className="h-3 w-3" />
                                                         </a>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-sm text-foreground/80">
                                                    {shipment.courierName}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                 <Badge variant="outline" className={`text-[10px] uppercase font-bold tracking-wider ${statusConfig.color}`}>
                                                     <StatusIcon className="h-3 w-3 mr-1" />
                                                     {statusConfig.label}
                                                 </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                                    <Clock className="h-3.5 w-3.5" />
                                                    {new Date(
                                                        shipment.statusHistory[shipment.statusHistory.length - 1]?.changedAt ||
                                                        shipment.createdAt
                                                    ).toLocaleDateString()}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-muted-foreground hover:text-foreground hover:bg-muted"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedShipment(shipment);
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
                    <div className="px-4 py-3 border-t border-border flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Page {data.pagination.page} of {data.pagination.totalPages}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page - 1)}
                                disabled={data.pagination.page === 1}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-50"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page + 1)}
                                disabled={data.pagination.page >= data.pagination.totalPages}
                                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-50"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Details Dialog */}
            <Dialog
                open={!!selectedShipment}
                onOpenChange={(o) => {
                    if (!o) {
                        setSelectedShipment(null);
                        setUpdateStatus("");
                        setUpdateLocation("");
                        setUpdateNote("");
                    }
                }}
            >
                <DialogContent className="bg-card border-border text-foreground max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between text-foreground">
                            <span>Shipment Details</span>
                            {selectedShipment && (
                                 <Badge
                                    variant="outline"
                                    className={`ml-2 text-[10px] uppercase font-bold tracking-wider ${STATUS_CONFIG[selectedShipment.status]?.color
                                        }`}
                                >
                                    {STATUS_CONFIG[selectedShipment.status]?.label}
                                </Badge>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedShipment && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                                <div>
                                    <p className="text-muted-foreground">Order Code</p>
                                    <p className="text-foreground font-mono font-medium">{selectedShipment.orderId.code}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Tracking Number</p>
                                    <p className="text-foreground font-mono font-medium">{selectedShipment.trackingNumber}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Courier</p>
                                    <p className="text-foreground font-medium">{selectedShipment.courierName}</p>
                                </div>
                                {selectedShipment.trackingUrl && (
                                    <div>
                                        <p className="text-muted-foreground">Tracking URL</p>
                                         <a href={selectedShipment.trackingUrl} target="_blank" className="text-primary hover:text-primary/80 hover:underline truncate block transition-colors">
                                             {selectedShipment.trackingUrl}
                                         </a>
                                    </div>
                                )}
                            </div>

                            {/* Update Form */}
                            <div className="bg-muted/30 p-4 rounded-lg border border-border space-y-4">
                                <h4 className="text-foreground font-semibold text-sm">Update Status</h4>
                                <div className="grid grid-cols-2 gap-3">
                                    <Select value={updateStatus} onValueChange={setUpdateStatus}>
                                         <SelectTrigger className="bg-background border-border text-foreground focus:ring-primary">
                                             <SelectValue placeholder="Select New Status" />
                                         </SelectTrigger>
                                        <SelectContent className="bg-card border-border text-foreground">
                                            <SelectItem value="PICKED_UP" className="hover:bg-muted">Picked Up</SelectItem>
                                            <SelectItem value="IN_TRANSIT" className="hover:bg-muted">In Transit</SelectItem>
                                            <SelectItem value="OUT_FOR_DELIVERY" className="hover:bg-muted">Out for Delivery</SelectItem>
                                            <SelectItem value="DELIVERED" className="hover:bg-muted">Delivered</SelectItem>
                                            <SelectItem value="RETURNED" className="hover:bg-muted">Returned</SelectItem>
                                        </SelectContent>
                                    </Select>
                                     <Input
                                         placeholder="Location (e.g. Dhaka hub)"
                                         value={updateLocation}
                                         onChange={(e) => setUpdateLocation(e.target.value)}
                                         className="bg-background border-border text-foreground focus-visible:ring-primary"
                                     />
                                </div>
                                 <Textarea
                                     placeholder="Additional notes..."
                                     value={updateNote}
                                     onChange={(e) => setUpdateNote(e.target.value)}
                                     className="bg-background border-border text-foreground h-20 focus-visible:ring-primary"
                                 />
                                <div className="flex justify-end">
                                     <Button
                                         onClick={handleUpdate}
                                         disabled={actionLoading === selectedShipment._id || (!updateStatus && !updateLocation && !updateNote)}
                                         className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                                     >
                                         Update Shipment
                                     </Button>
                                </div>
                            </div>

                            {/* History Timeline */}
                            <div>
                                <p className="text-muted-foreground font-medium text-sm mb-4">Timeline</p>
                                <div className="relative border-l border-border ml-2 space-y-6">
                                    {selectedShipment.statusHistory.slice().reverse().map((event, idx) => (
                                        <div key={idx} className="ml-6 relative">
                                            <div className="absolute -left-[30px] h-3 w-3 rounded-full bg-border border-2 border-background" />
                                            <div className="bg-muted/10 p-3 rounded-lg border border-border/50">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-foreground font-semibold text-sm">
                                                        {STATUS_CONFIG[event.status]?.label || event.status}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {new Date(event.changedAt).toLocaleString()}
                                                    </span>
                                                </div>
                                                {event.locationText && (
                                                    <div className="flex items-center gap-1.5 text-muted-foreground text-xs mb-1.5 font-medium">
                                                         <MapPin className="h-3 w-3 text-primary" />
                                                         {event.locationText}
                                                     </div>
                                                )}
                                                {event.description && (
                                                    <p className="text-foreground/80 text-sm leading-relaxed">{event.description}</p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function ShipmentsPageWrapper() {
    return (
         <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="animate-spin h-8 w-8 text-primary" />
                </div>
            }
        >
            <ShipmentsPage />
        </Suspense>
    );
}
