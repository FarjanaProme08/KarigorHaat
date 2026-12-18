"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CustomOrderCard } from "@/components/custom-order/CustomOrderCard";
import {
  Plus,
  Loader2,
  Package,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Search,
} from "lucide-react";

interface CustomOrder {
  _id: string;
  title: string;
  description: string;
  status: string;
  referenceCategory?: string;
  isBroadcast: boolean;
  createdAt: string;
  desiredDeliveryAt?: string;
  budgetMin?: { amount: number; currency: string };
  budgetMax?: { amount: number; currency: string };
  sourceType?: string;
  activeArtisanId?: {
    _id: string;
    firstName: string;
    lastName: string;
    artisanMetadata?: { displayName?: string };
  };
}

const TAB_STATUSES = [
  { value: "all", label: "All Orders", icon: "📋" },
  { value: "WAITING_FOR_QUOTES", label: "Pending", icon: "⏳" },
  { value: "NEGOTIATION", label: "Negotiation", icon: "💬" },
  { value: "ACTIVE", label: "Active", icon: "🔨" },
  { value: "COMPLETED", label: "Completed", icon: "✅" },
  { value: "CANCELLED", label: "Cancelled", icon: "❌" },
];

export default function BuyerCustomOrdersPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login?callbackUrl=/buyer/custom-orders");
    }
  }, [sessionStatus, router]);

  // Fetch counts
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const res = await fetch("/api/custom-orders/counts");
        const data = await res.json();
        if (res.ok) setCounts(data.counts || {});
      } catch (err) {
        console.error("Error fetching counts:", err);
      }
    };
    if (sessionStatus === "authenticated") fetchCounts();
  }, [sessionStatus]);

  // Fetch orders based on tab and page
  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: "10",
        });

        if (activeTab !== "all") {
          if (activeTab === "ACTIVE") {
            params.set("status", "ACTIVE,IN_PROGRESS");
          } else {
            params.set("status", activeTab);
          }
        }

        const res = await fetch(`/api/custom-orders?${params}`);
        if (!res.ok) throw new Error("Failed to fetch orders");

        const data = await res.json();
        setOrders(data.customOrders || []);
        if (data.pagination) setPagination(data.pagination);
        setError(null);
      } catch (err) {
        console.error("Error fetching orders:", err);
        setError("Failed to load custom orders");
      } finally {
        setLoading(false);
      }
    };

    if (sessionStatus === "authenticated") {
      fetchOrders();
    }
  }, [sessionStatus, activeTab, page]);

  // Reset page on tab change
  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  // Get count for a status
  const getCount = (status: string) => {
    if (status === "all") {
      return Object.values(counts).reduce((sum, c) => sum + c, 0);
    }
    return counts[status] || 0;
  };

  if (sessionStatus === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="relative inline-flex">
            <div className="w-16 h-16 rounded-full border-4 border-emerald-100 animate-pulse" />
            <Sparkles className="h-6 w-6 text-emerald-600 absolute inset-0 m-auto animate-spin" />
          </div>
          <p className="text-muted-foreground mt-4 text-sm font-medium">Loading your orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="relative group">
            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-600 via-teal-500 to-emerald-400 dark:from-emerald-400 dark:via-teal-300 dark:to-emerald-200 drop-shadow-sm">
                Custom Orders
              </span>
            </h1>
            <div className="absolute -inset-1 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-lg blur opacity-10 group-hover:opacity-20 transition duration-1000 group-hover:duration-200"></div>
            <p className="text-muted-foreground mt-2 text-lg font-medium max-w-2xl">
              Commission unique handcrafted items from skilled artisans
            </p>
          </div>
          <Link
            href="/gigs"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-semibold rounded-xl hover:from-emerald-700 hover:to-teal-700 transition-all shadow-lg hover:shadow-xl text-sm"
          >
            <Search className="h-4 w-4" />
            Browse Services
          </Link>
        </div>

        {/* Tab Bar */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-hide">
          {TAB_STATUSES.map((tab) => {
            const count = getCount(tab.value);
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                    : "bg-card text-muted-foreground hover:bg-accent border border-border"
                }`}
              >
                <span className="text-xs">{tab.icon}</span>
                {tab.label}
                {count > 0 && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-full transition-colors ${
                      isActive ? "bg-white/20 text-white" : "bg-muted text-muted-foreground border border-border/50"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-600" />
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-card rounded-2xl border border-border p-12 text-center">
            <Package className="h-16 w-16 text-muted/50 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {activeTab === "all"
                ? "No custom orders yet"
                : `No ${TAB_STATUSES.find((t) => t.value === activeTab)?.label?.toLowerCase() || ""} orders`}
            </h3>
            <p className="text-muted-foreground text-sm max-w-md mx-auto mb-6">
              {activeTab === "all"
                ? "Browse artisan services and create your first custom order to commission unique handcrafted items."
                : "Orders with this status will appear here."}
            </p>
            {activeTab === "all" && (
              <Link
                href="/gigs"
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-emerald-600 text-white font-medium rounded-xl hover:bg-emerald-700 transition-colors text-sm"
              >
                <Search className="h-4 w-4" />
                Browse Services
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <CustomOrderCard
                key={order._id}
                order={order}
                userRole="BUYER"
                href={`/buyer/custom-orders/${order._id}`}
              />
            ))}

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between bg-card rounded-2xl border border-border px-6 py-4 mt-8 gap-4 shadow-sm">
                <p className="text-sm text-muted-foreground font-medium order-2 sm:order-1">
                  Showing <span className="font-bold text-foreground"> {orders.length}</span>{" "}
                  of <span className="font-bold text-foreground">{pagination.total}</span>{" "}
                  orders
                </p>
                <div className="flex items-center gap-3 order-1 sm:order-2">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl border border-border text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span className="hidden xs:inline">Previous</span>
                  </button>
                  <div className="flex items-center justify-center min-w-[3rem] text-sm font-black text-foreground bg-muted/50 rounded-lg py-2 border border-border/50">
                    {page} <span className="text-muted-foreground/50 mx-1">/</span> {pagination.totalPages}
                  </div>
                  <button
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                    disabled={page >= pagination.totalPages}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold rounded-xl border border-border text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-all active:scale-95"
                  >
                    <span className="hidden xs:inline">Next</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
