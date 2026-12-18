"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  FileText,
  User,
  Calendar,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  MessageSquare,
  Package,
  Search,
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

// ============================================================================
// Types
// ============================================================================

interface CustomOrder {
  _id: string;
  title: string;
  description: string;
  status: string;
  buyerId: { firstName: string; lastName: string; email: string };
  activeArtisanId?: { firstName: string; lastName: string };
  budgetMin?: { amount: number };
  budgetMax?: { amount: number };
  desiredDeliveryAt?: string;
  createdAt: string;
}

interface OrdersData {
  orders: CustomOrder[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface StatsData {
  totalOrders: number;
  activeCount: number;
  completedCount: number;
  totalRevenue: number;
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: any; label: string }
> = {
  WAITING_FOR_QUOTES: {
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    icon: Clock,
    label: "Waiting for Quotes",
  },
  NEGOTIATION: {
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
    icon: MessageSquare,
    label: "Negotiation",
  },
  ACTIVE: {
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    icon: CheckCircle2,
    label: "Active",
  },
  IN_PROGRESS: {
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    icon: Package,
    label: "In Progress",
  },
  COMPLETED: {
    color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    icon: CheckCircle2,
    label: "Completed",
  },
  CANCELLED: {
    color: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
    icon: XCircle,
    label: "Cancelled",
  },
  EXPIRED: {
    color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    icon: XCircle,
    label: "Expired",
  },
};

// ============================================================================
// Main Component
// ============================================================================

function CustomOrdersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<OrdersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<CustomOrder | null>(null);

  // Fetch stats
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/admin/custom-orders/stats");
      const json = await res.json();
      if (json.success) {
        setStats(json.data.stats);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Fetch orders
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/admin/custom-orders?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to fetch orders");
      }
    } catch (error) {
      toast.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Update filter
  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/admin/custom-orders?${params.toString()}`);
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/custom-orders?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push("/admin/custom-orders");
  };

  const hasFilters = searchParams.get("status");

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Custom Orders</h1>
        <p className="text-muted-foreground mt-1">
          Track and manage bespoke styling requests
        </p>
      </div>
 
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
          <p className="text-muted-foreground text-sm">Total Orders</p>
          <p className="text-2xl font-bold text-foreground mt-1">
            {statsLoading ? "..." : stats?.totalOrders || 0}
          </p>
        </div>
        <div className="bg-card rounded-xl border border-border hover:border-emerald-500/30 transition-colors p-4 shadow-sm">
          <p className="text-muted-foreground text-sm">Active & Negotiating</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
            {statsLoading ? "..." : stats?.activeCount || 0}
          </p>
        </div>
        <div className="bg-card rounded-xl border border-border hover:border-primary/30 transition-colors p-4 shadow-sm">
          <p className="text-muted-foreground text-sm">Completed</p>
          <p className="text-2xl font-bold text-primary mt-1">
            {statsLoading ? "..." : stats?.completedCount || 0}
          </p>
        </div>
        <div className="bg-card rounded-xl border border-border hover:border-blue-500/30 transition-colors p-4 shadow-sm">
          <p className="text-muted-foreground text-sm">Total Revenue</p>
          <p className="text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1">
            {statsLoading ? "..." : formatCurrency(stats?.totalRevenue || 0)}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          <Select
            value={searchParams.get("status") || "all"}
            onValueChange={(v) => updateFilter("status", v)}
          >
            <SelectTrigger className="w-[200px] bg-background border-border text-foreground focus:ring-primary">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-foreground">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="WAITING_FOR_QUOTES">
                Waiting for Quotes
              </SelectItem>
              <SelectItem value="NEGOTIATION">Negotiation</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="COMPLETED">Completed</SelectItem>
              <SelectItem value="CANCELLED">Cancelled</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={searchParams.get("fromDate") || ""}
              onChange={(e) => updateFilter("fromDate", e.target.value)}
              className="bg-background border border-border text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:light] dark:[color-scheme:dark]"
            />
            <span className="text-muted-foreground text-sm font-medium">to</span>
            <input
              type="date"
              value={searchParams.get("toDate") || ""}
              onChange={(e) => updateFilter("toDate", e.target.value)}
              className="bg-background border border-border text-foreground rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all [color-scheme:light] dark:[color-scheme:dark]"
            />
          </div>

          {(hasFilters ||
            searchParams.get("fromDate") ||
            searchParams.get("toDate")) && (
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
            <span className="text-foreground font-semibold">{data.orders.length}</span>{" "}
            of{" "}
            <span className="text-foreground font-semibold">
              {data.pagination.total}
            </span>{" "}
            orders
          </p>
        )}
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="animate-spin h-8 w-8 text-primary" />
          </div>
        ) : data?.orders.length === 0 ? (
          <div className="p-8 text-center bg-background/50">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/20 mb-4" />
            <p className="text-muted-foreground font-medium">No custom orders found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Title
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Client
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Artisan
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Budget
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
                {data?.orders.map((order) => {
                  const statusConfig =
                    STATUS_CONFIG[order.status] ||
                    STATUS_CONFIG.WAITING_FOR_QUOTES;
                  const StatusIcon = statusConfig.icon;

                  return (
                    <tr
                      key={order._id}
                      className="hover:bg-muted/30 transition-colors cursor-pointer group"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td className="px-4 py-3">
                        <p className="text-foreground font-medium line-clamp-1 group-hover:text-primary transition-colors">
                          {order.title}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold border border-primary/20">
                            {order.buyerId.firstName[0]}
                            {order.buyerId.lastName[0]}
                          </div>
                          <div>
                            <p className="text-sm text-foreground font-medium">
                              {order.buyerId.firstName} {order.buyerId.lastName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {order.activeArtisanId ? (
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xs font-bold border border-purple-500/20">
                              {order.activeArtisanId.firstName[0]}
                              {order.activeArtisanId.lastName[0]}
                            </div>
                            <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                              {order.activeArtisanId.firstName}{" "}
                              {order.activeArtisanId.lastName}
                            </p>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground/50 italic">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="text-sm text-foreground/80 font-medium">
                          {order.budgetMin ? (
                            <span>
                              {formatCurrency(order.budgetMin.amount)} -{" "}
                              {order.budgetMax
                                ? formatCurrency(order.budgetMax.amount)
                                : "Max"}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/50">Not set</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs ${statusConfig.color}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                          <Calendar className="h-3.5 w-3.5 text-primary/50" />
                          {new Date(order.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all opacity-0 group-hover:opacity-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedOrder(order);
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
                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Details Dialog */}
      <Dialog
        open={!!selectedOrder}
        onOpenChange={(o) => {
          if (!o) setSelectedOrder(null);
        }}
      >
        <DialogContent className="bg-card border-border max-w-2xl text-foreground shadow-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between text-foreground">
              <span className="text-xl font-bold">{selectedOrder?.title}</span>
              {selectedOrder && (
                <Badge
                  className={`ml-2 text-xs border-none shadow-none ${
                    STATUS_CONFIG[selectedOrder.status]?.color ||
                    STATUS_CONFIG.WAITING_FOR_QUOTES.color
                  }`}
                >
                  {selectedOrder.status.replace(/_/g, " ")}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          {selectedOrder && (
            <div className="space-y-6">
              {/* Info Grid */}
               <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                  <p className="text-muted-foreground font-medium mb-1 uppercase tracking-tight text-[10px]">Client</p>
                  <p className="text-foreground font-semibold">
                    {selectedOrder.buyerId.firstName}{" "}
                    {selectedOrder.buyerId.lastName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedOrder.buyerId.email}
                  </p>
                </div>
                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                  <p className="text-muted-foreground font-medium mb-1 uppercase tracking-tight text-[10px]">Artisan</p>
                  {selectedOrder.activeArtisanId ? (
                    <p className="text-foreground font-semibold">
                      {selectedOrder.activeArtisanId.firstName}{" "}
                      {selectedOrder.activeArtisanId.lastName}
                    </p>
                  ) : (
                    <p className="text-muted-foreground/50 italic">Unassigned</p>
                  )}
                </div>
                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                  <p className="text-muted-foreground font-medium mb-1 uppercase tracking-tight text-[10px]">Budget Range</p>
                  <p className="text-foreground font-semibold">
                    {selectedOrder.budgetMin
                      ? formatCurrency(selectedOrder.budgetMin.amount)
                      : "0"}{" "}
                    -{" "}
                    {selectedOrder.budgetMax
                      ? formatCurrency(selectedOrder.budgetMax.amount)
                      : "Max"}
                  </p>
                </div>
                <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                  <p className="text-muted-foreground font-medium mb-1 uppercase tracking-tight text-[10px]">Desired Delivery</p>
                  <p className="text-foreground font-semibold">
                    {selectedOrder.desiredDeliveryAt
                      ? new Date(
                          selectedOrder.desiredDeliveryAt,
                        ).toLocaleDateString()
                      : "Not specified"}
                  </p>
                </div>
              </div>

              {/* Description */}
              <div>
                <p className="text-muted-foreground font-medium text-xs mb-2 uppercase tracking-tight">Description</p>
                <div className="bg-muted/20 p-4 rounded-xl border border-border/50 shadow-inner">
                  <p className="text-foreground/90 text-sm whitespace-pre-wrap leading-relaxed">
                    {selectedOrder.description}
                  </p>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-border">
                <Button variant="outline" onClick={() => setSelectedOrder(null)} className="border-border hover:bg-muted font-medium transition-all">
                  Close
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function CustomOrdersPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <CustomOrdersPage />
    </Suspense>
  );
}
