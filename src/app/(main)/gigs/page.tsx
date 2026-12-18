"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import Image from "next/image";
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
  Briefcase,
  SlidersHorizontal,
  ArrowLeft,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

function GigMarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [gigs, setGigs] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [subcategory, setSubcategory] = useState(searchParams.get("subcategory") || "");
  const [sortBy, setSortBy] = useState("recommended");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [maxDelivery, setMaxDelivery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Whether to show category browsing mode (no search/category selected)
  const showCategoryBrowse = !search && !category;

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!showCategoryBrowse) fetchGigs();
    else setLoading(false);
  }, [search, category, subcategory, sortBy, minPrice, maxPrice, maxDelivery, page]);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories?type=GIG");
      const data = await res.json();
      if (data.categories) setAllCategories(data.categories);
    } catch (e) {
      console.error(e);
    }
  };

  const parentCategories = allCategories.filter((c) => !c.parent);
  const currentSubcategories = category
    ? allCategories.filter((c) => c.parent === category || c.parent?._id === category)
    : [];

  // Get subcategories for a specific parent (for browse mode)
  const getSubcats = (parentId: string) =>
    allCategories.filter((c) => c.parent === parentId || c.parent?._id === parentId);

  const fetchGigs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ page: String(page), limit: "12", sortBy });
      if (search) params.append("search", search);
      if (category) params.append("category", category);
      if (subcategory) params.append("subcategory", subcategory);
      if (minPrice) params.append("minPrice", minPrice);
      if (maxPrice) params.append("maxPrice", maxPrice);
      if (maxDelivery) params.append("maxDelivery", maxDelivery);

      const res = await fetch(`/api/gigs?${params.toString()}`);
      const data = await res.json();
      if (data.gigs) {
        setGigs(data.gigs);
        setTotalPages(data.pagination?.totalPages || 1);
        setTotal(data.pagination?.total || 0);
      }
    } catch (error) {
      console.error("Failed to fetch gigs:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGigClick = (gigId: string) => {
    fetch(`/api/gigs/${gigId}/track-click`, { method: "POST" }).catch(() => {});
    router.push(`/gigs/${gigId}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setCategory("");
    setSubcategory("");
    setPage(1);
    fetchGigs();
  };

  const selectCategory = (catId: string) => {
    setCategory(catId);
    setSubcategory("");
    setSearch("");
    setPage(1);
  };

  const clearFilters = () => {
    setCategory("");
    setSubcategory("");
    setSearch("");
    setPage(1);
  };

  // Find selected category name
  const selectedCatName = parentCategories.find((c) => c._id === category)?.name;
  const selectedSubcatName = currentSubcategories.find((c) => c._id === subcategory)?.name;

  return (
    <div className="min-h-screen bg-background">
      {/* Search Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-teal-600 dark:from-emerald-800 dark:to-teal-800 py-10 md:py-14">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold text-white text-center mb-3">
            Find the perfect freelance services for your business
          </h1>
          <p className="text-emerald-50 text-center mb-8 text-lg font-medium">
            Browse handcrafted services from skilled Bangladeshi artisans
          </p>
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search for any service..."
                  className="pl-12 h-12 rounded-lg bg-white dark:bg-gray-900 border-0 text-base"
                />
              </div>
              <Button type="submit" className="h-12 px-6 bg-emerald-800 hover:bg-emerald-900 text-white">
                Search
              </Button>
            </div>
          </form>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Category Browse Mode */}
        {showCategoryBrowse ? (
          <div className="space-y-8 mt-4">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 text-foreground">
              Explore Services
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
              {parentCategories.map((cat, index) => {
                const subcats = getSubcats(cat._id);
                // Pre-defined elegant modern gradients
                const ELEGANT_PATTERNS = [
                  "linear-gradient(135deg, #f6d365 0%, #fda085 100%)",
                  "linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%)",
                  "linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)",
                  "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
                  "linear-gradient(135deg, #cfd9df 0%, #e2ebf0 100%)",
                  "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
                  "linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)",
                  "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
                  "linear-gradient(120deg, #d4fc79 0%, #96e6a1 100%)",
                  "linear-gradient(120deg, #e0c3fc 0%, #8ec5fc 100%)",
                ];
                
                // Deterministic random gradient based on category ID or index
                const hash = cat._id.split("").reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0);
                const gradientIndex = (hash + index) % ELEGANT_PATTERNS.length;
                const pattern = cat.pattern || ELEGANT_PATTERNS[gradientIndex];

                return (
                  <div key={cat._id} className="flex flex-col group">
                    {/* Category Image/Pattern Card */}
                    <button
                      onClick={() => selectCategory(cat._id)}
                      className="w-full aspect-[4/3] rounded-xl overflow-hidden relative shadow-sm group-hover:shadow-md transition-all duration-300 mb-4"
                    >
                      {cat.image?.url ? (
                        <Image
                          src={cat.image.url}
                          alt={cat.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div
                          className="w-full h-full opacity-90 group-hover:opacity-100 transition-opacity duration-300"
                          style={{ background: pattern }}
                        >
                          {/* Elegant pattern overlay (optional soft noise or shapes could go here) */}
                          <div className="absolute inset-0 bg-black/5 group-hover:bg-transparent transition-colors duration-300" />
                        </div>
                      )}
                    </button>

                    {/* Category Title + Subcategories */}
                    <div className="flex flex-col flex-1">
                      <button
                        onClick={() => selectCategory(cat._id)}
                        className="text-lg font-bold text-foreground group-hover:text-emerald-600 transition-colors text-left mb-3"
                      >
                        {cat.name}
                      </button>
                      <div className="flex flex-col space-y-2">
                        {subcats.map((sub) => (
                          <button
                            key={sub._id}
                            onClick={() => {
                              setCategory(cat._id);
                              setSubcategory(sub._id);
                              setPage(1);
                            }}
                            className="text-[15px] text-muted-foreground hover:text-emerald-600 transition-colors text-left font-medium"
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Gig Results Mode */
          <>
            {/* Breadcrumb / Back */}
            <div className="flex items-center gap-2 mb-4">
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <ArrowLeft className="w-4 h-4 mr-1" /> All Categories
              </Button>
              {selectedCatName && (
                <span className="text-muted-foreground">/ {selectedCatName}</span>
              )}
              {selectedSubcatName && (
                <span className="text-muted-foreground">/ {selectedSubcatName}</span>
              )}
              {search && (
                <span className="text-muted-foreground">/ Search: &quot;{search}&quot;</span>
              )}
            </div>

            {/* Subcategory chips (when a category is selected) */}
            {category && currentSubcategories.length > 0 && (
              <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide">
                <Badge
                  variant={!subcategory ? "default" : "outline"}
                  className={`cursor-pointer whitespace-nowrap ${
                    !subcategory ? "bg-emerald-600 text-white" : ""
                  }`}
                  onClick={() => { setSubcategory(""); setPage(1); }}
                >
                  All
                </Badge>
                {currentSubcategories.map((sub) => (
                  <Badge
                    key={sub._id}
                    variant={subcategory === sub._id ? "default" : "outline"}
                    className={`cursor-pointer whitespace-nowrap ${
                      subcategory === sub._id ? "bg-emerald-600 text-white" : ""
                    }`}
                    onClick={() => { setSubcategory(sub._id); setPage(1); }}
                  >
                    {sub.name}
                  </Badge>
                ))}
              </div>
            )}

            {/* Toolbar */}
            <div className="flex items-center justify-between mb-6">
              <p className="text-sm text-muted-foreground">
                {total.toLocaleString()} services available
              </p>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
                  <SlidersHorizontal className="w-4 h-4 mr-1" /> Filters
                </Button>
                <Select value={sortBy} onValueChange={(v) => { setSortBy(v); setPage(1); }}>
                  <SelectTrigger className="w-[160px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="recommended">Recommended</SelectItem>
                    <SelectItem value="best_selling">Best Selling</SelectItem>
                    <SelectItem value="newest">Newest</SelectItem>
                    <SelectItem value="price_low">Price: Low to High</SelectItem>
                    <SelectItem value="price_high">Price: High to Low</SelectItem>
                    <SelectItem value="rating">Highest Rated</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Advanced Filters */}
            {showFilters && (
              <Card className="mb-6">
                <CardContent className="pt-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1 block">Min Price (BDT)</label>
                      <Input type="number" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} placeholder="0" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Max Price (BDT)</label>
                      <Input type="number" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} placeholder="50000" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1 block">Max Delivery (days)</label>
                      <Input type="number" value={maxDelivery} onChange={(e) => setMaxDelivery(e.target.value)} placeholder="30" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Gig Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="animate-pulse">
                    <div className="bg-muted rounded-lg aspect-video mb-3" />
                    <div className="bg-muted h-4 rounded w-3/4 mb-2" />
                    <div className="bg-muted h-3 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : gigs.length === 0 ? (
              <div className="text-center py-16">
                <Briefcase className="w-16 h-16 mx-auto mb-4 text-muted/30" />
                <p className="text-lg font-medium text-muted-foreground">No gigs found</p>
                <p className="text-sm text-muted-foreground mt-1">Try adjusting your search or filters</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {gigs.map((gig) => (
                  <div key={gig._id} className="group cursor-pointer" onClick={() => handleGigClick(gig._id)}>
                    {/* Thumbnail */}
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-muted mb-3">
                      {gig.images?.[0]?.url ? (
                        <Image src={gig.images[0].url} alt={gig.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Briefcase className="w-10 h-10 text-muted-foreground" />
                        </div>
                      )}
                      {gig.isFeatured && (
                        <span className="absolute top-2 left-2 bg-amber-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">⭐ Featured</span>
                      )}
                    </div>

                    {/* Artisan */}
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-6 h-6 rounded-full bg-muted overflow-hidden relative">
                        {gig.artisan?.profile?.avatar?.url ? (
                          <Image src={gig.artisan.profile.avatar.url} alt="" fill className="object-cover" />
                        ) : (
                          <div className="w-full h-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-xs font-medium text-emerald-700">
                            {gig.artisan?.firstName?.[0]}
                          </div>
                        )}
                      </div>
                      <span className="text-sm text-muted-foreground truncate">
                        {gig.artisan?.artisanMetadata?.displayName || `${gig.artisan?.firstName || ""} ${gig.artisan?.lastName || ""}`}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="text-sm font-medium leading-snug line-clamp-2 group-hover:text-emerald-600 transition-colors">
                      {gig.title}
                    </h3>

                    {/* Rating */}
                    {gig.averageRating > 0 && (
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-sm font-medium">{gig.averageRating}</span>
                        <span className="text-sm text-muted-foreground">({gig.reviewCount})</span>
                      </div>
                    )}

                    {/* Price Range */}
                    <p className="text-sm mt-1.5">
                      <span className="text-muted-foreground">From </span>
                      <span className="font-bold text-foreground">
                        ৳{(gig.priceRange?.min?.amount || 0).toLocaleString()}
                      </span>
                      {gig.priceRange?.max?.amount > gig.priceRange?.min?.amount && (
                        <span className="text-muted-foreground">
                          {" — "}৳{(gig.priceRange.max.amount).toLocaleString()}
                        </span>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 mt-8">
                <Button variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                <span className="flex items-center text-sm text-muted-foreground px-4">Page {page} of {totalPages}</span>
                <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>Next</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function GigMarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-background">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
          <p className="mt-4 text-sm text-muted-foreground font-medium">Loading Marketplace...</p>
        </div>
      }
    >
      <GigMarketplaceContent />
    </Suspense>
  );
}
