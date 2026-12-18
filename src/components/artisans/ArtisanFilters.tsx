"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X, MapPin, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
  parent: string | null;
}

interface Division {
  id: string;
  name: string;
  bn_name: string;
}

interface District {
  id: string;
  division_id: string;
  name: string;
  bn_name: string;
}

interface ArtisanFiltersProps {
  categories: string[];
  totalResults: number;
}

export default function ArtisanFilters({
  categories: legacyCategories,
  totalResults,
}: ArtisanFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  // Dynamic categories from DB
  const [dbCategories, setDbCategories] = useState<CategoryItem[]>([]);
  const [subCategories, setSubCategories] = useState<CategoryItem[]>([]);

  // BD Geo state
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [filteredDistricts, setFilteredDistricts] = useState<District[]>([]);

  // Fetch artisan categories from DB
  useEffect(() => {
    fetch("/api/categories?type=ARTISAN&parentId=root")
      .then((r) => r.json())
      .then((d) => setDbCategories(d.categories || []))
      .catch(() => {});
  }, []);

  // Fetch BD Geo data
  useEffect(() => {
    fetch("/bd-geo/bd-divisions.json")
      .then((r) => r.json())
      .then((d) => setDivisions(d.divisions || []))
      .catch(() => {});

    fetch("/bd-geo/bd-districts.json")
      .then((r) => r.json())
      .then((d) => setDistricts(d.districts || []))
      .catch(() => {});
  }, []);

  // When category changes, load subcategories
  const currentCategory = searchParams.get("category") || "";
  useEffect(() => {
    if (!currentCategory) {
      setSubCategories([]);
      return;
    }
    const parent = dbCategories.find((c) => c.slug === currentCategory);
    if (!parent) {
      setSubCategories([]);
      return;
    }
    fetch(`/api/categories?type=ARTISAN&parentId=${parent._id}`)
      .then((r) => r.json())
      .then((d) => setSubCategories(d.categories || []))
      .catch(() => setSubCategories([]));
  }, [currentCategory, dbCategories]);

  // When division changes, filter districts
  const currentDivision = searchParams.get("division") || "";
  useEffect(() => {
    if (!currentDivision) {
      setFilteredDistricts([]);
      return;
    }
    const div = divisions.find((d) => d.name === currentDivision);
    if (!div) {
      setFilteredDistricts(districts);
      return;
    }
    setFilteredDistricts(districts.filter((d) => d.division_id === div.id));
  }, [currentDivision, divisions, districts]);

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
      router.push(`/artisans?${params.toString()}`);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const updateParam = useCallback(
    (key: string, value: string | null, resetKeys?: string[]) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      // Reset dependent filters
      resetKeys?.forEach((k) => params.delete(k));
      params.delete("page");
      router.push(`/artisans?${params.toString()}`);
    },
    [router, searchParams],
  );

  const clearFilters = () => {
    setSearch("");
    router.push("/artisans");
  };

  const hasActiveFilters =
    searchParams.get("search") ||
    searchParams.get("category") ||
    searchParams.get("subcategory") ||
    searchParams.get("division") ||
    searchParams.get("district") ||
    searchParams.get("customOrderOnly") ||
    searchParams.get("sort");

  // Combine: show DB categories if available, otherwise fall back to legacy
  const topCategories =
    dbCategories.length > 0
      ? dbCategories
      : legacyCategories.map((c) => ({ _id: c, name: c, slug: c, parent: null }));

  const FilterControls = ({ mobile = false }) => (
    <>
      {/* Category */}
      <div className={mobile ? "" : "min-w-[160px]"}>
        {mobile && <Label className="text-sm font-medium mb-2 block">Category</Label>}
        <Select
          value={searchParams.get("category") || "all"}
          onValueChange={(v) => updateParam("category", v, ["subcategory"])}
        >
          <SelectTrigger className={mobile ? "w-full" : "w-[160px]"}>
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {topCategories.map((cat) => (
              <SelectItem key={cat._id} value={cat.slug}>
                {cat.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Subcategory — shown only when parent category and subcats exist */}
      {subCategories.length > 0 && (
        <div className={mobile ? "" : "min-w-[150px]"}>
          {mobile && <Label className="text-sm font-medium mb-2 block">Subcategory</Label>}
          <Select
            value={searchParams.get("subcategory") || "all"}
            onValueChange={(v) => updateParam("subcategory", v)}
          >
            <SelectTrigger className={mobile ? "w-full" : "w-[150px]"}>
              <SelectValue placeholder="All Subcategories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Subcategories</SelectItem>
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
      <div className={mobile ? "" : "min-w-[140px]"}>
        {mobile && <Label className="text-sm font-medium mb-2 block">Division</Label>}
        <Select
          value={searchParams.get("division") || "all"}
          onValueChange={(v) => updateParam("division", v, ["district"])}
        >
          <SelectTrigger className={mobile ? "w-full" : "w-[140px]"}>
            <SelectValue placeholder="All Divisions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Divisions</SelectItem>
            {divisions.map((div) => (
              <SelectItem key={div.id} value={div.name}>
                {div.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* District — shown only when division is selected */}
      {currentDivision && filteredDistricts.length > 0 && (
        <div className={mobile ? "" : "min-w-[150px]"}>
          {mobile && <Label className="text-sm font-medium mb-2 block">District</Label>}
          <Select
            value={searchParams.get("district") || "all"}
            onValueChange={(v) => updateParam("district", v)}
          >
            <SelectTrigger className={mobile ? "w-full" : "w-[150px]"}>
              <SelectValue placeholder="All Districts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Districts</SelectItem>
              {filteredDistricts.map((dist) => (
                <SelectItem key={dist.id} value={dist.name}>
                  {dist.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Sort */}
      <div className={mobile ? "" : "min-w-[150px]"}>
        {mobile && <Label className="text-sm font-medium mb-2 block">Sort By</Label>}
        <Select
          value={searchParams.get("sort") || "rating"}
          onValueChange={(v) => updateParam("sort", v)}
        >
          <SelectTrigger className={mobile ? "w-full" : "w-[150px]"}>
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="rating">Top Rated</SelectItem>
            <SelectItem value="reviews">Most Reviews</SelectItem>
            <SelectItem value="experience">Experience</SelectItem>
            <SelectItem value="newest">Newest</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Custom Order Toggle */}
      <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg whitespace-nowrap border border-border">
        <Switch
          id={mobile ? "customOrderMobile" : "customOrder"}
          checked={searchParams.get("customOrderOnly") === "true"}
          onCheckedChange={(checked) =>
            updateParam("customOrderOnly", checked ? "true" : null)
          }
        />
        <Label
          htmlFor={mobile ? "customOrderMobile" : "customOrder"}
          className="text-sm text-muted-foreground cursor-pointer"
        >
          Custom Orders
        </Label>
      </div>
    </>
  );

  return (
    <div className="space-y-4">
      {/* Search and Filter Toggle Row */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search artisans by name, specialty..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Filter Toggle (Mobile) */}
        <Button
          variant="outline"
          onClick={() => setIsFiltersOpen(!isFiltersOpen)}
          className="sm:hidden"
        >
          <SlidersHorizontal className="h-4 w-4 mr-2" />
          Filters
          {hasActiveFilters && (
            <span className="ml-1 bg-emerald-500 text-white text-xs w-4 h-4 rounded-full flex items-center justify-center">
              !
            </span>
          )}
        </Button>

        {/* Desktop Filters */}
        <div className="hidden sm:flex items-center gap-3 flex-wrap">
          <FilterControls />
        </div>
      </div>

      {/* Mobile Filters Panel */}
      {isFiltersOpen && (
        <div className="sm:hidden p-4 bg-muted/50 border border-border rounded-lg space-y-4 animate-in slide-in-from-top-2">
          <FilterControls mobile />
        </div>
      )}

      {/* Active filter chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 items-center">
          {searchParams.get("category") && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-full text-xs font-medium border border-emerald-500/20">
              {topCategories.find((c) => c.slug === searchParams.get("category"))?.name ||
                searchParams.get("category")}
              <button onClick={() => updateParam("category", null, ["subcategory"])}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {searchParams.get("subcategory") && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-teal-500/10 text-teal-700 dark:text-teal-400 rounded-full text-xs font-medium border border-teal-500/20">
              {subCategories.find((c) => c.slug === searchParams.get("subcategory"))?.name ||
                searchParams.get("subcategory")}
              <button onClick={() => updateParam("subcategory", null)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {searchParams.get("division") && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-500/10 text-blue-700 dark:text-blue-400 rounded-full text-xs font-medium border border-blue-500/20">
              <MapPin className="h-3 w-3" />
              {searchParams.get("division")}
              <button onClick={() => updateParam("division", null, ["district"])}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          {searchParams.get("district") && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 rounded-full text-xs font-medium border border-indigo-500/20">
              <MapPin className="h-3 w-3" />
              {searchParams.get("district")}
              <button onClick={() => updateParam("district", null)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
      )}

      {/* Results Count and Clear */}
      <div className="flex items-center justify-between text-sm">
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">{totalResults}</span>{" "}
          {totalResults === 1 ? "artisan" : "artisans"} found
        </p>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-emerald-600 dark:text-emerald-500 hover:underline font-medium flex items-center gap-1"
          >
            <X className="h-3 w-3" />
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
