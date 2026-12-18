"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Plus,
  Search,
  Eye,
  MousePointer,
  ShoppingCart,
  Star,
  Edit,
  Trash2,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_REVIEW", label: "Pending" },
  { value: "PAUSED", label: "Paused" },
  { value: "BANNED", label: "Banned" },
];

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  PENDING_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  PUBLISHED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  PAUSED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  BANNED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export default function ArtisanGigDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [gigs, setGigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [seeding, setSeeding] = useState(false);

  // Summary stats
  const [stats, setStats] = useState({
    totalImpressions: 0,
    totalClicks: 0,
    totalOrders: 0,
    avgRating: 0,
  });

  useEffect(() => {
    if (status === "authenticated") fetchGigs();
    else if (status === "unauthenticated") router.push("/login");
  }, [status, statusFilter, page]);

  const fetchGigs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        artisanId: session?.user?.id || "",
        page: String(page),
        limit: "10",
      });
      if (statusFilter) params.append("status", statusFilter);
      if (search) params.append("search", search);

      const res = await fetch(`/api/gigs?${params.toString()}`);
      const data = await res.json();
      if (data.gigs) {
        setGigs(data.gigs);
        setTotalPages(data.pagination?.totalPages || 1);

        // Compute stats
        const allGigs = data.gigs;
        setStats({
          totalImpressions: allGigs.reduce((a: number, g: any) => a + (g.impressionCount || 0), 0),
          totalClicks: allGigs.reduce((a: number, g: any) => a + (g.clickCount || 0), 0),
          totalOrders: allGigs.reduce((a: number, g: any) => a + (g.completedOrders || 0), 0),
          avgRating: allGigs.length > 0
            ? +(allGigs.reduce((a: number, g: any) => a + (g.averageRating || 0), 0) / allGigs.length).toFixed(1)
            : 0,
        });
      }
    } catch (error) {
      console.error("Failed to fetch gigs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (gigId: string) => {
    if (!confirm("Archive this gig?")) return;
    try {
      const res = await fetch(`/api/gigs/${gigId}`, { method: "DELETE" });
      if (res.ok) fetchGigs();
    } catch (error) {
      console.error("Failed to delete gig:", error);
    }
  };

  const handleSeedGigs = async () => {
    try {
      setSeeding(true);
      const res = await fetch("/api/artisan/seed-gigs");
      const data = await res.json();
      if (res.ok) {
        alert(data.message || "Seeded successfully");
        fetchGigs();
      } else {
        alert(data.message || "Failed to seed gigs");
      }
    } catch (err) {
      console.error(err);
      alert("Failed to seed gigs");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">My Gigs</h1>
            <p className="text-muted-foreground text-sm">Manage your service offerings</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleSeedGigs} disabled={seeding}>
              <RefreshCw className={`w-4 h-4 mr-2 ${seeding ? "animate-spin" : ""}`} /> 
              {seeding ? "Seeding..." : "Seed Gigs"}
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => router.push("/artisan/gigs/create")}>
              <Plus className="w-4 h-4 mr-2" /> Create Gig
            </Button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-5 flex items-center gap-3">
              <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                <Eye className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalImpressions.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Impressions</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center gap-3">
              <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
                <MousePointer className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalClicks.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Clicks</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center gap-3">
              <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-lg">
                <ShoppingCart className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.totalOrders.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Orders</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-5 flex items-center gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-lg">
                <Star className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.avgRating}</p>
                <p className="text-xs text-muted-foreground">Avg Rating</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search gigs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchGigs()}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                onClick={() => { setStatusFilter(tab.value); setPage(1); }}
                className={`px-3 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                  statusFilter === tab.value
                    ? "bg-emerald-600 text-white"
                    : "bg-muted text-muted-foreground hover:bg-muted/80"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Gig List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : gigs.length === 0 ? (
          <div className="text-center py-16">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 text-muted/30" />
            <h3 className="text-lg font-medium text-muted-foreground">No gigs yet</h3>
            <p className="text-sm text-muted-foreground mt-1">Create your first gig to start selling services</p>
            <Button className="mt-4 bg-emerald-600 hover:bg-emerald-700 text-white" onClick={() => router.push("/artisan/gigs/create")}>
              <Plus className="w-4 h-4 mr-2" /> Create First Gig
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {gigs.map((gig) => (
              <Card key={gig._id} className="hover:shadow-sm transition-shadow">
                <CardContent className="pt-4">
                  <div className="flex items-start gap-4">
                    {/* Thumbnail */}
                    <div className="w-24 h-16 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                      {gig.images?.[0]?.url ? (
                        <img src={gig.images[0].url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                          No image
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium truncate">{gig.title}</h3>
                        <Badge className={`text-xs ${STATUS_COLORS[gig.status] || ""}`}>
                          {gig.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        ৳{(gig.priceRange?.min?.amount || 0).toLocaleString()} — ৳{(gig.priceRange?.max?.amount || 0).toLocaleString()}
                        <span className="mx-2">•</span>
                        {gig.deliveryDays} day delivery
                      </p>
                      <div className="flex items-center gap-4 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {gig.impressionCount || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <MousePointer className="w-3 h-3" /> {gig.clickCount || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <ShoppingCart className="w-3 h-3" /> {gig.completedOrders || 0}
                        </span>
                        <span className="flex items-center gap-1">
                          <Star className="w-3 h-3" /> {gig.averageRating || 0}
                        </span>
                        <span className="text-emerald-600 font-medium">
                          Score: {gig.qualityScore || 0}/100
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => router.push(`/artisan/gigs/create?edit=${gig._id}`)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => handleDelete(gig._id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
            <span className="flex items-center text-sm px-4 text-muted-foreground">Page {page} of {totalPages}</span>
            <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
