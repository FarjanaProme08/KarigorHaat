"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { use } from "react";
import {
    ArrowLeft,
    Package,
    Truck,
    MapPin,
    User,
    Calendar,
    CreditCard,
    CheckCircle2,
    Clock,
    XCircle,
    FileText,
    Loader2,
    Edit,
    AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OrderDetails {
    _id: string;
    code: string;
    status: string;
    paymentStatus: string;
    buyerName: string;
    buyerId: {
        firstName: string;
        lastName: string;
        email: string;
        mobile?: string;
    };
    items: Array<{
        productTitle: string;
        artisanId: {
            firstName: string;
            lastName: string;
            email: string;
        };
        quantity: number;
        unitPrice: { amount: number };
        subtotal: { amount: number };
    }>;
    totals: {
        itemsTotal: { amount: number };
        shippingFee: { amount: number };
        discount: { amount: number };
        grandTotal: { amount: number };
    };
    shippingAddress: {
        line1: string;
        city: string;
        district: string;
        postCode: string;
        country: string;
    };
    paymentMethod: string;
    createdAt: string;
}

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    PENDING: { color: "bg-amber-500/10 text-amber-600 dark:text-amber-500", icon: Clock, label: "Pending" },
    PROCESSING: { color: "bg-blue-500/10 text-blue-600 dark:text-blue-500", icon: Loader2, label: "Processing" },
    SHIPPED: { color: "bg-purple-500/10 text-purple-600 dark:text-purple-500", icon: Truck, label: "Shipped" },
    DELIVERED: { color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-500", icon: CheckCircle2, label: "Delivered" },
    CANCELED: { color: "bg-red-500/10 text-red-600 dark:text-red-500", icon: XCircle, label: "Canceled" },
};

export default function AdminOrderDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { data: session } = useSession();

    const [order, setOrder] = useState<OrderDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);
    const [updateForm, setUpdateForm] = useState({
        status: "",
        paymentStatus: "",
        note: "",
    });

    useEffect(() => {
        const fetchOrder = async () => {
            try {
                const res = await fetch(`/api/orders/${id}`);
                const data = await res.json();
                if (res.ok) {
                    setOrder(data.data.order);
                    setUpdateForm({
                        status: data.data.order.status,
                        paymentStatus: data.data.order.paymentStatus,
                        note: "",
                    });
                } else {
                    toast.error(data.message || "Failed to load order");
                }
            } catch (error) {
                toast.error("Error loading order details");
            } finally {
                setLoading(false);
            }
        };
        fetchOrder();
    }, [id]);

    const handleUpdateOrder = async () => {
        if (!order) return;
        setUpdating(true);
        try {
            const response = await fetch(`/api/orders/${order._id}/status`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: updateForm.status,
                    paymentStatus: updateForm.paymentStatus,
                    note: updateForm.note,
                }),
            });

            const data = await response.json();
            if (!response.ok) throw new Error(data.error);

            toast.success("Order updated successfully");
            // Refresh order data
            const res = await fetch(`/api/orders/${id}`);
            const updatedData = await res.json();
            if (res.ok) {
                setOrder(updatedData.data.order);
            }
        } catch (error: any) {
            toast.error(error.message || "Update failed");
        } finally {
            setUpdating(false);
        }
    };

    const handleGenerateInvoice = () => {
        window.open(`/api/orders/${id}/invoice`, "_blank");
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: "BDT",
            minimumFractionDigits: 0,
        }).format(amount);
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!order) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <AlertCircle className="h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">Order not found</p>
                <Button variant="link" onClick={() => router.back()}>
                    Go Back
                </Button>
            </div>
        );
    }

    const statusConfig = STATUS_CONFIG[order.status] || STATUS_CONFIG.PENDING;
    const StatusIcon = statusConfig.icon;

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link href="/admin/orders">
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-foreground">Order #{order.code}</h1>
                            <Badge className={`${statusConfig.color} border-0`}>
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusConfig.label}
                            </Badge>
                        </div>
                        <p className="text-muted-foreground text-sm mt-1">
                            Placed on {new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString()}
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        className="text-muted-foreground border-border hover:bg-muted"
                        onClick={handleGenerateInvoice}
                    >
                        <FileText className="h-4 w-4 mr-2" />
                        Invoice
                    </Button>

                    <Dialog>
                        <DialogTrigger asChild>
                            <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                                <Edit className="h-4 w-4 mr-2" />
                                Update Status
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-card border-border text-foreground">
                            <DialogHeader>
                                <DialogTitle>Update Order Status</DialogTitle>
                            </DialogHeader>
                            <div className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <Label>Order Status</Label>
                                    <Select
                                        value={updateForm.status}
                                        onValueChange={(v) => setUpdateForm((p) => ({ ...p, status: v }))}
                                    >
                                        <SelectTrigger className="bg-background border-border text-foreground">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {["PENDING", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELED"].map((s) => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Payment Status</Label>
                                    <Select
                                        value={updateForm.paymentStatus}
                                        onValueChange={(v) => setUpdateForm((p) => ({ ...p, paymentStatus: v }))}
                                    >
                                        <SelectTrigger className="bg-background border-border text-foreground">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {["PENDING", "PROCESSING", "PAID", "FAILED", "REFUNDED"].map((s) => (
                                                <SelectItem key={s} value={s}>{s}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Note (optional)</Label>
                                    <Input
                                        value={updateForm.note}
                                        onChange={(e) => setUpdateForm((p) => ({ ...p, note: e.target.value }))}
                                        placeholder="Add a note about this update"
                                        className="bg-background border-border text-foreground"
                                    />
                                </div>
                                <Button
                                    className="w-full bg-purple-600 hover:bg-purple-700"
                                    onClick={handleUpdateOrder}
                                    disabled={updating}
                                >
                                    {updating ? (
                                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                    ) : null}
                                    Update Order
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Items */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <Package className="h-5 w-5 text-purple-500" />
                                Order Items
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {order.items.map((item, index) => (
                                    <div key={index} className="flex flex-col sm:flex-row gap-4 p-4 rounded-lg bg-muted/30 border border-border/50">
                                        <div className="h-16 w-16 bg-muted rounded-md flex items-center justify-center shrink-0">
                                            <Package className="h-8 w-8 text-muted-foreground/50" />
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-medium text-foreground">{item.productTitle}</h3>
                                            <p className="text-sm text-muted-foreground">
                                                Artisan: {item.artisanId.firstName} {item.artisanId.lastName}
                                            </p>
                                            <div className="mt-2 text-sm text-foreground/80">
                                                {item.quantity} x {formatCurrency(item.unitPrice.amount)}
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-semibold text-foreground">
                                                {formatCurrency(item.subtotal.amount)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Separator className="my-6 bg-border" />

                            <div className="space-y-2 text-sm">
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Subtotal</span>
                                    <span>{formatCurrency(order.totals.itemsTotal.amount)}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Shipping</span>
                                    <span>{formatCurrency(order.totals.shippingFee?.amount || 0)}</span>
                                </div>
                                <div className="flex justify-between text-muted-foreground">
                                    <span>Discount</span>
                                    <span className="text-emerald-600 dark:text-emerald-400">-{formatCurrency(order.totals.discount?.amount || 0)}</span>
                                </div>
                                <Separator className="my-2 bg-border" />
                                <div className="flex justify-between text-foreground font-bold text-lg">
                                    <span>Total</span>
                                    <span>{formatCurrency(order.totals.grandTotal.amount)}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Timeline (Placeholder) */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <Clock className="h-5 w-5 text-blue-500" />
                                Order Timeline
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-6 pl-2 border-l-2 border-border ml-2">
                                <div className="relative pl-6">
                                    <div className="absolute -left-[9px] top-0 h-4 w-4 rounded-full bg-border border-2 border-background" />
                                    <p className="text-sm font-medium text-foreground">Order Placed</p>
                                    <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString()}</p>
                                </div>
                                {/* Add more timeline events here based on status changes */}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    {/* Customer Info */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <User className="h-5 w-5 text-emerald-500" />
                                Customer Details
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Name</p>
                                <p className="text-foreground font-medium">{order.buyerName}</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Email</p>
                                <p className="text-foreground">{order.buyerId.email}</p>
                            </div>
                            {order.buyerId.mobile && (
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Phone</p>
                                    <p className="text-foreground">{order.buyerId.mobile}</p>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Shipping Address */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <MapPin className="h-5 w-5 text-amber-500" />
                                Shipping Address
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {order.shippingAddress ? (
                                <div className="text-foreground/80 text-sm space-y-1">
                                    <p>{order.shippingAddress.line1}</p>
                                    <p>{order.shippingAddress.city}, {order.shippingAddress.district}</p>
                                    <p>{order.shippingAddress.postCode}</p>
                                    <p>{order.shippingAddress.country}</p>
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-sm">No shipping address provided</p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Payment Info */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <CreditCard className="h-5 w-5 text-purple-500" />
                                Payment Info
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Status</p>
                                <Badge variant={order.paymentStatus === "PAID" ? "default" : "secondary"}
                                    className={`${order.paymentStatus === "PAID" ? "bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700" : "bg-muted text-muted-foreground"} text-white`}>
                                    {order.paymentStatus}
                                </Badge>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Method</p>
                                <p className="text-foreground capitalize">{order.paymentMethod || "Online Payment"}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
