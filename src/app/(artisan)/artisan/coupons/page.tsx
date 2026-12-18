"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
  scope: "ARTISAN";
  isActive: boolean;
  description?: string;
  createdAt: string;
}

export default function ArtisanCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    description: "",
  });

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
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
  }, [search]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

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
      description: "",
    });
    setEditingCoupon(null);
    setShowCreate(false);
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
        scope: "ARTISAN", // Always ARTISAN for artisan panel
        description: form.description || undefined,
      };
      if (form.minOrderAmount)
        payload.minOrderAmount = Number(form.minOrderAmount);
      if (form.maxDiscount) payload.maxDiscount = Number(form.maxDiscount);
      if (form.usageLimit) payload.usageLimit = Number(form.usageLimit);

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
      description: coupon.description || "",
    });
    setEditingCoupon(coupon);
    setShowCreate(true);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast.success(`Copied: ${code}`);
  };

  const isExpired = (date: string) => new Date(date) < new Date();

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Ticket className="h-7 w-7 text-amber-600" />
            My Coupons
          </h1>
          <p className="text-muted-foreground mt-1">
            Create discount coupons for your products
          </p>
        </div>
        <Button
          onClick={() => {
            resetForm();
            setShowCreate(true);
          }}
          className="bg-amber-600 hover:bg-amber-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          Create Coupon
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search your coupons..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-10 bg-card border-border"
        />
      </div>

      {/* Create / Edit Form Modal */}
      <Dialog open={showCreate} onOpenChange={(open) => { if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg text-foreground">
              {editingCoupon ? "Edit Coupon" : "Create New Coupon"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            <div className="space-y-1">
              <Label>Code *</Label>
              <Input
                value={form.code}
                onChange={(e) =>
                  setForm({ ...form, code: e.target.value.toUpperCase() })
                }
                placeholder="MYSHOP10"
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Type *</Label>
              <Select
                value={form.type}
                onValueChange={(v: any) => setForm({ ...form, type: v })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PERCENTAGE">Percentage (%)</SelectItem>
                  <SelectItem value="FIXED">Fixed Amount (৳)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>
                Value * {form.type === "PERCENTAGE" ? "(%)" : "(৳)"}
              </Label>
              <Input
                type="number"
                value={form.value}
                onChange={(e) =>
                  setForm({ ...form, value: Number(e.target.value) })
                }
                min={0}
                max={form.type === "PERCENTAGE" ? 100 : undefined}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Min Order Amount (৳)</Label>
              <Input
                type="number"
                value={form.minOrderAmount}
                onChange={(e) =>
                  setForm({ ...form, minOrderAmount: e.target.value })
                }
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1">
              <Label>Valid From *</Label>
              <Input
                type="datetime-local"
                value={form.validFrom}
                onChange={(e) =>
                  setForm({ ...form, validFrom: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Valid Until *</Label>
              <Input
                type="datetime-local"
                value={form.validUntil}
                onChange={(e) =>
                  setForm({ ...form, validUntil: e.target.value })
                }
                required
              />
            </div>
            <div className="space-y-1">
              <Label>Max Discount Cap (৳)</Label>
              <Input
                type="number"
                value={form.maxDiscount}
                onChange={(e) =>
                  setForm({ ...form, maxDiscount: e.target.value })
                }
                placeholder="Optional"
              />
            </div>
            <div className="space-y-1">
              <Label>Usage Limit</Label>
              <Input
                type="number"
                value={form.usageLimit}
                onChange={(e) =>
                  setForm({ ...form, usageLimit: e.target.value })
                }
                placeholder="Unlimited"
              />
            </div>
            <div className="space-y-1 md:col-span-2">
              <Label>Description</Label>
              <Input
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
                placeholder="e.g. 10% off on all my products"
              />
            </div>
            <div className="md:col-span-2 flex gap-2 justify-end">
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="bg-amber-600 hover:bg-amber-700"
              >
                {submitting && (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                )}
                {editingCoupon ? "Update Coupon" : "Create Coupon"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Coupon List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
        </div>
      ) : coupons.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="py-12 text-center">
            <Ticket className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground">
              {search
                ? "No coupons match your search"
                : "You haven't created any coupons yet"}
            </p>
            {!search && (
              <Button
                className="mt-4 bg-amber-600 hover:bg-amber-700"
                onClick={() => {
                  resetForm();
                  setShowCreate(true);
                }}
              >
                Create Your First Coupon
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {coupons.map((coupon) => (
            <Card
              key={coupon._id}
              className={`border transition-all bg-card ${
                !coupon.isActive || isExpired(coupon.validUntil)
                  ? "opacity-60 border-border"
                  : "border-amber-500/20 hover:border-amber-500/40"
              }`}
            >
              <CardContent className="p-4 sm:p-6">
                <div className="flex flex-col sm:flex-row justify-between gap-4">
                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => copyCode(coupon.code)}
                        className="font-mono font-bold text-lg text-amber-700 dark:text-amber-400 bg-amber-500/10 px-3 py-1 rounded-lg hover:bg-amber-500/20 flex items-center gap-1"
                      >
                        {coupon.code}
                        <Copy className="h-3.5 w-3.5 text-amber-500/50" />
                      </button>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                          coupon.isActive && !isExpired(coupon.validUntil)
                            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                            : "bg-red-500/10 text-red-700 dark:text-red-400 border border-red-500/20"
                        }`}
                      >
                        {isExpired(coupon.validUntil)
                          ? "Expired"
                          : coupon.isActive
                            ? "Active"
                            : "Inactive"}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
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
                    <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                      <span>
                        Used: {coupon.usedCount}
                        {coupon.usageLimit ? `/${coupon.usageLimit}` : ""}
                      </span>
                      <span>Per user: {coupon.perUserLimit}</span>
                      <span>
                        Valid: {new Date(coupon.validFrom).toLocaleDateString()}{" "}
                        — {new Date(coupon.validUntil).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 sm:flex-col">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => startEdit(coupon)}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleActive(coupon)}
                      title={coupon.isActive ? "Deactivate" : "Activate"}
                    >
                      {coupon.isActive ? (
                        <ToggleRight className="h-3.5 w-3.5 text-green-600" />
                      ) : (
                        <ToggleLeft className="h-3.5 w-3.5 text-gray-400" />
                      )}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => deleteCoupon(coupon._id)}
                      className="text-red-500 hover:text-red-700"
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
