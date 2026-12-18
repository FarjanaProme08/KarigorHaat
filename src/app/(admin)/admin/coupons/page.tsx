"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Ticket,
  Plus,
  Search,
  Loader2,
  Trash2,
  Edit2,
  ToggleLeft,
  ToggleRight,
  Copy,
  Shield,
  User,
} from "lucide-react";

interface Coupon {
  _id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  validFrom: string;
  validUntil: string;
  usageLimit?: number;
  usedCount: number;
  perUserLimit: number;
  scope: "PLATFORM" | "ARTISAN";
  costBearer: "PLATFORM" | "SELLER";
  artisanId?: { _id: string; firstName: string; lastName: string };
  ngoId?: { _id: string; firstName: string; lastName: string };
  isActive: boolean;
  description?: string;
  createdAt: string;
}

interface SellerOption {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [scopeFilter, setScopeFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Seller search
  const [sellerSearch, setSellerSearch] = useState("");
  const [sellerOptions, setSellerOptions] = useState<SellerOption[]>([]);
  const [sellerLoading, setSellerLoading] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState<SellerOption | null>(null);

  const [form, setForm] = useState({
    code: "",
    type: "PERCENTAGE" as "PERCENTAGE" | "FIXED",
    value: 0,
    minOrderAmount: "",
    maxDiscount: "",
    validFrom: "",
    validUntil: "",
    usageLimit: "",
    perUserLimit: 1,
    scope: "PLATFORM" as "PLATFORM" | "ARTISAN",
    costBearer: "SELLER" as "PLATFORM" | "SELLER",
    description: "",
  });

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (scopeFilter !== "all") params.set("scope", scopeFilter);

      const res = await fetch(`/api/coupons?${params}`);
      const data = await res.json();
      if (data.success) {
        setCoupons(data.data.coupons);
      }
    } catch {
      toast.error("Failed to fetch coupons");
    } finally {
      setLoading(false);
    }
  }, [search, scopeFilter]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  // Search sellers (artisans or NGOs) when scope changes
  const searchSellers = useCallback(async (query: string, role: string) => {
    if (!query || query.length < 2) {
      setSellerOptions([]);
      return;
    }
    setSellerLoading(true);
    try {
      const params = new URLSearchParams({
        search: query,
        role: role,
        limit: "10",
      });
      const res = await fetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (data.success) {
        setSellerOptions(data.data.users || []);
      }
    } catch {
      // Silent fail
    } finally {
      setSellerLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (form.scope === "ARTISAN") {
        searchSellers(sellerSearch, form.scope);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [sellerSearch, form.scope, searchSellers]);

  const resetForm = () => {
    setForm({
      code: "",
      type: "PERCENTAGE",
      value: 0,
      minOrderAmount: "",
      maxDiscount: "",
      validFrom: "",
      validUntil: "",
      usageLimit: "",
      perUserLimit: 1,
      scope: "PLATFORM",
      costBearer: "SELLER",
      description: "",
    });
    setEditingCoupon(null);
    setShowCreate(false);
    setSelectedSeller(null);
    setSellerSearch("");
    setSellerOptions([]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload: any = {
        code: form.code,
        type: form.type,
        value: Number(form.value),
        validFrom: form.validFrom,
        validUntil: form.validUntil,
        perUserLimit: Number(form.perUserLimit),
        scope: form.scope,
        costBearer: form.costBearer,
        description: form.description || undefined,
      };
      if (form.minOrderAmount)
        payload.minOrderAmount = Number(form.minOrderAmount);
      if (form.maxDiscount) payload.maxDiscount = Number(form.maxDiscount);
      if (form.usageLimit) payload.usageLimit = Number(form.usageLimit);

      // Attach seller ID based on scope
      if (form.scope === "ARTISAN" && selectedSeller) {
        payload.artisanId = selectedSeller._id;
      }

      const url = editingCoupon
        ? `/api/coupons/${editingCoupon._id}`
        : "/api/coupons";
      const method = editingCoupon ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save coupon");

      toast.success(editingCoupon ? "Coupon updated!" : "Coupon created!");
      resetForm();
      fetchCoupons();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (coupon: Coupon) => {
    try {
      const res = await fetch(`/api/coupons/${coupon._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      if (!res.ok) throw new Error("Failed to update");
      toast.success(`Coupon ${coupon.isActive ? "deactivated" : "activated"}`);
      fetchCoupons();
    } catch {
      toast.error("Failed to toggle coupon status");
    }
  };

  const deleteCoupon = async (id: string) => {
    if (!confirm("Are you sure you want to delete this coupon?")) return;
    try {
      const res = await fetch(`/api/coupons/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Coupon deleted!");
      fetchCoupons();
    } catch {
      toast.error("Failed to delete coupon");
    }
  };

  const startEdit = (coupon: Coupon) => {
    setForm({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount?.toString() || "",
      maxDiscount: coupon.maxDiscount?.toString() || "",
      validFrom: new Date(coupon.validFrom).toISOString().slice(0, 16),
      validUntil: new Date(coupon.validUntil).toISOString().slice(0, 16),
      usageLimit: coupon.usageLimit?.toString() || "",
      perUserLimit: coupon.perUserLimit,
      scope: coupon.scope,
      costBearer: coupon.costBearer || "SELLER",
      description: coupon.description || "",
    });
    // Set selected seller if editing an artisan coupon
    if (coupon.artisanId) {
      setSelectedSeller({
        _id: coupon.artisanId._id,
        firstName: coupon.artisanId.firstName,
        lastName: coupon.artisanId.lastName,
        email: "",
      });
    } else {
      setSelectedSeller(null);
    }
    setEditingCoupon(coupon);
    setShowCreate(true);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Copied: ${code}`);
  };

  const isExpired = (date: string) => new Date(date) < new Date();

  const getScopeBadgeClasses = (scope: string) => {
    switch (scope) {
      case "PLATFORM":
        return "bg-blue-100 text-blue-700";
      case "ARTISAN":
        return "bg-amber-100 text-amber-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const getSellerName = (coupon: Coupon) => {
    if (coupon.artisanId) {
      return `${coupon.artisanId.firstName} ${coupon.artisanId.lastName}`;
    }
    return null;
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Ticket className="h-7 w-7 text-primary" />
            Coupon Management
          </h1>
          <p className="text-muted-foreground mt-1">
            Create and manage platform & artisan coupons
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Coupon
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search coupons..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
          />
        </div>
        <Select value={scopeFilter} onValueChange={setScopeFilter}>
          <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary">
            <SelectValue placeholder="All Scopes" />
          </SelectTrigger>
          <SelectContent className="bg-card border-border text-foreground">
            <SelectItem value="all">All Scopes</SelectItem>
            <SelectItem value="PLATFORM">Platform</SelectItem>
            <SelectItem value="ARTISAN">Artisan</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Create / Edit Form */}
      {showCreate && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-lg text-foreground">
              {editingCoupon ? "Edit Coupon" : "Create New Coupon"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={handleSubmit}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
            >
              <div className="space-y-1">
                <Label className="text-foreground/80">Code *</Label>
                <Input
                  value={form.code}
                  onChange={(e) =>
                    setForm({ ...form, code: e.target.value.toUpperCase() })
                  }
                  placeholder="SAVE20"
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Type *</Label>
                <Select
                  value={form.type}
                  onValueChange={(v: any) => setForm({ ...form, type: v })}
                >
                  <SelectTrigger className="bg-background border-border text-foreground focus:ring-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground">
                    <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                    <SelectItem value="FIXED">Fixed Amount (৳)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">
                  Value * {form.type === "PERCENTAGE" ? "(%)" : "(৳)"}
                </Label>
                <Input
                  type="number"
                  value={form.value}
                  onChange={(e) =>
                    setForm({ ...form, value: Number(e.target.value) })
                  }
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  min={0}
                  max={form.type === "PERCENTAGE" ? 100 : undefined}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Scope *</Label>
                <Select
                  value={form.scope}
                  onValueChange={(v: any) => {
                    setForm({ ...form, scope: v });
                    setSelectedSeller(null);
                    setSellerSearch("");
                    setSellerOptions([]);
                  }}
                >
                  <SelectTrigger className="bg-background border-border text-foreground focus:ring-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground">
                    <SelectItem value="PLATFORM">Platform-wide</SelectItem>
                    <SelectItem value="ARTISAN">Artisan-specific</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Cost Bearer *</Label>
                <Select
                  value={form.costBearer}
                  onValueChange={(v: any) => setForm({ ...form, costBearer: v })}
                >
                  <SelectTrigger className="bg-background border-border text-foreground focus:ring-primary">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground">
                    <SelectItem value="SELLER">
                      Deduct from Seller
                    </SelectItem>
                    <SelectItem value="PLATFORM">
                      Platform Bears Cost
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {form.costBearer === "PLATFORM"
                    ? "Platform absorbs the discount — seller gets full payout"
                    : "Discount is deducted from the seller's payout"}
                </p>
              </div>

              {/* Seller Search (for ARTISAN scopes) */}
              {form.scope === "ARTISAN" && (
                <div className="space-y-1">
                  <Label className="text-foreground/80">
                    Artisan *
                  </Label>
                  {selectedSeller ? (
                    <div className="flex items-center gap-2 border border-border rounded-md px-3 py-2 bg-background text-foreground shadow-inner">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm flex-1">
                        {selectedSeller.firstName} {selectedSeller.lastName}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSeller(null);
                          setSellerSearch("");
                        }}
                        className="text-muted-foreground hover:text-red-500 transition-colors"
                      >
                        ×
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Input
                        placeholder={`Search ${form.scope === "ARTISAN" ? "artisans" : "NGOs"}...`}
                        value={sellerSearch}
                        onChange={(e) => setSellerSearch(e.target.value)}
                        className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                      />
                      {sellerLoading && (
                        <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-slate-500" />
                      )}
                      {sellerOptions.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-1 border border-slate-700 rounded-md bg-slate-800 shadow-lg z-10 max-h-40 overflow-y-auto">
                          {sellerOptions.map((seller) => (
                            <button
                              key={seller._id}
                              type="button"
                              className="w-full text-left px-3 py-2 text-sm text-white hover:bg-slate-700 flex items-center gap-2"
                              onClick={() => {
                                setSelectedSeller(seller);
                                setSellerSearch("");
                                setSellerOptions([]);
                              }}
                            >
                              <User className="h-3.5 w-3.5 text-slate-400" />
                              {seller.firstName} {seller.lastName}
                              <span className="text-slate-400 text-xs ml-auto">
                                {seller.email}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <Label className="text-foreground/80">Valid From *</Label>
                <Input
                  type="datetime-local"
                  value={form.validFrom}
                  onChange={(e) =>
                    setForm({ ...form, validFrom: e.target.value })
                  }
                  className="bg-background border-border text-foreground focus-visible:ring-primary scheme-light dark:scheme-dark [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:p-1 [&::-webkit-calendar-picker-indicator]:rounded"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Valid Until *</Label>
                <Input
                  type="datetime-local"
                  value={form.validUntil}
                  onChange={(e) =>
                    setForm({ ...form, validUntil: e.target.value })
                  }
                  className="bg-background border-border text-foreground focus-visible:ring-primary scheme-light dark:scheme-dark [&::-webkit-calendar-picker-indicator]:opacity-70 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:p-1 [&::-webkit-calendar-picker-indicator]:rounded"
                  required
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Min Order Amount (৳)</Label>
                <Input
                  type="number"
                  value={form.minOrderAmount}
                  onChange={(e) =>
                    setForm({ ...form, minOrderAmount: e.target.value })
                  }
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Max Discount Cap (৳)</Label>
                <Input
                  type="number"
                  value={form.maxDiscount}
                  onChange={(e) =>
                    setForm({ ...form, maxDiscount: e.target.value })
                  }
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  placeholder="Optional"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Usage Limit</Label>
                <Input
                  type="number"
                  value={form.usageLimit}
                  onChange={(e) =>
                    setForm({ ...form, usageLimit: e.target.value })
                  }
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  placeholder="Unlimited"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-foreground/80">Per User Limit</Label>
                <Input
                  type="number"
                  value={form.perUserLimit}
                  onChange={(e) =>
                    setForm({ ...form, perUserLimit: Number(e.target.value) })
                  }
                  className="bg-background border-border text-foreground focus-visible:ring-primary"
                  min={1}
                />
              </div>
              <div className="space-y-1 md:col-span-2">
                <Label className="text-foreground/80">Description</Label>
                <Input
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="bg-background border-border text-foreground placeholder-muted-foreground focus-visible:ring-primary"
                  placeholder="e.g. 20% off on all Jamdani products"
                />
              </div>
              <div className="md:col-span-2 lg:col-span-3 flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={resetForm} className="border-border text-muted-foreground transition-all hover:bg-muted hover:text-foreground">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/20"
                >
                  {submitting && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  {editingCoupon ? "Update Coupon" : "Create Coupon"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Coupon List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : coupons.length === 0 ? (
        <Card className="bg-card border-border shadow-sm">
          <CardContent className="py-12 text-center">
            <Ticket className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">No coupons found</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {coupons.map((coupon) => (
            <Card
              key={coupon._id}
              className={`border transition-all bg-card shadow-sm ${!coupon.isActive || isExpired(coupon.validUntil)
                ? "opacity-60 border-border"
                : "border-primary/20 hover:border-primary/40"
                }`}
            >
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => copyCode(coupon.code)}
                        className="font-mono font-bold text-lg text-primary bg-primary/10 px-3 py-1 rounded-lg hover:bg-primary/20 flex items-center gap-1 transition-colors"
                      >
                        {coupon.code}
                        <Copy className="h-3.5 w-3.5 text-primary/70" />
                      </button>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${getScopeBadgeClasses(coupon.scope)}`}
                      >
                        {coupon.scope}
                      </span>
                      {/* Cost Bearer Badge */}
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full flex items-center gap-1 ${coupon.costBearer === "PLATFORM"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-orange-500/10 text-orange-400"
                          }`}
                      >
                        <Shield className="h-3 w-3" />
                        {coupon.costBearer === "PLATFORM"
                          ? "Platform"
                          : "Seller"}
                      </span>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${coupon.isActive && !isExpired(coupon.validUntil)
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-red-500/10 text-red-400"
                          }`}
                      >
                        {isExpired(coupon.validUntil)
                          ? "Expired"
                          : coupon.isActive
                            ? "Active"
                            : "Inactive"}
                      </span>
                    </div>
                     <p className="text-sm text-foreground/80 font-medium">
                      {coupon.type === "PERCENTAGE"
                        ? `${coupon.value}% off`
                        : `৳${coupon.value} off`}
                      {coupon.maxDiscount
                        ? ` (max ৳${coupon.maxDiscount})`
                        : ""}
                      {coupon.minOrderAmount
                        ? ` · Min order ৳${coupon.minOrderAmount}`
                        : ""}
                    </p>
                    {coupon.description && (
                      <p className="text-sm text-muted-foreground">
                        {coupon.description}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground/70">
                      <span>
                        Used: {coupon.usedCount}
                        {coupon.usageLimit ? `/${coupon.usageLimit}` : ""}
                      </span>
                      <span>Per user: {coupon.perUserLimit}</span>
                      <span>
                        Valid: {new Date(coupon.validFrom).toLocaleDateString()}{" "}
                        — {new Date(coupon.validUntil).toLocaleDateString()}
                      </span>
                       {getSellerName(coupon) && (
                        <span className="flex items-center gap-1">
                          <User className="h-3 w-3 text-primary" />
                          Artisan:{" "}
                          <span className="text-foreground/80">{getSellerName(coupon)}</span>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-col">
                     <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(coupon)}
                      className="border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                     <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleActive(coupon)}
                      title={coupon.isActive ? "Deactivate" : "Activate"}
                      className="border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground transition-all"
                    >
                      {coupon.isActive ? (
                        <ToggleRight className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <ToggleLeft className="h-3.5 w-3.5 text-muted-foreground/50" />
                      )}
                    </Button>
                     <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteCoupon(coupon._id)}
                      className="border-border bg-background text-red-500 hover:bg-red-500/10 hover:text-red-600 transition-all"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
