"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CustomOrderCard } from "@/components/custom-order/CustomOrderCard";
import {
  Loader2,
  Package,
  AlertCircle,
  Briefcase,
  ChevronLeft,
  ChevronRight,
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
  buyerId?: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: { avatar?: { url: string } };
  };
  activeArtisanId?: {
    _id: string;
    firstName: string;
    lastName: string;
    artisanMetadata?: { displayName?: string };
  };
}

export default function ArtisanCustomOrdersPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("my-negotiations");

  const [counts, setCounts] = useState<Record<string, number>>({});
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);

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

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login");
    }
  }, [sessionStatus, router]);

  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: "10",
        });

        // Filter by status based on tab
        if (activeTab === "my-negotiations") {
          params.set("status", "WAITING_FOR_QUOTES,NEGOTIATION");
          params.set("artisanContext", "my-negotiations");
        } else if (activeTab === "active") {
          params.set("status", "ACTIVE,IN_PROGRESS");
        } else if (activeTab === "completed") {
          params.set("status", "COMPLETED");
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

  // Reset page when tab changes
  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  const getCount = (status: string) => counts[status] || 0;

  if (sessionStatus === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Custom Orders</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Browse requests and offer your craftsmanship
            </p>
          </div>
          <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
            <Briefcase className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="text-xs sm:text-sm font-medium">Artisan View</span>
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="space-y-6"
        >
          <TabsList className="w-full justify-start overflow-x-auto overflow-y-hidden h-auto p-1 bg-muted border border-border no-scrollbar flex-nowrap scroll-smooth">
            <TabsTrigger 
              value="my-negotiations" 
              className="shrink-0 min-w-fit data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400"
            >
              My Negotiations
              {getCount("NEGOTIATION") > 0 && (
                <span className="ml-1.5 bg-amber-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {getCount("NEGOTIATION")}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="active" 
              className="shrink-0 min-w-fit data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400"
            >
              Active Orders
              {getCount("ACTIVE") > 0 && (
                <span className="ml-1.5 bg-amber-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {getCount("ACTIVE")}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger 
              value="completed" 
              className="shrink-0 min-w-fit data-[state=active]:bg-background data-[state=active]:text-emerald-600 dark:data-[state=active]:text-emerald-400"
            >
              Completed
              {getCount("COMPLETED") > 0 && (
                <span className="ml-1.5 bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                  {getCount("COMPLETED")}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            {error ? (
              <Card className="bg-red-500/10 border-red-500/20">
                <CardContent className="flex items-center gap-3 py-6">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-700 dark:text-red-400">{error}</p>
                </CardContent>
              </Card>
            ) : orders.length === 0 ? (
              <Card className="bg-card border-border shadow-none">
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    {activeTab === "my-negotiations"
                      ? "No active negotiations"
                      : activeTab === "completed"
                        ? "No completed orders"
                        : "No active orders"}
                  </h3>
                  <p className="text-muted-foreground text-center max-w-md">
                    {activeTab === "my-negotiations"
                      ? "When a buyer creates a custom offer with you, it will appear here."
                      : activeTab === "completed"
                        ? "Completed custom orders will appear here."
                        : "Your active custom orders will appear here."}
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-6">
                <div className="grid gap-4">
                  {orders.map((order) => (
                    <CustomOrderCard
                      key={order._id}
                      order={order}
                      userRole="ARTISAN"
                      href={`/artisan/custom-orders/${order._id}`}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 sm:pt-4">
                    <p className="text-sm text-muted-foreground order-2 sm:order-1">
                      Showing{" "}
                      <span className="font-medium text-foreground">{orders.length}</span> of{" "}
                      <span className="font-medium text-foreground">{pagination.total}</span>{" "}
                      orders
                    </p>
                    <div className="flex items-center gap-2 w-full sm:w-auto order-1 sm:order-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 sm:flex-none justify-center"
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        disabled={page === 1}
                      >
                        <ChevronLeft className="h-4 w-4 mr-1" />
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 sm:flex-none justify-center"
                        onClick={() =>
                          setPage((p) => Math.min(pagination.totalPages, p + 1))
                        }
                        disabled={page >= pagination.totalPages}
                      >
                        Next
                        <ChevronRight className="h-4 w-4 ml-1" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
