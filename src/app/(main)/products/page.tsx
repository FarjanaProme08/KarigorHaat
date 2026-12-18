"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  Search,
  Package,
  X,
  SlidersHorizontal,
  Grid3X3,
  List,
} from "lucide-react";
import ProductBrowseCard from "@/components/products/ProductBrowseCard";
import { CRAFT_CATEGORIES } from "@/lib/constants";
import PageContentBlocks from "@/components/home/PageContentBlocks";
import { useTracking } from "@/hooks/useTracking";

// Simple debounce hook implementation
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

// Skeleton loader for product cards
function ProductSkeleton() {
  return (
    <div className="bg-card rounded-2xl overflow-hidden shadow-sm border border-border animate-pulse">
      <div className="aspect-[4/3] bg-muted" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-muted rounded w-3/4" />
        <div className="h-3 bg-muted/50 rounded w-1/2" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 bg-muted rounded w-20" />
          <div className="h-8 w-8 bg-muted rounded-full" />
        </div>
      </div>
    </div>
  );
}

// Active filter chip
function FilterChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-sm font-medium border border-emerald-500/20 transition-all hover:bg-emerald-500/20">
      {label}
      <button
        onClick={onRemove}
        className="ml-0.5 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

function ProductContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // State initialized from URL params
  const initialSearch = searchParams.get("search") || "";
  const initialCategory = searchParams.get("category") || "ALL";
  const initialSubcategory = searchParams.get("subcategory") || "ALL";
  const initialDivision = searchParams.get("division") || "ALL";
  const initialDistrict = searchParams.get("district") || "ALL";
  const initialSort = searchParams.get("sort") || "newest";
  const initialMinPrice = searchParams.get("minPrice") || "";
  const initialMaxPrice = searchParams.get("maxPrice") || "";
  const initialInStock = searchParams.get("inStock") === "true";
  const initialPage = parseInt(searchParams.get("page") || "1");

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showFilters, setShowFilters] = useState(false);

  // Local state for inputs
  const [search, setSearch] = useState(initialSearch);
  const [category, setCategory] = useState(initialCategory);
  const [subcategory, setSubcategory] = useState(initialSubcategory);
  const [division, setDivision] = useState(initialDivision);
  const [district, setDistrict] = useState(initialDistrict);
  const [sort, setSort] = useState(initialSort);
  const [minPrice, setMinPrice] = useState(initialMinPrice);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);
  const [inStock, setInStock] = useState(initialInStock);
  const [page, setPage] = useState(initialPage);

  // Dynamic categories from DB
  const [dbCategories, setDbCategories] = useState<{_id:string;name:string;slug:string}[]>([]);
  const [subCategories, setSubCategories] = useState<{_id:string;name:string;slug:string}[]>([]);

  // BD Geo data
  const [divisions, setDivisions] = useState<{id:string;name:string}[]>([]);
  const [allDistricts, setAllDistricts] = useState<{id:string;division_id:string;name:string}[]>([]);
  const [filteredDistricts, setFilteredDistricts] = useState<{id:string;name:string}[]>([]);

  // Fetch categories
  useEffect(() => {
    fetch("/api/categories?type=PRODUCT&parentId=root")
      .then(r => r.json())
      .then(d => setDbCategories(d.categories || []))
      .catch(() => {});
  }, []);

  // Fetch BD Geo
  useEffect(() => {
    fetch("/bd-geo/bd-divisions.json").then(r=>r.json()).then(d=>setDivisions(d.divisions||[])).catch(()=>{});
    fetch("/bd-geo/bd-districts.json").then(r=>r.json()).then(d=>setAllDistricts(d.districts||[])).catch(()=>{});
  }, []);

  // Load subcategories when category changes
  useEffect(() => {
    if (category === "ALL") { setSubCategories([]); setSubcategory("ALL"); return; }
    const parent = dbCategories.find(c => c.slug === category);
    if (!parent) { setSubCategories([]); return; }
    fetch(`/api/categories?type=PRODUCT&parentId=${parent._id}`)
      .then(r=>r.json()).then(d=>setSubCategories(d.categories||[])).catch(()=>setSubCategories([]));
  }, [category, dbCategories]);

  // Filter districts by division
  useEffect(() => {
    if (division === "ALL") { setFilteredDistricts(allDistricts); return; }
    const div = divisions.find(d => d.name === division);
    setFilteredDistricts(div ? allDistricts.filter(d => d.division_id === div.id) : allDistricts);
    setDistrict("ALL");
  }, [division, divisions, allDistricts]);

  const debouncedSearch = useDebounce(search, 500);
  const debouncedMinPrice = useDebounce(minPrice, 500);
  const debouncedMaxPrice = useDebounce(maxPrice, 500);

  const { trackEvent } = useTracking();

  // Track search queries specifically when debouncedSearch changes and isn't empty
  useEffect(() => {
    if (debouncedSearch && debouncedSearch.trim().length > 2) {
      trackEvent({
        actionType: "SEARCH",
        metadata: {
          searchTerm: debouncedSearch.trim(),
        },
      });
    }
  }, [debouncedSearch, trackEvent]);

  // Active filter count for mobile badge
  const activeFilterCount = [
    category !== "ALL",
    subcategory !== "ALL",
    division !== "ALL",
    district !== "ALL",
    debouncedMinPrice,
    debouncedMaxPrice,
    inStock,
  ].filter(Boolean).length;

  // Update URL when filters change
  useEffect(() => {
    const params = new URLSearchParams();
    if (page > 1) params.set("page", page.toString());
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (category && category !== "ALL") params.set("category", category);
    if (subcategory && subcategory !== "ALL") params.set("subcategory", subcategory);
    if (division && division !== "ALL") params.set("division", division);
    if (district && district !== "ALL") params.set("district", district);
    if (sort && sort !== "newest") params.set("sort", sort);
    if (debouncedMinPrice) params.set("minPrice", debouncedMinPrice);
    if (debouncedMaxPrice) params.set("maxPrice", debouncedMaxPrice);
    if (inStock) params.set("inStock", "true");

    router.replace(`/products?${params.toString()}`, { scroll: false });

    // Fetch products
    fetchProducts(params);
  }, [
    page,
    debouncedSearch,
    category,
    subcategory,
    division,
    district,
    sort,
    debouncedMinPrice,
    debouncedMaxPrice,
    inStock,
    router,
  ]);

  const fetchProducts = async (params: URLSearchParams) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/products?${params.toString()}`);
      const data = await res.json();

      if (data.success) {
        setProducts(data.data.products);
        setTotal(data.data.pagination.total);
      }
    } catch (error) {
      console.error("Failed to fetch products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClearFilters = () => {
    setSearch("");
    setCategory("ALL");
    setSubcategory("ALL");
    setDivision("ALL");
    setDistrict("ALL");
    setSort("newest");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setPage(1);
    router.push("/products");
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      {/* Top bar: search + sort + view toggle */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50 h-4 w-4" />
          <Input
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-10 h-11 bg-background border-border rounded-xl shadow-xs"
          />
        </div>

        <div className="flex gap-2">
          {/* Sort */}
          <Select
            value={sort}
            onValueChange={(val) => {
              setSort(val);
              setPage(1);
            }}
          >
          <SelectTrigger className="h-11 w-44 bg-background border-border rounded-xl shadow-xs">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="price_low">Price: Low → High</SelectItem>
              <SelectItem value="price_high">Price: High → Low</SelectItem>
              <SelectItem value="best_selling">Best Selling</SelectItem>
            </SelectContent>
          </Select>

          {/* View Toggle */}
          <div className="hidden sm:flex border border-border rounded-xl overflow-hidden shadow-xs">
            <button
              onClick={() => setViewMode("grid")}
              className={`p-2.5 transition-colors ${viewMode === "grid" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-background text-muted-foreground/50 hover:text-muted-foreground"}`}
            >
              <Grid3X3 className="h-5 w-5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={`p-2.5 transition-colors ${viewMode === "list" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-background text-muted-foreground/50 hover:text-muted-foreground"}`}
            >
              <List className="h-5 w-5" />
            </button>
          </div>

          {/* Mobile Filter Toggle */}
          <Button
            variant="outline"
            className="sm:hidden h-11 rounded-xl shadow-xs relative border-border bg-background"
            onClick={() => setShowFilters(!showFilters)}
          >
            <SlidersHorizontal className="h-4 w-4 mr-2" />
            Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {category !== "ALL" && (
            <FilterChip
              label={category}
              onRemove={() => {
                setCategory("ALL");
                setPage(1);
              }}
            />
          )}
          {district !== "ALL" && (
            <FilterChip
              label={district}
              onRemove={() => {
                setDistrict("ALL");
                setPage(1);
              }}
            />
          )}
          {debouncedMinPrice && (
            <FilterChip
              label={`Min: ৳${debouncedMinPrice}`}
              onRemove={() => {
                setMinPrice("");
                setPage(1);
              }}
            />
          )}
          {debouncedMaxPrice && (
            <FilterChip
              label={`Max: ৳${debouncedMaxPrice}`}
              onRemove={() => {
                setMaxPrice("");
                setPage(1);
              }}
            />
          )}
          {inStock && (
            <FilterChip
              label="In Stock"
              onRemove={() => {
                setInStock(false);
                setPage(1);
              }}
            />
          )}
          <button
            onClick={handleClearFilters}
            className="text-sm text-muted-foreground hover:text-foreground underline underline-offset-2 ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="flex gap-6">
        {/* Sidebar Filters — desktop always visible, mobile togglable */}
        <aside
          className={`${showFilters ? "block" : "hidden"} sm:block w-full sm:w-64 flex-shrink-0 space-y-5`}
        >
          <div className="bg-card rounded-2xl border border-border shadow-xs p-5 space-y-5 sticky top-24">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">Filters</h3>
              {activeFilterCount > 0 && (
                <button
                  onClick={handleClearFilters}
                  className="text-xs text-emerald-600 dark:text-emerald-500 hover:underline"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Category */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Category
              </Label>
              <Select
                value={category}
                onValueChange={(val) => {
                  setCategory(val);
                  setSubcategory("ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger className="mt-1.5 rounded-xl bg-muted/30 border-border">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Categories</SelectItem>
                  {dbCategories.length > 0
                    ? dbCategories.map((cat) => (
                        <SelectItem key={cat._id} value={cat.slug}>
                          {cat.name}
                        </SelectItem>
                      ))
                    : CRAFT_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                </SelectContent>
              </Select>
            </div>

            {/* Subcategory — shown only when a parent category is selected */}
            {subCategories.length > 0 && (
              <div>
                <Label className="text-sm font-medium text-muted-foreground">
                  Subcategory
                </Label>
                <Select
                  value={subcategory}
                  onValueChange={(val) => {
                    setSubcategory(val);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="mt-1.5 rounded-xl bg-muted/30 border-border">
                    <SelectValue placeholder="All Subcategories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Subcategories</SelectItem>
                    {subCategories.map((sub) => (
                      <SelectItem key={sub._id} value={sub.slug}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Division */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Division
              </Label>
              <Select
                value={division}
                onValueChange={(val) => {
                  setDivision(val);
                  setDistrict("ALL");
                  setPage(1);
                }}
              >
                <SelectTrigger className="mt-1.5 rounded-xl bg-muted/30 border-border">
                  <SelectValue placeholder="All Divisions" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Divisions</SelectItem>
                  {divisions.map((div) => (
                    <SelectItem key={div.id} value={div.name}>
                      {div.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Location — District */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                District
              </Label>
              <Select
                value={district}
                onValueChange={(val) => {
                  setDistrict(val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="mt-1.5 rounded-xl bg-muted/30 border-border">
                  <SelectValue placeholder="All Districts" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Districts</SelectItem>
                  {(filteredDistricts.length > 0 ? filteredDistricts : allDistricts).map((dist) => (
                    <SelectItem key={dist.id} value={dist.name}>
                      {dist.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Price Range */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground">
                Price Range (৳)
              </Label>
              <div className="grid grid-cols-2 gap-2 mt-1.5">
                <Input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl bg-muted/30 border-border"
                />
                <Input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl bg-muted/30 border-border"
                />
              </div>
            </div>

            {/* In Stock */}
            <div className="flex items-center space-x-2 pt-1">
              <Checkbox
                id="inStock"
                checked={inStock}
                onCheckedChange={(checked) => {
                  setInStock(checked as boolean);
                  setPage(1);
                }}
              />
              <Label htmlFor="inStock" className="cursor-pointer text-sm">
                In Stock Only
              </Label>
            </div>
          </div>
        </aside>

        {/* Products Grid / List */}
        <div className="flex-1 min-w-0">
          {/* Result count */}
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm text-muted-foreground">
              {loading
                ? "Loading..."
                : `${total} ${total === 1 ? "product" : "products"} found`}
            </p>
          </div>

          {loading ? (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                  : "space-y-4"
              }
            >
              {[...Array(6)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-xs">
              <Package className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">
                No products found
              </h3>
              <p className="text-muted-foreground mb-6">
                Try adjusting your search or filters
              </p>
              <Button
                variant="outline"
                onClick={handleClearFilters}
                className="rounded-xl"
              >
                Clear all filters
              </Button>
            </div>
          ) : (
            <>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
                    : "space-y-4"
                }
              >
                {products.map((product: any) => (
                  <ProductBrowseCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-xl border-border hover:bg-muted font-medium"
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (page <= 3) {
                        pageNum = i + 1;
                      } else if (page >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = page - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setPage(pageNum)}
                          className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${
                            page === pageNum
                              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20"
                              : "text-muted-foreground hover:bg-muted border border-transparent hover:border-border"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= totalPages}
                    className="rounded-xl border-border hover:bg-muted font-medium"
                  >
                    Next
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Dynamic Content Blocks from Admin */}
      <PageContentBlocks page="products-page" />

      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[...Array(6)].map((_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          </div>
        }
      >
        <ProductContent />
      </Suspense>
    </div>
  );
}
