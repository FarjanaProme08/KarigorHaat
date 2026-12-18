"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    Package,
    Truck,
    CheckCircle2,
    Clock,
    ArrowLeft,
    MapPin,
    Phone,
    Send,
    XCircle,
    FileText,
} from "lucide-react";
import { toast } from "sonner";

const ARTISAN_CANCEL_REASONS = [
    "Out of stock",
    "Cannot fulfill in time",
    "Product quality issue",
    "Pricing error",
    "Customer requested cancellation",
    "Other",
];

const COURIERS = [
    "Sundarban Courier",
    "RedX",
    "Pathao Courier",
    "eCourier",
    "Paperfly",
    "SA Paribahan",
    "Janani Express",
    "Other",
];

interface Order {
    _id: string;
    code: string;
    status: string;
    paymentStatus: string;
    buyerName: string;
    buyerPhone: string;
    items: Array<{
        productTitle: string;
        productCategory: string;
        quantity: number;
        unitPrice: { amount: number };
        subtotal: { amount: number };
    }>;
    totals: {
        itemsTotal: { amount: number };
        shippingFee?: { amount: number };
        grandTotal: { amount: number };
    };
    shippingAddress: {
        line1: string;
        city?: string;
        district: string;
        country: string;
    };
    statusHistory: Array<{
        status: string;
        changedAt: string;
        note?: string;
    }>;
    createdAt: string;
}

interface Shipment {
    _id: string;
    courierName: string;
    trackingNumber: string;
    status: string;
}

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    PENDING: { color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20", icon: Clock, label: "Pending" },
    PROCESSING: { color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20", icon: Clock, label: "Processing" },
    SHIPPED: { color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20", icon: Truck, label: "Shipped" },
    DELIVERED: { color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20", icon: CheckCircle2, label: "Delivered" },
    CANCELED: { color: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20", icon: Package, label: "Canceled" },
};

export default function ArtisanOrderDetailsPage() {
    const { data: session, status: authStatus } = useSession();
    const router = useRouter();
    const params = useParams();
    const orderId = params.id as string;

    const [order, setOrder] = useState<Order | null>(null);
    const [shipments, setShipments] = useState<Shipment[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showCancelDialog, setShowCancelDialog] = useState(false);
    const [selectedReason, setSelectedReason] = useState("");
    const [customReason, setCustomReason] = useState("");

    const [shipmentForm, setShipmentForm] = useState({
        courierName: "",
        trackingNumber: "",
    });

    useEffect(() => {
        if (authStatus === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (authStatus === "authenticated" && orderId) {
            if (session?.user?.role !== "ARTISAN") {
                router.push("/");
                return;
            }
            fetchOrder();
        }
    }, [authStatus, orderId]);

    const fetchOrder = async () => {
        try {
            setLoading(true);
            const response = await fetch(`/api/orders/${orderId}`);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to fetch order");
            }

            setOrder(data.data.order);
            setShipments(data.data.shipments || []);
        } catch (error: any) {
            toast.error(error.message);
            router.push("/artisan/orders");
        } finally {
            setLoading(false);
        }
    };

    const handleShipOrder = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!shipmentForm.courierName || !shipmentForm.trackingNumber) {
            toast.error("Please fill all shipment details");
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`/api/orders/${orderId}/ship`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(shipmentForm),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to ship order");
            }

            toast.success("Order marked as shipped!");
            fetchOrder();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleCancelOrder = async () => {
        const reason = selectedReason === "Other" ? customReason : selectedReason;
        if (!reason.trim()) {
            toast.error("Please select or provide a cancellation reason");
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch(`/api/orders/${orderId}/cancel`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reason }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to cancel order");
            }

            toast.success("Order cancelled!");
            setShowCancelDialog(false);
            setSelectedReason("");
            setCustomReason("");
            fetchOrder();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleProcessOrder = async () => {
        if (!confirm("Start processing this order?")) return;

        setSubmitting(true);
        try {
            const response = await fetch(`/api/orders/${orderId}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: "PROCESSING",
                    note: "Order processing started by artisan"
                }),
            });
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Failed to process order");
            }

            toast.success("Order is now processing!");
            fetchOrder();
        } catch (error: any) {
            toast.error(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleGenerateInvoice = () => {
        window.open(`/api/orders/${orderId}/invoice`, "_blank");
    };

    const getStatusConfig = (status: string) => {
        return STATUS_CONFIG[status] || { color: "bg-gray-100 text-gray-800", icon: Package, label: status };
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
        );
    }

    if (!order) return null;

    const statusConfig = getStatusConfig(order.status);
    const StatusIcon = statusConfig.icon;
    const canProcess = order.status === "PENDING";
    const canShip = order.status === "PROCESSING";
    const canCancel = ["PENDING", "PROCESSING"].includes(order.status);

    return (
        <div className="p-6 lg:p-8">
            <div className="max-w-4xl mx-auto">
                    <Link href="/artisan/orders" className="text-muted-foreground hover:text-foreground transition-colors font-medium">
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Orders
                    </Link>

                {/* Order Header */}
                <Card className="mb-6 border-border bg-card">
                    <CardContent className="p-6">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                            <div>
                            <div>
                                <h1 className="text-xl font-bold text-foreground font-mono">
                                    {order.code}
                                </h1>
                                <p className="text-sm text-muted-foreground mt-1">
                                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                    })}
                                </p>
                            </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Badge variant="outline" className={`${statusConfig.color} border shadow-xs`}>
                                    <StatusIcon className="h-3 w-3 mr-1" />
                                    {statusConfig.label}
                                </Badge>
                                <Badge variant="outline" className={order.paymentStatus === "PAID" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" : "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20"}>
                                    {order.paymentStatus === "PAID" ? "Paid" : "COD - Pending"}
                                </Badge>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Order Items */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Your Items in This Order</CardTitle>
                            </CardHeader>
                            <CardContent className="divide-y">
                                {order.items.map((item, idx) => (
                                    <div key={idx} className="py-4 first:pt-0 last:pb-0">
                                        <div className="flex justify-between">
                                            <div>
                                                <h4 className="font-bold text-foreground">{item.productTitle}</h4>
                                                <p className="text-sm text-muted-foreground">{item.productCategory}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-sm text-muted-foreground">
                                                    {item.quantity} x ৳{item.unitPrice.amount.toLocaleString()}
                                                </p>
                                                <p className="font-bold text-foreground">
                                                    ৳{item.subtotal.amount.toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>

                        {/* Process Order Button */}
                        {canProcess && (
                            <Card className="border-green-200 bg-green-50/50">
                                <CardContent className="p-4">
                                    <Button
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/10"
                                        onClick={handleProcessOrder}
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                <Package className="h-4 w-4 mr-2" />
                                                Start Processing Order
                                            </>
                                        )}
                                    </Button>
                                    <p className="text-sm text-gray-500 mt-2 text-center">
                                        Click to confirm you're working on this order
                                    </p>
                                </CardContent>
                            </Card>
                        )}

                        {/* Shipment Form */}
                        {canShip && (
                            <Card className="border-amber-500/20 bg-amber-500/5 dark:bg-amber-500/10 shadow-none">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                                        <Truck className="h-5 w-5" />
                                        Ship This Order
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleShipOrder} className="space-y-4">
                                        <div className="space-y-2">
                                            <Label htmlFor="courier" className="text-foreground font-medium">Courier Service *</Label>
                                            <Select
                                                value={shipmentForm.courierName}
                                                onValueChange={(v) => setShipmentForm((p) => ({ ...p, courierName: v }))}
                                            >
                                                <SelectTrigger className="bg-background border-border">
                                                    <SelectValue placeholder="Select courier" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {COURIERS.map((c) => (
                                                        <SelectItem key={c} value={c}>{c}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-2">
                                            <Label htmlFor="tracking" className="text-foreground font-medium">Tracking Number *</Label>
                                            <Input
                                                id="tracking"
                                                value={shipmentForm.trackingNumber}
                                                onChange={(e) => setShipmentForm((p) => ({ ...p, trackingNumber: e.target.value }))}
                                                placeholder="Enter tracking number"
                                                className="bg-background border-border"
                                            />
                                        </div>
                                        <Button
                                            type="submit"
                                            className="w-full bg-amber-600 hover:bg-amber-700 text-white shadow-md"
                                            disabled={submitting}
                                        >
                                            {submitting ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                                    Submitting...
                                                </>
                                            ) : (
                                                <>
                                                    <Send className="h-4 w-4 mr-2" />
                                                    Mark as Shipped
                                                </>
                                            )}
                                        </Button>
                                    </form>
                                </CardContent>
                            </Card>
                        )}

                        {/* Existing Shipment */}
                        {shipments.length > 0 && (
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Truck className="h-5 w-5" />
                                        Shipment Details
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {shipments.map((s) => (
                                        <div key={s._id} className="flex justify-between items-center p-3 bg-muted/50 rounded-lg border border-border">
                                            <div>
                                                <p className="font-semibold text-foreground">{s.courierName}</p>
                                                <p className="text-sm text-muted-foreground">Tracking: {s.trackingNumber}</p>
                                            </div>
                                            <Badge variant="outline" className="bg-background text-foreground border-border font-medium">{s.status}</Badge>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>
                        )}

                        {/* Cancel Order Button */}
                        {canCancel && (
                            <Button
                                className="w-full bg-red-600 hover:bg-red-700"
                                onClick={() => setShowConfirmDialog(true)}
                            >
                                <XCircle className="h-4 w-4 mr-2" />
                                Cancel Order
                            </Button>
                        )}

                        {/* Generate Invoice Button */}
                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={handleGenerateInvoice}
                        >
                            <FileText className="h-4 w-4 mr-2" />
                            Generate Invoice
                        </Button>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <MapPin className="h-5 w-5" />
                                    Delivery Address
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="text-sm space-y-2">
                                <p className="font-bold text-foreground">{order.buyerName}</p>
                                <p className="flex items-center gap-2 text-muted-foreground">
                                    <Phone className="h-4 w-4" />
                                    {order.buyerPhone}
                                </p>
                                <p className="text-muted-foreground">{order.shippingAddress.line1}</p>
                                {order.shippingAddress.city && (
                                    <p className="text-muted-foreground">{order.shippingAddress.city}</p>
                                )}
                                <p className="text-muted-foreground">
                                    {order.shippingAddress.district}, {order.shippingAddress.country}
                                </p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Order Summary</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2 text-sm">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Items Total</span>
                                    <span>৳{order.totals.itemsTotal.amount.toLocaleString()}</span>
                                </div>
                                {order.totals.shippingFee && (
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>Shipping</span>
                                        <span>৳{order.totals.shippingFee.amount.toLocaleString()}</span>
                                    </div>
                                )}
                                <div className="flex justify-between font-bold text-foreground pt-2 border-t border-border">
                                    <span>Total</span>
                                    <span className="text-amber-600 dark:text-amber-400">
                                        ৳{order.totals.grandTotal.amount.toLocaleString()}
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Timeline */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Timeline</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-3">
                                    {order.statusHistory.map((h, idx) => (
                                        <div key={idx} className="flex gap-3">
                                            <div className="w-2 h-2 rounded-full bg-amber-500 mt-2 shrink-0" />
                                            <div>
                                                <p className="font-bold text-foreground text-sm">
                                                    {getStatusConfig(h.status).label}
                                                </p>
                                                {h.note && (
                                                    <p className="text-xs text-muted-foreground">{h.note}</p>
                                                )}
                                                <p className="text-xs text-muted-foreground/60 italic">
                                                    {new Date(h.changedAt).toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>

            {/* Confirm Cancel Dialog */}
            <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-amber-600">
                            <XCircle className="h-5 w-5" />
                            Confirm Cancellation
                        </DialogTitle>
                    </DialogHeader>
                    <div className="py-4">
                        <p className="text-gray-600">
                            Are you sure you want to cancel this order? This action cannot be undone.
                        </p>
                        <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                            <p className="text-sm font-medium text-gray-900">Order #{order?.code}</p>
                            <p className="text-sm text-gray-500">
                                Total: ৳{order?.totals?.grandTotal?.amount?.toLocaleString()}
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setShowConfirmDialog(false)}
                        >
                            No, Keep Order
                        </Button>
                        <Button
                            className="bg-red-600 hover:bg-red-700"
                            onClick={() => {
                                setShowConfirmDialog(false);
                                setShowCancelDialog(true);
                            }}
                        >
                            Yes, Cancel Order
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Cancel Reason Dialog */}
            <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-red-600">
                            <XCircle className="h-5 w-5" />
                            Cancel Order
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <p className="text-sm text-gray-600">
                            Please select a reason for cancelling this order:
                        </p>
                        <div className="space-y-2">
                            {ARTISAN_CANCEL_REASONS.map((reason) => (
                                <label
                                    key={reason}
                                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${selectedReason === reason
                                        ? "border-red-500 bg-red-50"
                                        : "border-gray-200 hover:bg-gray-50"
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name="cancelReason"
                                        value={reason}
                                        checked={selectedReason === reason}
                                        onChange={(e) => setSelectedReason(e.target.value)}
                                        className="text-red-600 focus:ring-red-500"
                                    />
                                    <span className="text-sm">{reason}</span>
                                </label>
                            ))}
                        </div>
                        {selectedReason === "Other" && (
                            <Textarea
                                placeholder="Please describe your reason..."
                                value={customReason}
                                onChange={(e) => setCustomReason(e.target.value)}
                                className="mt-2"
                                rows={3}
                            />
                        )}
                    </div>
                    <DialogFooter className="gap-2">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setShowCancelDialog(false);
                                setSelectedReason("");
                                setCustomReason("");
                            }}
                        >
                            Keep Order
                        </Button>
                        <Button
                            className="bg-red-600 hover:bg-red-700"
                            onClick={handleCancelOrder}
                            disabled={submitting || (!selectedReason || (selectedReason === "Other" && !customReason.trim()))}
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                    Cancelling...
                                </>
                            ) : (
                                "Confirm Cancellation"
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
