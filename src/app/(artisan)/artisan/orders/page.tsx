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
  Search,
} from "lucide-react";
import { toast } from "sonner";

interface Order {
  _id: string;
  code: string;
  status: string;
  paymentStatus: string;
  buyerName: string;
  items: Array<{
    productTitle: string;
    productCategory: string;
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
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    icon: Clock,
    label: "Processing",
  },
  SHIPPED: {
    color: "bg-purple-500/10 text-purple-700 dark:text-purple-400",
    icon: Truck,
    label: "Shipped",
  },
  DELIVERED: {
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    icon: CheckCircle2,
    label: "Delivered",
  },
  CANCELLED: {
    color: "bg-red-500/10 text-red-700 dark:text-red-400",
    icon: XCircle,
    label: "Cancelled",
  },
};

export default function ArtisanOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 20,
  });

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

  const getStatusConfig = (status: string) => {
    return (
      STATUS_CONFIG[status] || {
        color: "bg-muted text-muted-foreground",
        icon: Package,
        label: status,
      }
    );
  };

  const filteredOrders = orders.filter((order) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      order.code.toLowerCase().includes(query) ||
      order.buyerName?.toLowerCase().includes(query) ||
      order.items.some((item) =>
        item.productTitle.toLowerCase().includes(query),
      )
    );
  });

  // Get unique categories from orders
  const categories = [
    ...new Set(orders.flatMap((o) => o.items.map((i) => i.productCategory))),
  ];

  if (status === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Orders</h1>
          <p className="text-muted-foreground mt-1">Manage orders for your products</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by order code, buyer, or product..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-background border-border w-full"
            />
          </div>
          <div className="grid grid-cols-2 md:flex gap-2">
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-background border-border min-w-[130px] lg:w-40"
              aria-label="Start date"
            />
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-background border-border min-w-[130px] lg:w-40"
              aria-label="End date"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full lg:w-40 bg-background border-border">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="PROCESSING">Processing</SelectItem>
              <SelectItem value="SHIPPED">Shipped</SelectItem>
              <SelectItem value="DELIVERED">Delivered</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">
                {pagination.total}
              </p>
              <p className="text-sm text-muted-foreground">Total Orders</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {orders.filter((o) => o.status === "PROCESSING").length}
              </p>
              <p className="text-sm text-muted-foreground">Processing</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {orders.filter((o) => o.status === "SHIPPED").length}
              </p>
              <p className="text-sm text-muted-foreground">Shipped</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {orders.filter((o) => o.status === "DELIVERED").length}
              </p>
              <p className="text-sm text-muted-foreground">Delivered</p>
            </CardContent>
          </Card>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-2">
                No orders found
              </h3>
              <p className="text-muted-foreground text-center">
                {searchQuery
                  ? "Try a different search"
                  : "Orders will appear here when customers buy your products"}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {filteredOrders.map((order) => {
              const statusConfig = getStatusConfig(order.status);
              const StatusIcon = statusConfig.icon;
              const needsShipping = order.status === "PROCESSING";

              return (
                <Link key={order._id} href={`/artisan/orders/${order._id}`}>
                  <Card
                    className={`hover:shadow-md transition-shadow cursor-pointer border-border bg-card ${needsShipping ? "border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10" : ""}`}
                  >
                    <CardContent className="p-4 md:p-6">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2 md:gap-3">
                            <span className="font-mono font-semibold text-foreground text-sm md:text-base">
                              {order.code}
                            </span>
                            <div className="flex flex-wrap gap-2">
                              <Badge className={`${statusConfig.color} text-[10px] md:text-xs`} variant="secondary">
                                <StatusIcon className="h-3 w-3 mr-1" />
                                {statusConfig.label}
                              </Badge>
                              {order.paymentStatus === "PAID" && (
                                <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 text-[10px] md:text-xs" variant="secondary">
                                  Paid
                                </Badge>
                              )}
                              {needsShipping && (
                                <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] md:text-xs" variant="secondary">
                                  Needs Shipping
                                </Badge>
                              )}
                            </div>
                          </div>
                          <p className="text-xs md:text-sm text-muted-foreground">
                            Buyer: {order.buyerName} •{" "}
                            {new Date(order.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0">
                          <div className="text-left md:text-right">
                            <p className="text-xs md:text-sm text-muted-foreground">
                              {order.items.length} item
                              {order.items.length > 1 ? "s" : ""}
                            </p>
                            <p className="text-base md:text-lg font-bold text-amber-600 dark:text-amber-400">
                              ৳{order.totals.grandTotal.amount.toLocaleString()}
                            </p>
                          </div>
                          <ChevronRight className="h-5 w-5 text-muted-foreground shrink-0" />
                        </div>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {order.items.slice(0, 3).map((item, idx) => (
                          <span
                            key={idx}
                            className="text-xs bg-muted text-muted-foreground px-2 py-1 rounded-md border border-border/50"
                          >
                            {item.productTitle} x{item.quantity}
                          </span>
                        ))}
                        {order.items.length > 3 && (
                          <span className="text-xs text-muted-foreground">
                            +{order.items.length - 3} more
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
            {/* Pagination footer */}
            {!loading && pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-border flex items-center justify-between bg-card rounded-xl shadow-sm">
                <p className="text-sm text-muted-foreground">
                  Showing{" "}
                  <span className="font-medium text-foreground">
                    {(page - 1) * pagination.limit + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium text-foreground">
                    {Math.min(page * pagination.limit, pagination.total)}
                  </span>{" "}
                  of <span className="font-medium text-foreground">{pagination.total}</span>{" "}
                  orders
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1 px-2">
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
                            variant={pNum === page ? "default" : "ghost"}
                            size="sm"
                            className={`h-8 w-8 p-0 ${pNum === page ? "bg-amber-600 hover:bg-amber-700" : ""}`}
                            onClick={() => setPage(pNum)}
                          >
                            {pNum}
                          </Button>
                        );
                      },
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    disabled={page === pagination.totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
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
