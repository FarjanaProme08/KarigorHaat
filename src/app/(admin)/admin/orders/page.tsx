"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Loader2,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Edit,
  CreditCard,
  FileText,
  DollarSign,
  Download,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";

const PLATFORM_FEE_PERCENTAGE = 0.1; // 10% platform fee

interface Order {
  _id: string;
  code: string;
  status: string;
  paymentStatus: string;
  buyerName: string;
  buyerId: {
    _id: string;
    firstName: string;
    lastName: string;
    email?: string;
  };
  items: Array<{
    productTitle: string;
    artisanId: {
      firstName: string;
      lastName: string;
    };
    quantity: number;
    subtotal: { amount: number };
  }>;
  totals: {
    grandTotal: { amount: number };
  };
  createdAt: string;
}

const STATUS_OPTIONS = [
  "PENDING",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELED",
];

const PAYMENT_STATUS_OPTIONS = [
  "PENDING",
  "PROCESSING",
  "PAID",
  "FAILED",
  "REFUNDED",
];

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: any; label: string }
> = {
  PENDING: {
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: Clock,
    label: "Pending",
  },
  PROCESSING: {
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    icon: Clock,
    label: "Processing",
  },
  SHIPPED: {
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    icon: Truck,
    label: "Shipped",
  },
  DELIVERED: {
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle2,
    label: "Delivered",
  },
  CANCELED: {
    color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    icon: XCircle,
    label: "Canceled",
  },
};

export default function AdminOrdersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    total: 0,
    totalPages: 1,
    limit: 20,
  });
  const [stats, setStats] = useState({
    totalOrders: 0,
    statusCounts: {
      PENDING: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      CANCELED: 0,
    },
    platformRevenue: 0,
  });
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isUpdateDialogOpen, setIsUpdateDialogOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [updateForm, setUpdateForm] = useState({
    status: "",
    paymentStatus: "",
    note: "",
  });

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
      fetchOrders();
      fetchStats();
    }
  }, [status, statusFilter, paymentFilter, page, startDate, endDate]);

  const fetchStats = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const response = await fetch(`/api/admin/orders/stats?${params}`);
      const data = await response.json();
      if (response.ok) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch order stats", error);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (paymentFilter !== "all") params.set("paymentStatus", paymentFilter);
      if (searchQuery) params.set("search", searchQuery);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      params.set("page", page.toString());

      const response = await fetch(`/api/orders?${params}`);
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);
      setOrders(data.data.orders || []);
      if (data.data.pagination) setPagination(data.data.pagination);
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    fetchOrders();
  };

  const handleUpdateOrder = async () => {
    if (!selectedOrder) return;
    if (!updateForm.status && !updateForm.paymentStatus) {
      toast.error("Select at least one field to update");
      return;
    }

    setUpdating(true);
    try {
      const response = await fetch(`/api/orders/${selectedOrder._id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: updateForm.status || undefined,
          paymentStatus: updateForm.paymentStatus || undefined,
          note: updateForm.note || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      toast.success("Order updated successfully");
      setIsUpdateDialogOpen(false);
      setSelectedOrder(null);
      fetchOrders();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUpdating(false);
    }
  };

  const openUpdateDialog = (order: Order) => {
    setSelectedOrder(order);
    setUpdateForm({
      status: "",
      paymentStatus: "",
      note: "",
    });
    setIsUpdateDialogOpen(true);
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

  const handleConfirmDelivery = async (orderId: string) => {
    if (!confirm("Confirm that this order has been delivered?")) return;
    try {
      const response = await fetch(`/api/orders/${orderId}/deliver`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      toast.success("Delivery confirmed!");
      fetchOrders();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleGenerateInvoice = (orderId: string) => {
    window.open(`/api/orders/${orderId}/invoice`, "_blank");
  };

  const handleExport = async () => {
    try {
      setExporting(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (paymentFilter !== "all") params.set("paymentStatus", paymentFilter);
      if (searchQuery) params.set("search", searchQuery);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const response = await fetch(`/api/admin/orders/export?${params}`);
      if (!response.ok) throw new Error("Failed to export orders");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;

      // Extract filename from header or use default
      const contentDisposition = response.headers.get("content-disposition");
      let fileName = "orders_export.csv";
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (fileNameMatch && fileNameMatch.length === 2) {
          fileName = fileNameMatch[1];
        }
      }

      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success("Export successful");
    } catch (error: any) {
      toast.error(error.message || "Failed to export");
    } finally {
      setExporting(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">Order Management</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all platform orders
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-6 bg-card border-border">
          <CardContent className="p-4">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by order code, buyer, or product..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="pl-10 bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-purple-500"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40 bg-background border-border text-foreground focus:ring-purple-500">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground">
                  <SelectItem value="all">All Status</SelectItem>
                  {STATUS_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s} className="hover:bg-muted font-medium">
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                <SelectTrigger className="w-40 bg-background border-border text-foreground focus:ring-purple-500">
                  <SelectValue placeholder="Payment" />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground">
                  <SelectItem value="all">All Payment</SelectItem>
                  <SelectItem value="PENDING" className="hover:bg-muted font-medium">Pending</SelectItem>
                  <SelectItem value="PAID" className="hover:bg-muted font-medium">Paid</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-40 bg-background border-border text-foreground focus-visible:ring-purple-500 scheme-light dark:scheme-dark [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:hover:bg-purple-500/20 [&::-webkit-calendar-picker-indicator]:p-1 [&::-webkit-calendar-picker-indicator]:rounded"
                  aria-label="Start date"
                />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-40 bg-background border-border text-foreground focus-visible:ring-purple-500 scheme-light dark:scheme-dark [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:hover:bg-purple-500/20 [&::-webkit-calendar-picker-indicator]:p-1 [&::-webkit-calendar-picker-indicator]:rounded"
                  aria-label="End date"
                />
              </div>
              <Button onClick={handleSearch} disabled={loading} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Search
              </Button>
              <Button
                variant="outline"
                className="border-border bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                onClick={handleExport}
                disabled={exporting || loading}
              >
                {exporting ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Download className="mr-2 h-4 w-4" />
                )}
                Export CSV
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
          <Card className="bg-card border-border shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{stats.totalOrders}</p>
              <p className="text-sm text-muted-foreground">Total</p>
            </CardContent>
          </Card>
          {Object.entries(STATUS_CONFIG)
            .slice(0, 4)
            .map(([key, config]) => (
              <Card key={key} className="bg-card border-border shadow-sm">
                <CardContent className="p-4 text-center">
                  <p className="text-2xl font-bold text-foreground">
                    {stats.statusCounts[
                      key as keyof typeof stats.statusCounts
                    ] || 0}
                  </p>
                  <p className="text-sm text-muted-foreground">{config.label}</p>
                </CardContent>
              </Card>
            ))}
          <Card className="bg-primary/10 border-primary/20 shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-primary">
                ৳{stats.platformRevenue.toLocaleString()}
              </p>
              <p className="text-sm text-primary/80">Platform Revenue</p>
            </CardContent>
          </Card>
        </div>

        {/* Orders Table */}
        <Card className="bg-card border-border shadow-sm">
          <CardContent className="p-0 relative">
            {loading && (
              <div className="absolute inset-0 bg-background/50 z-10 flex items-center justify-center rounded-xl backdrop-blur-[1px]">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            )}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Order
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Buyer
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Artisan(s)
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Total
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Status
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Payment
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Date
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-medium text-muted-foreground">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-foreground">
                  {orders.map((order) => {
                    const statusConfig = getStatusConfig(order.status);
                    const artisanNames = [
                      ...new Set(
                        order.items.map((item) =>
                          item.artisanId
                            ? `${item.artisanId.firstName} ${item.artisanId.lastName}`
                            : "Unknown",
                        ),
                      ),
                    ].join(", ");
                    return (
                      <tr key={order._id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <Link
                            href={`/admin/orders/${order._id}`}
                            className="font-mono font-medium text-primary hover:text-primary/80 hover:underline"
                          >
                            {order.code}
                          </Link>
                        </td>
                        <td className="px-4 py-3 text-sm">{order.buyerName}</td>
                        <td
                          className="px-4 py-3 text-sm text-muted-foreground"
                          title={artisanNames}
                        >
                          {artisanNames.length > 20
                            ? artisanNames.substring(0, 20) + "..."
                            : artisanNames}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium">
                          ৳{order.totals.grandTotal.amount.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <Badge className={statusConfig.color}>
                            {statusConfig.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            className={
                              order.paymentStatus === "PAID"
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                            }
                          >
                            {order.paymentStatus}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {new Date(order.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 flex gap-1">
                          {order.status === "SHIPPED" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:text-emerald-500 dark:border-emerald-900 dark:hover:bg-emerald-900/30 bg-transparent"
                              onClick={() => handleConfirmDelivery(order._id)}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-muted-foreground border-border hover:bg-muted bg-transparent hover:text-foreground"
                            onClick={() => handleGenerateInvoice(order._id)}
                            title="Generate Invoice"
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-muted-foreground border-border hover:bg-muted bg-transparent hover:text-foreground"
                            onClick={() => openUpdateDialog(order)}
                          >
                            <Edit className="h-4 w-4 md:mr-1" />
                            <span className="hidden md:inline">Edit</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!loading && orders.length === 0 && (
                <div className="text-center py-12 text-muted-foreground">
                  <Package className="h-12 w-12 mx-auto mb-4 text-muted/30" />
                  <p>No orders found</p>
                </div>
              )}
            </div>

            {/* Pagination footer */}
            {!loading && pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-border bg-muted/20 flex items-center justify-between">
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
                    className="border-border text-muted-foreground hover:bg-muted bg-transparent"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Previous
                  </Button>
                  <div className="flex items-center gap-1 px-2">
                    {[...Array(Math.min(5, pagination.totalPages))].map(
                      (_, i) => {
                        // Show pages around current page
                        let pNum = page;
                        if (page <= 3) {
                          pNum = i + 1;
                        } else if (page >= pagination.totalPages - 2) {
                          pNum = pagination.totalPages - 4 + i;
                        } else {
                          pNum = page - 2 + i;
                        }

                        // Handle case where total pages < 5
                        if (pNum > pagination.totalPages || pNum < 1)
                          return null;

                        return (
                          <Button
                            key={pNum}
                            variant={pNum === page ? "default" : "outline"}
                            size="sm"
                            className={`h-8 w-8 p-0 ${pNum === page ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm" : "border-border text-muted-foreground hover:bg-muted bg-transparent"}`}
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
                    className="border-border text-muted-foreground hover:bg-muted bg-transparent"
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
          </CardContent>
        </Card>

        {/* Global Update Dialog */}
        <Dialog open={isUpdateDialogOpen} onOpenChange={setIsUpdateDialogOpen}>
          <DialogContent className="bg-card border-border text-foreground">
            <DialogHeader>
              <DialogTitle className="text-foreground">Update Order {selectedOrder?.code}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label className="text-muted-foreground">Order Status</Label>
                <Select
                  value={updateForm.status}
                  onValueChange={(v) =>
                    setUpdateForm((p) => ({
                      ...p,
                      status: v,
                    }))
                  }
                >
                   <SelectTrigger className="bg-background border-border focus:ring-primary text-foreground">
                     <SelectValue placeholder="Keep current" />
                   </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground">
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s} className="hover:bg-muted font-medium">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Payment Status</Label>
                <Select
                  value={updateForm.paymentStatus}
                  onValueChange={(v) =>
                    setUpdateForm((p) => ({
                      ...p,
                      paymentStatus: v,
                    }))
                  }
                >
                  <SelectTrigger className="bg-background border-border focus:ring-purple-500 text-foreground">
                    <SelectValue placeholder="Keep current" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground">
                    {PAYMENT_STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s} value={s} className="hover:bg-muted font-medium">
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label className="text-muted-foreground">Note (optional)</Label>
                <Input
                  value={updateForm.note}
                  onChange={(e) =>
                    setUpdateForm((p) => ({
                      ...p,
                      note: e.target.value,
                    }))
                  }
                  placeholder="Add a note about this update"
                  className="bg-background border-border focus-visible:ring-purple-500 placeholder-muted-foreground text-foreground"
                />
              </div>
               <Button
                 className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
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
  );
}
