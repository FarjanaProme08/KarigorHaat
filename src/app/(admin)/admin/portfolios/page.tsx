"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Palette,
  Star,
  Eye,
  MousePointerClick,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Lock,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface PortfolioItem {
  _id: string;
  title: string;
  slug: string;
  isPublic: boolean;
  averageRating: number;
  reviewCount: number;
  viewCount: number;
  clickCount: number;
  heroImage?: { url: string };
  createdAt: string;
  artisan: {
    _id: string;
    firstName: string;
    lastName: string;
    displayName?: string;
    avatar?: { url: string };
  };
}

interface PortfoliosData {
  portfolios: PortfolioItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: {
    public: number;
    private: number;
    total: number;
  };
}

// ============================================================================
// Main Component
// ============================================================================

function AdminPortfoliosPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<PortfoliosData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fetch portfolios
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/admin/portfolios?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to fetch data");
      }
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (search) {
        params.set("search", search);
      } else {
        params.delete("search");
      }
      params.delete("page");
      router.push(`/admin/portfolios?${params.toString()}`);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Update filter
  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/admin/portfolios?${params.toString()}`);
  };

  // Toggle visibility
  const toggleVisibility = async (portfolioId: string) => {
    setActionLoading(portfolioId);
    try {
      const res = await fetch("/api/admin/portfolios", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ portfolioId, action: "toggleVisibility" }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message);
        fetchData();
      } else {
        toast.error(json.error);
      }
    } catch (error) {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/portfolios?${params.toString()}`);
  };

  const clearFilters = () => {
    setSearch("");
    router.push("/admin/portfolios");
  };

  const hasFilters =
    searchParams.get("search") ||
    searchParams.get("isPublic") ||
    searchParams.get("sort");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Portfolios</h1>
          <p className="text-slate-400 mt-1">Manage artisan portfolios</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-white">
            {data?.counts.total || 0}
          </p>
          <p className="text-sm text-slate-400">
            {data?.counts.public || 0} public · {data?.counts.private || 0}{" "}
            private
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-slate-800/50 rounded-xl border border-slate-700 p-4">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by title or artisan name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-slate-900 border border-slate-600 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Visibility Filter */}
          <Select
            value={searchParams.get("isPublic") || "all"}
            onValueChange={(v) => updateFilter("isPublic", v)}
          >
            <SelectTrigger className="w-[160px] bg-slate-900 border-slate-600 text-white">
              <SelectValue placeholder="Visibility" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="true">Public</SelectItem>
              <SelectItem value="false">Private</SelectItem>
            </SelectContent>
          </Select>

          {/* Sort */}
          <Select
            value={searchParams.get("sort") || "newest"}
            onValueChange={(v) => updateFilter("sort", v)}
          >
            <SelectTrigger className="w-[160px] bg-slate-900 border-slate-600 text-white">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest</SelectItem>
              <SelectItem value="oldest">Oldest</SelectItem>
              <SelectItem value="rating">Highest Rating</SelectItem>
              <SelectItem value="views">Most Views</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="text-slate-400 hover:text-white"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      <div className="bg-slate-800/50 rounded-xl border border-slate-700 overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <div className="animate-spin h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full" />
          </div>
        ) : data?.portfolios.length === 0 ? (
          <div className="p-8 text-center">
            <Palette className="h-12 w-12 mx-auto text-slate-600 mb-4" />
            <p className="text-slate-400">No portfolios found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {data?.portfolios.map((portfolio) => (
              <div
                key={portfolio._id}
                className="bg-slate-900/50 rounded-lg border border-slate-700 overflow-hidden hover:border-slate-600 transition-colors"
              >
                {/* Hero Image */}
                <div className="relative h-40 bg-slate-800">
                  {portfolio.heroImage?.url ? (
                    <img
                      src={portfolio.heroImage.url}
                      alt={portfolio.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Palette className="h-10 w-10 text-slate-600" />
                    </div>
                  )}
                  <div className="absolute top-2 right-2">
                    <Badge
                      className={
                        portfolio.isPublic
                          ? "bg-emerald-500/90"
                          : "bg-slate-700/90"
                      }
                    >
                      {portfolio.isPublic ? (
                        <Globe className="h-3 w-3 mr-1" />
                      ) : (
                        <Lock className="h-3 w-3 mr-1" />
                      )}
                      {portfolio.isPublic ? "Public" : "Private"}
                    </Badge>
                  </div>
                </div>

                {/* Content */}
                <div className="p-4">
                  {/* Artisan */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="h-8 w-8 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-medium">
                      {portfolio.artisan?.avatar?.url ? (
                        <img
                          src={portfolio.artisan.avatar.url}
                          alt=""
                          className="h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        `${portfolio.artisan?.firstName?.[0] || ""}${
                          portfolio.artisan?.lastName?.[0] || ""
                        }`
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white truncate">
                        {portfolio.artisan?.displayName ||
                          `${portfolio.artisan?.firstName} ${portfolio.artisan?.lastName}`}
                      </p>
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-white font-medium mb-2 truncate">
                    {portfolio.title || "Untitled"}
                  </h3>

                  {/* Stats */}
                  <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-amber-400" />
                      {portfolio.averageRating.toFixed(1)}
                    </div>
                    <div className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      {portfolio.viewCount}
                    </div>
                    <div className="flex items-center gap-1">
                      <MousePointerClick className="h-3.5 w-3.5" />
                      {portfolio.clickCount}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">Visibility</span>
                      <Switch
                        checked={portfolio.isPublic}
                        onCheckedChange={() => toggleVisibility(portfolio._id)}
                        disabled={actionLoading === portfolio._id}
                      />
                    </div>
                    <Link
                      href={`/${portfolio.slug}`}
                      target="_blank"
                      className="text-purple-400 hover:text-purple-300 text-sm flex items-center gap-1"
                    >
                      View <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-slate-700 flex items-center justify-between">
            <p className="text-sm text-slate-400">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page - 1)}
                disabled={data.pagination.page === 1}
                className="text-slate-400 hover:text-white disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="text-slate-400 hover:text-white disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function AdminPortfoliosPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full" />
        </div>
      }
    >
      <AdminPortfoliosPage />
    </Suspense>
  );
}
