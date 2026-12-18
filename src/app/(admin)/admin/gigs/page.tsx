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
  Search,
  Star,
  Eye,
  CheckCircle,
  PauseCircle,
  Ban,
  Award,
  ExternalLink,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
  PENDING_REVIEW: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
  PUBLISHED: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400",
  PAUSED: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  BANNED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
};

export default function AdminGigsPage() {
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

  useEffect(() => {
    if (status === "authenticated" && session?.user?.role === "ADMIN") {
      fetchGigs();
    }
  }, [status, statusFilter, page]);

  const fetchGigs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: "15" });
      if (statusFilter) params.append("status", statusFilter);
      if (search) params.append("search", search);

      const res = await fetch(`/api/admin/gigs?${params.toString()}`);
      const data = await res.json();
      if (data.gigs) {
        setGigs(data.gigs);
        setTotalPages(data.pagination?.totalPages || 1);
      }
    } catch (error) {
      console.error("Failed to fetch gigs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (gigId: string, action: string, note?: string) => {
    try {
      const res = await fetch("/api/admin/gigs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gigId, action, note }),
      });
      if (res.ok) fetchGigs();
      else {
        const err = await res.json();
        alert(err.message || "Action failed");
      }
    } catch (error) {
      console.error("Moderation error:", error);
    }
  };

  const handleSeedCategories = async () => {
    if (!confirm("Seed initial GIG categories and subcategories?")) return;
    setSeeding(true);
    try {
      const res = await fetch("/api/admin/seed-gig-categories", { method: "POST" });
      const data = await res.json();
      alert(`${data.message}: ${data.createdCategories} categories, ${data.createdSubcategories} subcategories`);
    } catch (error) {
      console.error("Seed failed:", error);
      alert("Seed failed");
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Gig Management</h1>
            <p className="text-muted-foreground text-sm">Moderate artisan service listings</p>
          </div>
          <Button
            variant="outline"
            onClick={handleSeedCategories}
            disabled={seeding}
          >
            {seeding ? "Seeding..." : "Seed Categories"}
          </Button>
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
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v === "ALL" ? "" : v); setPage(1); }}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Statuses</SelectItem>
              <SelectItem value="PENDING_REVIEW">Pending Review</SelectItem>
              <SelectItem value="PUBLISHED">Published</SelectItem>
              <SelectItem value="PAUSED">Paused</SelectItem>
              <SelectItem value="BANNED">Banned</SelectItem>
              <SelectItem value="DRAFT">Draft</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Gig List */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
            ))}
          </div>
        ) : gigs.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-lg text-muted-foreground">No gigs found</p>
          </div>
        ) : (
          <div className="space-y-3">
            {gigs.map((gig) => (
              <Card key={gig._id}>
                <CardContent className="pt-4">
                  <div className="flex items-start gap-4">
                    {/* Thumbnail */}
                    <div className="w-20 h-14 rounded overflow-hidden bg-muted flex-shrink-0">
                      {gig.images?.[0]?.url ? (
                        <img src={gig.images[0].url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xs text-muted-foreground">—</div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <h3 className="font-medium truncate">{gig.title}</h3>
                        <Badge className={`text-xs ${STATUS_COLORS[gig.status] || ""}`}>{gig.status}</Badge>
                        {gig.isFeatured && (
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 text-xs">⭐ Featured</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {gig.artisan?.firstName} {gig.artisan?.lastName}
                        <span className="mx-2">•</span>
                        ৳{(gig.priceRange?.min?.amount || 0).toLocaleString()} — ৳{(gig.priceRange?.max?.amount || 0).toLocaleString()}
                        <span className="mx-2">•</span>
                        Score: {gig.qualityScore || 0}/100
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {gig.impressionCount || 0}</span>
                        <span className="flex items-center gap-1"><Star className="w-3 h-3" /> {gig.averageRating || 0} ({gig.reviewCount || 0})</span>
                        <span>{gig.completedOrders || 0} orders</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {gig.status === "PENDING_REVIEW" && (
                        <Button variant="ghost" size="sm" onClick={() => handleModerate(gig._id, "APPROVE")} title="Approve">
                          <CheckCircle className="w-4 h-4 text-emerald-600" />
                        </Button>
                      )}
                      {gig.status === "PUBLISHED" && (
                        <Button variant="ghost" size="sm" onClick={() => handleModerate(gig._id, "PAUSE")} title="Pause">
                          <PauseCircle className="w-4 h-4 text-blue-600" />
                        </Button>
                      )}
                      {gig.status !== "BANNED" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const note = prompt("Reason for banning:");
                            if (note !== null) handleModerate(gig._id, "BAN", note);
                          }}
                          title="Ban"
                        >
                          <Ban className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleModerate(gig._id, gig.isFeatured ? "UNFEATURE" : "FEATURE")}
                        title={gig.isFeatured ? "Remove Featured" : "Feature"}
                      >
                        <Award className={`w-4 h-4 ${gig.isFeatured ? "text-amber-500" : "text-muted-foreground"}`} />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => window.open(`/gigs/${gig._id}`, "_blank")} title="View">
                        <ExternalLink className="w-4 h-4" />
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
            <span className="flex items-center text-sm text-muted-foreground px-4">Page {page} of {totalPages}</span>
            <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
