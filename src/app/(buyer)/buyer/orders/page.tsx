"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Loader2,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  ChevronRight,
  ChevronLeft,
  CreditCard,
} from "lucide-react";
import { toast } from "sonner";

interface Order {
  _id: string;
  code: string;
  status: string;
  paymentStatus: string;
  items: Array<{
    productTitle: string;
    quantity: number;
    subtotal: { amount: number; currency: string };
  }>;
  totals: {
    grandTotal: { amount: number; currency: string };
  };
  createdAt: string;
}

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: any; label: string }
> = {
  PROCESSING: {
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    icon: Clock,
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
  CANCELLED: {
    color: "bg-red-500/10 text-red-600 dark:text-red-400",
    icon: XCircle,
    label: "Cancelled",
  },
  PENDING_PAYMENT: {
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    icon: Clock,
    label: "Pending",
  },
  PAYMENT_CONFIRMED: {
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    icon: CheckCircle2,
    label: "Confirmed",
  },
};

export default function BuyerOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 20,
  });
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/buyer/orders");
      return;
    }

    if (status === "authenticated") {
      fetchOrders();
    }
  }, [status, statusFilter, page, startDate, endDate]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") {
        params.set("status", statusFilter);
      }
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      params.set("page", page.toString());

      const response = await fetch(`/api/orders?${params}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to fetch orders");
      }

      setOrders(data.data.orders || []);
      if (data.data.pagination) setPagination(data.data.pagination);
    } catch (error: any) {
      toast.error(error.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const handlePayNow = async (orderId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      setPayingOrderId(orderId);
      const response = await fetch("/api/payment/init", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to initialize payment");
      }

      // Redirect to payment gateway
      if (data.gatewayUrl) {
        window.location.href = data.gatewayUrl;
      } else {
        throw new Error("No gateway URL received");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to start payment");
      setPayingOrderId(null);
    }
  };

  const getStatusConfig = (status: string) => {
    return (
      STATUS_CONFIG[status] || {
        color: "bg-muted text-muted-foreground",
        icon: Package,
        label: status,
      }
    );
  };

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Orders</h1>
            <p className="text-muted-foreground mt-1">Track and manage your purchase history</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex gap-2">
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-36 bg-card"
                aria-label="Start date"
              />
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-36 bg-card"
                aria-label="End date"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 bg-card">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Orders</SelectItem>
                <SelectItem value="PROCESSING">Processing</SelectItem>
                <SelectItem value="SHIPPED">Shipped</SelectItem>
                <SelectItem value="DELIVERED">Delivered</SelectItem>
                <SelectItem value="CANCELED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {orders.length === 0 ? (
          <Card className="border-border/50 bg-card/50">
            <CardContent className="flex flex-col items-center justify-center py-20">
              <div className="p-4 bg-muted rounded-full mb-4">
                <Package className="h-10 w-10 text-muted-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">
                No orders discovered
              </h3>
              <p className="text-muted-foreground mb-8 text-center max-w-xs">
                Explore our collection of authentic handcrafted goods.
              </p>
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
                <Link href="/products">Start Shopping</Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusConfig = getStatusConfig(order.status);
              const StatusIcon = statusConfig.icon;

              return (
                <Link key={order._id} href={`/buyer/orders/${order._id}`}>
                  <Card className="group hover:shadow-md transition-all border-border/50 bg-card hover:bg-card/90">
                    <CardContent className="p-5 md:p-6">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono font-bold text-lg">
                              {order.code}
                            </span>
                            <Badge variant="outline" className={`${statusConfig.color} border-0`}>
                              <StatusIcon className="h-3.5 w-3.5 mr-1.5" />
                              {statusConfig.label}
                            </Badge>
                            {order.paymentStatus === "PAID" && (
                              <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                                <CheckCircle2 className="h-3 w-3 mr-1" />
                                Paid
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Ordered on {new Date(order.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric"
                              },
                            )}
                          </p>
                        </div>
                        <div className="flex items-center justify-between md:justify-end gap-6">
                          <div className="text-right">
                            <p className="text-xs text-muted-foreground font-medium uppercase tracking-tight">
                              {order.items.length} {order.items.length === 1 ? "Item" : "Items"}
                            </p>
                            <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                              ৳{order.totals.grandTotal.amount.toLocaleString()}
                            </p>
                          </div>
                          <div className="p-2 rounded-full bg-muted/30 group-hover:bg-muted/60 transition-colors">
                            <ChevronRight className="h-5 w-5 text-muted-foreground" />
                          </div>
                        </div>
                      </div>
                      
                      <div className="mt-5 flex flex-wrap gap-2.5">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <div
                            key={idx}
                            className="text-xs font-medium bg-secondary/50 text-secondary-foreground px-2.5 py-1 rounded-md border border-border/50"
                          >
                            {item.productTitle} <span className="text-muted-foreground ml-1">×{item.quantity}</span>
                          </div>
                        ))}
                        {order.items.length > 3 && (
                          <span className="text-xs text-muted-foreground font-medium flex items-center bg-muted/20 px-2 rounded-md">
                            +{order.items.length - 3} more
                          </span>
                        )}
                      </div>

                      {/* Pay Now Button for Unpaid Orders (not canceled) */}
                      {order.paymentStatus === "PENDING" &&
                        order.status !== "CANCELED" && (
                          <div className="mt-5 pt-5 border-t border-border/30">
                            <Button
                              onClick={(e) => handlePayNow(order._id, e)}
                              disabled={payingOrderId === order._id}
                              className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-500/20"
                            >
                              {payingOrderId === order._id ? (
                                <>
                                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                  Processing...
                                </>
                              ) : (
                                <>
                                  <CreditCard className="mr-2 h-4 w-4" />
                                  Complete Payment
                                </>
                              )}
                            </Button>
                          </div>
                        )}
                    </CardContent>
                  </Card>
                </Link>
              );
            })}

            {/* Pagination footer */}
            {!loading && pagination.totalPages > 1 && (
              <div className="px-6 py-4 border border-border/50 flex flex-col sm:flex-row items-center justify-between bg-card rounded-2xl shadow-sm mt-8 gap-4">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-semibold text-foreground">
                    {(page - 1) * pagination.limit + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-semibold text-foreground">
                    {Math.min(page * pagination.limit, pagination.total)}
                  </span>{" "}
                  of <span className="font-semibold text-foreground">{pagination.total}</span>{" "}
                  results
                </p>
                <div className="flex items-center gap-1.5 font-sans">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="h-9 w-9 bg-card hover:bg-accent"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  
                  {[...Array(Math.min(5, pagination.totalPages))].map(
                    (_, i) => {
                      let pNum = page;
                      if (page <= 3) pNum = i + 1;
                      else if (page >= pagination.totalPages - 2)
                        pNum = pagination.totalPages - 4 + i;
                      else pNum = page - 2 + i;

                      if (pNum > pagination.totalPages || pNum < 1)
                        return null;

                      return (
                        <Button
                          key={pNum}
                          variant={pNum === page ? "default" : "outline"}
                          size="icon"
                          className={`h-9 w-9 p-0 font-medium ${pNum === page ? "bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-500/20 text-white" : "bg-card hover:bg-accent"}`}
                          onClick={() => setPage(pNum)}
                        >
                          {pNum}
                        </Button>
                      );
                    },
                  )}
                  
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    disabled={page === pagination.totalPages}
                    className="h-9 w-9 bg-card hover:bg-accent"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
