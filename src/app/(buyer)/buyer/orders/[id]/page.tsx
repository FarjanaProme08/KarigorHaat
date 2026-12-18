"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Star } from "lucide-react";
import {
  Loader2,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  ArrowLeft,
  MapPin,
  Phone,
  CreditCard,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

const CANCEL_REASONS = [
  "Changed my mind",
  "Found a better price elsewhere",
  "Ordered by mistake",
  "Delivery time too long",
  "Payment issues",
  "Other",
];

interface OrderItem {
  productId: string;
  productTitle: string;
  productCategory: string;
  quantity: number;
  unitPrice: { amount: number; currency: string };
  subtotal: { amount: number; currency: string };
  artisanId?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
}

interface StatusHistory {
  status: string;
  changedAt: string;
  note?: string;
}

interface Shipment {
  _id: string;
  courierName: string;
  trackingNumber: string;
  trackingUrl?: string;
  status: string;
  createdAt: string;
}

interface Order {
  _id: string;
  code: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  buyerName: string;
  buyerPhone: string;
  items: OrderItem[];
  totals: {
    itemsTotal: { amount: number; currency: string };
    shippingFee?: { amount: number; currency: string };
    grandTotal: { amount: number; currency: string };
  };
  shippingAddress: {
    line1: string;
    city?: string;
    district: string;
    country: string;
  };
  statusHistory: StatusHistory[];
  createdAt: string;
}

const STATUS_STEPS = ["PENDING", "PROCESSING", "SHIPPED", "DELIVERED"];

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: any; label: string }
> = {
  PENDING: {
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: Clock,
    label: "Pending",
  },
  PROCESSING: {
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    icon: Package,
    label: "Processing",
  },
  SHIPPED: {
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    icon: Truck,
    label: "Shipped",
  },
  DELIVERED: {
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    icon: CheckCircle2,
    label: "Delivered",
  },
  CANCELED: {
    color: "bg-red-500/10 text-red-600 dark:text-red-400",
    icon: XCircle,
    label: "Canceled",
  },
};

export default function BuyerOrderDetailsPage() {
  const { data: session, status: authStatus } = useSession();
  const router = useRouter();
  const params = useParams();
  const orderId = params.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [selectedReason, setSelectedReason] = useState("");
  const [customReason, setCustomReason] = useState("");

  const [reviewDialog, setReviewDialog] = useState<{
    isOpen: boolean;
    subjectId: string;
    subjectType: "PRODUCT" | "ARTISAN";
    subjectName: string;
  } | null>(null);
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    titleEn: "",
    titleBn: "",
    commentEn: "",
    commentBn: "",
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (authStatus === "unauthenticated") {
      router.push("/login");
      return;
    }

    if (authStatus === "authenticated" && orderId) {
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
      router.push("/buyer/orders");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    const reason = selectedReason === "Other" ? customReason : selectedReason;
    if (!reason.trim()) {
      toast.error("Please select or provide a cancellation reason");
      return;
    }

    setCancellingOrder(true);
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

      toast.success("Order cancelled successfully!");
      setShowCancelDialog(false);
      setSelectedReason("");
      setCustomReason("");
      fetchOrder();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setCancellingOrder(false);
    }
  };

  const handleSubmitReview = async () => {
    if (!reviewDialog) return;

    try {
      setSubmittingReview(true);
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subjectId: reviewDialog.subjectId,
          subjectType: reviewDialog.subjectType,
          orderId: order?._id,
          rating: reviewForm.rating,
          title: { 
            en: reviewForm.titleEn || undefined, 
            bn: reviewForm.titleBn || undefined 
          },
          comment: { 
            en: reviewForm.commentEn || undefined, 
            bn: reviewForm.commentBn || undefined 
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data.error ||
            "Failed to submit review. You may have already reviewed this item.",
        );
      }

      toast.success("Review submitted successfully");
      setReviewDialog(null);
      setReviewForm({ 
        rating: 5, 
        titleEn: "", 
        titleBn: "", 
        commentEn: "", 
        commentBn: "",
      });
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setSubmittingReview(false);
    }
  };

  const getStatusConfig = (status: string) => {
    return (
      STATUS_CONFIG[status] || {
        color: "bg-gray-100 text-gray-800",
        icon: Package,
        label: status,
      }
    );
  };

  const getCurrentStepIndex = (status: string) => {
    const idx = STATUS_STEPS.indexOf(status);
    return idx >= 0 ? idx : 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!order) return null;

  const statusConfig = getStatusConfig(order.status);
  const StatusIcon = statusConfig.icon;
  const currentStep = getCurrentStepIndex(order.status);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Button variant="ghost" className="mb-6" asChild>
          <Link href="/buyer/orders">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Link>
        </Button>

        {/* Order Header */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold font-mono">
                  {order.code}
                </h1>
                <p className="text-sm text-muted-foreground mt-1">
                  Placed on{" "}
                  {new Date(order.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Badge className={statusConfig.color}>
                  <StatusIcon className="h-3 w-3 mr-1" />
                  {statusConfig.label}
                </Badge>
                 <Badge
                  className={
                    order.paymentStatus === "PAID"
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-0"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-0"
                  }
                  variant="outline"
                >
                  <CreditCard className="h-3 w-3 mr-1" />
                  {order.paymentStatus === "PAID" ? "Paid" : "COD"}
                </Badge>
              </div>
            </div>

            {/* Prominent Review CTA for Delivered Orders */}
            {order.status === "DELIVERED" && (
              <div className="mt-6 flex flex-col sm:flex-row items-center justify-between p-4 bg-emerald-500/5 dark:bg-emerald-500/10 rounded-lg border border-emerald-500/20 gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-card rounded-full text-emerald-600 shadow-sm border border-emerald-500/10">
                    <Star className="h-6 w-6 fill-emerald-600" />
                  </div>
                  <div>
                    <h3 className="text-foreground font-semibold">How was your product?</h3>
                    <p className="text-sm text-muted-foreground">Share your feedback and help others discover great handmade crafts.</p>
                  </div>
                </div>
                <Button 
                  className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-md whitespace-nowrap"
                  onClick={() => {
                    const firstItem = order.items[0];
                    if (firstItem) {
                      setReviewDialog({
                        isOpen: true,
                        subjectId: firstItem.productId,
                        subjectType: "PRODUCT",
                        subjectName: firstItem.productTitle,
                      });
                    }
                  }}
                >
                  <Star className="h-4 w-4 mr-2" />
                  Review Products
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Progress Timeline */}
        {!["CANCELLED", "REFUNDED"].includes(order.status) && (
          <Card className="mb-6 border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between relative">
                <div className="absolute top-4 left-0 right-0 h-1 bg-muted -z-10" />
                <div
                  className="absolute top-4 left-0 h-1 bg-emerald-500 -z-10 transition-all"
                  style={{
                    width: `${(currentStep / (STATUS_STEPS.length - 1)) * 100}%`,
                  }}
                />
                {STATUS_STEPS.map((step, idx) => {
                  const isCompleted = idx <= currentStep;
                  const stepConfig = getStatusConfig(step);
                  const StepIcon = stepConfig.icon;
                  return (
                    <div key={step} className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          isCompleted
                            ? "bg-emerald-500 text-white"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        <StepIcon className="h-4 w-4" />
                      </div>
                      <span
                        className={`mt-2 text-xs font-medium ${isCompleted ? "text-emerald-600" : "text-muted-foreground"}`}
                      >
                        {stepConfig.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Items</CardTitle>
              </CardHeader>
              <CardContent className="divide-y">
                {order.items.map((item, idx) => (
                  <div key={idx} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex justify-between">
                      <div>
                        <h4 className="font-medium text-foreground">
                          {item.productTitle}
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {item.productCategory}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">
                          {item.quantity} × ৳
                          {item.unitPrice.amount.toLocaleString()}
                        </p>
                        <p className="font-medium text-foreground">
                          ৳{item.subtotal.amount.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {/* Review Buttons - only if order is delivered */}
                    {order.status === "DELIVERED" && (
                      <div className="flex gap-2 mt-4">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            setReviewDialog({
                              isOpen: true,
                              subjectId: item.productId,
                              subjectType: "PRODUCT",
                              subjectName: item.productTitle,
                            })
                          }
                        >
                          <Star className="h-4 w-4 mr-2" />
                          Review Product
                        </Button>
                        {item.artisanId && (
                          <Button
                            size="sm"
                            variant="secondary"
                            className="bg-slate-100 hover:bg-slate-200"
                            onClick={() =>
                              setReviewDialog({
                                isOpen: true,
                                subjectId: item.artisanId!._id,
                                subjectType: "ARTISAN",
                                subjectName: `${item.artisanId!.firstName} ${item.artisanId!.lastName}`,
                              })
                            }
                          >
                            <Star className="h-4 w-4 mr-2" />
                            Review Artisan
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Shipment Info */}
            {shipments.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Truck className="h-5 w-5" />
                    Shipment Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {shipments.map((shipment) => (
                    <div key={shipment._id} className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">
                          {shipment.courierName}
                        </span>
                        <Badge>{shipment.status}</Badge>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>Tracking: {shipment.trackingNumber}</span>
                        {shipment.trackingUrl && (
                          <a
                            href={shipment.trackingUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-emerald-600 hover:underline flex items-center gap-1"
                          >
                            Track <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Status History */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Timeline</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {order.statusHistory.map((history, idx) => (
                    <div key={idx} className="flex gap-4">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 mt-2" />
                      <div>
                        <p className="font-medium text-foreground">
                          {getStatusConfig(history.status).label}
                        </p>
                        {history.note && (
                          <p className="text-sm text-muted-foreground">
                            {history.note}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground/60">
                          {new Date(history.changedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Delivery Address */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Delivery Address
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">{order.buyerName}</p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4" />
                  {order.buyerPhone}
                </p>
                <p>{order.shippingAddress.line1}</p>
                {order.shippingAddress.city && (
                  <p>{order.shippingAddress.city}</p>
                )}
                <p>
                  {order.shippingAddress.district},{" "}
                  {order.shippingAddress.country}
                </p>
              </CardContent>
            </Card>

            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span>
                    ৳{order.totals.itemsTotal.amount.toLocaleString()}
                  </span>
                </div>
                {order.totals.shippingFee && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>
                      ৳{order.totals.shippingFee.amount.toLocaleString()}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-foreground pt-2 border-t">
                  <span>Total</span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    ৳{order.totals.grandTotal.amount.toLocaleString()}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Cancel Order Button - only for PENDING orders */}
            {order.status === "PENDING" && (
              <Button
                className="w-full bg-red-600 hover:bg-red-700"
                onClick={() => setShowConfirmDialog(true)}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Cancel Order
              </Button>
            )}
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
            <p className="text-muted-foreground">
              Are you sure you want to cancel this order? This action cannot be
              undone.
            </p>
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <p className="text-sm font-medium text-foreground">
                Order #{order?.code}
              </p>
              <p className="text-sm text-muted-foreground">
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
            <p className="text-sm text-muted-foreground">
              Please select a reason for cancelling this order:
            </p>
            <div className="space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    selectedReason === reason
                      ? "border-destructive bg-destructive/10"
                      : "border-border hover:bg-accent"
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
              disabled={
                cancellingOrder ||
                !selectedReason ||
                (selectedReason === "Other" && !customReason.trim())
              }
            >
              {cancellingOrder ? (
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

      {/* Review Dialog */}
      <Dialog
        open={reviewDialog?.isOpen || false}
        onOpenChange={(open) => !open && setReviewDialog(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Review{" "}
              {reviewDialog?.subjectType === "PRODUCT" ? "Product" : "Artisan"}
            </DialogTitle>
          </DialogHeader>
           <div className="space-y-4 py-4">
            <p className="text-sm text-muted-foreground font-medium">
              {reviewDialog?.subjectName}
            </p>

            <div className="space-y-1">
              <label className="text-sm font-medium">Rating</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setReviewForm((prev) => ({ ...prev, rating: star }))
                    }
                    className="focus:outline-none transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-7 w-7 ${star <= reviewForm.rating ? "fill-yellow-400 text-yellow-400" : "text-muted-foreground/30"}`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <Tabs defaultValue="en" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="en">English</TabsTrigger>
                <TabsTrigger value="bn">বাংলা (Optional)</TabsTrigger>
              </TabsList>

              <TabsContent value="en" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="title-en">Title (Optional)</Label>
                  <Input
                    id="title-en"
                    placeholder="E.g., Great quality!"
                    value={reviewForm.titleEn}
                    onChange={(e) =>
                      setReviewForm((prev) => ({ ...prev, titleEn: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comment-en">Comment</Label>
                  <Textarea
                    id="comment-en"
                    placeholder="Share your experience..."
                    value={reviewForm.commentEn}
                    onChange={(e) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        commentEn: e.target.value,
                      }))
                    }
                    rows={4}
                  />
                </div>
              </TabsContent>

              <TabsContent value="bn" className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="title-bn">শিরোনাম (ঐচ্ছিক)</Label>
                  <Input
                    id="title-bn"
                    placeholder="যেমনঃ চমৎকার গুণমান!"
                    value={reviewForm.titleBn}
                    onChange={(e) =>
                      setReviewForm((prev) => ({ ...prev, titleBn: e.target.value }))
                    }
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="comment-bn">মন্তব্য</Label>
                  <Textarea
                    id="comment-bn"
                    placeholder="আপনার অভিজ্ঞতা শেয়ার করুন..."
                    value={reviewForm.commentBn}
                    onChange={(e) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        commentBn: e.target.value,
                      }))
                    }
                    rows={4}
                  />
                </div>
              </TabsContent>
            </Tabs>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setReviewDialog(null)}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleSubmitReview}
              disabled={submittingReview || (!reviewForm.commentEn && !reviewForm.commentBn)}
            >
              {submittingReview ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : null}
              Submit Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
