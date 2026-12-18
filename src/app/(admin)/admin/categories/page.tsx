"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plus,
  Loader2,
  Edit2,
  Trash2,
  ChevronRight,
  Tag,
  Save,
  X,
  Package,
  Users,
  FolderOpen,
  ChevronDown,
  Briefcase,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

type CategoryType = "PRODUCT" | "ARTISAN" | "GIG";

interface Category {
  _id: string;
  name: string;
  slug: string;
  type: CategoryType;
  parent: string | null;
  description?: string;
  icon?: string;
  image?: { url: string; publicId?: string };
  pattern?: string;
  isActive: boolean;
  sortOrder: number;
}

const TABS: { type: CategoryType; label: string; icon: React.ReactNode; color: string }[] = [
  { type: "PRODUCT", label: "Product", icon: <Package className="w-4 h-4" />, color: "emerald" },
  { type: "ARTISAN", label: "Artisan", icon: <Users className="w-4 h-4" />, color: "blue" },
  { type: "GIG", label: "Gig", icon: <Briefcase className="w-4 h-4" />, color: "purple" },
];

const TAB_COLORS: Record<CategoryType, { active: string; btn: string }> = {
  PRODUCT: { active: "border-emerald-500 text-emerald-400", btn: "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20" },
  ARTISAN: { active: "border-blue-500 text-blue-400", btn: "bg-blue-500 hover:bg-blue-600 shadow-blue-500/20" },
  GIG: { active: "border-purple-500 text-purple-400", btn: "bg-purple-500 hover:bg-purple-600 shadow-purple-500/20" },
};

interface FormState {
  name: string;
  description: string;
  icon: string;
  sortOrder: string;
}

const emptyForm: FormState = { name: "", description: "", icon: "", sortOrder: "0" };

export default function AdminCategoriesPage() {
  const [activeType, setActiveType] = useState<CategoryType>("PRODUCT");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [createParentId, setCreateParentId] = useState<string | null>(null);
  const [createForm, setCreateForm] = useState<FormState>(emptyForm);
  const [creating, setCreating] = useState(false);

  // Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  // Expansion state for top-level categories
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/categories?type=${activeType}&includeInactive=true`,
      );
      const data = await res.json();
      setCategories(data.categories || []);
    } catch {
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, [activeType]);

  useEffect(() => {
    fetchCategories();
    // Reset UI state when switching tabs
    setShowCreateForm(false);
    setCreateParentId(null);
    setEditingId(null);
    setExpanded(new Set());
  }, [fetchCategories]);

  const topLevel = categories.filter((c) => !c.parent);
  const getChildren = (parentId: string) =>
    categories.filter((c) => c.parent === parentId);

  const handleCreate = async () => {
    if (!createForm.name.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: createForm.name.trim(),
          type: activeType,
          parentId: createParentId,
          description: createForm.description.trim() || undefined,
          icon: createForm.icon.trim() || undefined,
          sortOrder: parseInt(createForm.sortOrder) || 0,
        }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.message);
      }
      toast.success(createParentId ? "Subcategory created!" : "Category created!");
      setCreateForm(emptyForm);
      setShowCreateForm(false);
      setCreateParentId(null);
      fetchCategories();
    } catch (err: any) {
      toast.error(err.message || "Failed to create");
    } finally {
      setCreating(false);
    }
  };

  const handleUpdate = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: id,
          name: editForm.name,
          description: editForm.description,
          icon: editForm.icon,
          sortOrder: parseInt(editForm.sortOrder) || 0,
        }),
      });
      if (!res.ok) throw new Error("Failed to update");
      toast.success("Updated!");
      setEditingId(null);
      fetchCategories();
    } catch {
      toast.error("Failed to update");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: Category) => {
    try {
      await fetch("/api/admin/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: cat._id, isActive: !cat.isActive }),
      });
      setCategories((prev) =>
        prev.map((c) => (c._id === cat._id ? { ...c, isActive: !c.isActive } : c)),
      );
    } catch {
      toast.error("Failed to update");
    }
  };

  const handleDelete = async (id: string, hasChildren: boolean) => {
    const msg = hasChildren
      ? "Delete this category and ALL its subcategories?"
      : "Delete this category?";
    if (!confirm(msg)) return;
    try {
      const res = await fetch(`/api/admin/categories?id=${id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete");
      toast.success("Deleted!");
      fetchCategories();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat._id);
    setEditForm({
      name: cat.name,
      description: cat.description || "",
      icon: cat.icon || "",
      sortOrder: String(cat.sortOrder),
    });
  };

  const colors = TAB_COLORS[activeType];

  const renderCategoryRow = (cat: Category, isChild = false) => {
    const children = getChildren(cat._id);
    const isExpanded = expanded.has(cat._id);

    return (
      <div key={cat._id}>
        <div
          className={`flex items-center gap-3 px-4 py-3.5 hover:bg-muted/50 transition-colors ${isChild ? "pl-10 border-l-2 border-border" : ""}`}
        >
          {/* Expand toggle (top-level with children) */}
          {!isChild && (
            <button
              onClick={() => {
                setExpanded((prev) => {
                  const next = new Set(prev);
                  if (next.has(cat._id)) next.delete(cat._id);
                  else next.add(cat._id);
                  return next;
                });
              }}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              {children.length > 0 ? (
                isExpanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )
              ) : (
                <Tag className="w-4 h-4 opacity-30" />
              )}
            </button>
          )}
          {isChild && <Tag className="w-3.5 h-3.5 text-muted-foreground/50 flex-shrink-0" />}

          {editingId === cat._id ? (
            <div className="flex-1 flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Name"
                className="px-3 py-1.5 rounded-lg bg-background border border-border text-foreground text-sm focus:border-primary outline-none w-40 flex-1"
              />
              <input
                type="text"
                value={editForm.description}
                onChange={(e) => setEditForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Description"
                className="px-3 py-1.5 rounded-lg bg-background border border-border text-foreground text-sm focus:border-primary outline-none flex-1"
              />
              <input
                type="text"
                value={editForm.icon}
                onChange={(e) => setEditForm((f) => ({ ...f, icon: e.target.value }))}
                placeholder="Icon/emoji"
                className="px-3 py-1.5 rounded-lg bg-background border border-border text-foreground text-sm focus:border-primary outline-none w-20"
              />
              <button
                onClick={() => handleUpdate(cat._id)}
                disabled={saving}
                className="p-1.5 rounded-lg bg-muted text-emerald-600 dark:text-emerald-400 hover:bg-muted/80 transition-colors"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setEditingId(null)}
                className="p-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Image preview for GIG categories */}
              {activeType === "GIG" && !isChild && (
                <div className="w-12 h-8 rounded overflow-hidden flex-shrink-0">
                  {cat.image?.url ? (
                    <img src={cat.image.url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div
                      className="w-full h-full"
                      style={{ background: cat.pattern || "linear-gradient(135deg, #667eea, #764ba2)" }}
                    />
                  )}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  {cat.icon && <span className="text-base">{cat.icon}</span>}
                  <span className="font-medium text-foreground">{cat.name}</span>
                  <span className="text-xs text-muted-foreground bg-muted border border-border px-2 py-0.5 rounded-full">
                    {cat.slug}
                  </span>
                  {children.length > 0 && (
                    <span className="text-xs text-slate-500">
                      {children.length} sub
                    </span>
                  )}
                </div>
                {cat.description && (
                  <p className="text-xs text-muted-foreground mt-0.5 pl-0.5">{cat.description}</p>
                )}
              </div>

              {/* Add subcategory button (top-level only) */}
              {!isChild && (
                <button
                  onClick={() => {
                    setCreateParentId(cat._id);
                    setShowCreateForm(true);
                    setExpanded((prev) => new Set([...prev, cat._id]));
                  }}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
                  title="Add subcategory"
                >
                  <Plus className="w-4 h-4" />
                </button>
              )}

              <button
                onClick={() => handleToggleActive(cat)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-colors ${
                  cat.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-muted text-muted-foreground border border-border"
                }`}
              >
                {cat.isActive ? "Active" : "Inactive"}
              </button>

              <button
                onClick={() => startEdit(cat)}
                className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <Edit2 className="w-4 h-4" />
              </button>

              <button
                onClick={() => handleDelete(cat._id, children.length > 0)}
                className="p-1.5 rounded-lg hover:bg-red-900/30 text-red-500 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* Subcategories */}
        {isExpanded && children.length > 0 && (
          <div className="border-b border-border/50">
            {children.map((child) => renderCategoryRow(child, true))}
          </div>
        )}

        {/* Inline subcategory creation form */}
        {isExpanded && createParentId === cat._id && showCreateForm && (
          <div className="pl-10 pr-4 py-3 bg-muted/20 border-l-2 border-primary/30">
            <CreateForm
              form={createForm}
              setForm={setCreateForm}
              onSubmit={handleCreate}
              onCancel={() => {
                setShowCreateForm(false);
                setCreateParentId(null);
              }}
              creating={creating}
              label="New Subcategory"
            />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Category Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage categories and subcategories for products and artisans.
          </p>
        </div>
        <button
          onClick={() => {
            setCreateParentId(null);
            setShowCreateForm(!showCreateForm);
          }}
          className={`px-4 py-2.5 text-white font-medium rounded-xl flex items-center gap-2 shadow-lg hover:brightness-110 active:scale-[0.98] transition-all ${colors.btn}`}
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted/50 p-1 rounded-xl border border-border w-fit shadow-sm">
        {TABS.map((tab) => (
          <button
            key={tab.type}
            onClick={() => setActiveType(tab.type)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeType === tab.type
                ? "bg-background text-foreground shadow-sm ring-1 ring-border"
                : "text-muted-foreground hover:text-foreground hover:bg-muted"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Top-level create form */}
      {showCreateForm && !createParentId && (
        <div className="bg-card rounded-2xl p-5 border border-border shadow-sm">
          <h3 className="text-sm font-semibold text-foreground mb-4">New Top-Level Category</h3>
          <CreateForm
            form={createForm}
            setForm={setCreateForm}
            onSubmit={handleCreate}
            onCancel={() => setShowCreateForm(false)}
            creating={creating}
            label="Create"
          />
        </div>
      )}

      {/* Categories list */}
      {loading ? (
        <div className="bg-card rounded-xl border border-border flex items-center justify-center py-20 shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : topLevel.length === 0 ? (
        <div className="bg-card rounded-2xl p-12 text-center border border-border shadow-sm">
          <FolderOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-foreground">No categories yet</h3>
          <p className="text-muted-foreground mt-1 text-sm">
            Click &quot;Add Category&quot; or run the seed API to populate defaults.
          </p>
        </div>
      ) : (
        <div className="bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden shadow-sm">
          {topLevel.map((cat) => renderCategoryRow(cat))}
        </div>
      )}

      <p className="text-xs text-muted-foreground">
        Tip: After seeding, visit{" "}
        <code className="bg-muted px-1.5 py-0.5 rounded text-foreground/80">
          /api/seed?target=categories
        </code>{" "}
        to populate default categories.
      </p>
    </div>
  );
}

function CreateForm({
  form,
  setForm,
  onSubmit,
  onCancel,
  creating,
  label,
}: {
  form: FormState;
  setForm: React.Dispatch<React.SetStateAction<FormState>>;
  onSubmit: () => void;
  onCancel: () => void;
  creating: boolean;
  label: string;
}) {
  return (
    <div className="space-y-3">
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="Category name *"
          className="flex-1 min-w-32 px-4 py-2.5 rounded-xl bg-background border border-border text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder-muted-foreground transition-all"
        />
        <input
          type="text"
          value={form.icon}
          onChange={(e) => setForm((f) => ({ ...f, icon: e.target.value }))}
          placeholder="Icon / emoji"
          className="w-28 px-4 py-2.5 rounded-xl bg-background border border-border text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder-muted-foreground transition-all"
        />
        <input
          type="number"
          value={form.sortOrder}
          onChange={(e) => setForm((f) => ({ ...f, sortOrder: e.target.value }))}
          placeholder="Order"
          className="w-20 px-4 py-2.5 rounded-xl bg-background border border-border text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder-muted-foreground transition-all"
        />
      </div>
      <input
        type="text"
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder="Description (optional)"
        className="w-full px-4 py-2.5 rounded-xl bg-background border border-border text-foreground focus:ring-2 focus:ring-primary/20 outline-none placeholder-muted-foreground transition-all"
      />
      <div className="flex gap-2">
        <button
          onClick={onSubmit}
          disabled={creating || !form.name.trim()}
          className="px-5 py-2.5 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2 shadow-md transition-all active:scale-95"
        >
          {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {label}
        </button>
        <button
          onClick={onCancel}
          className="px-5 py-2.5 bg-muted text-muted-foreground border border-border rounded-xl hover:bg-muted/80 transition-all active:scale-95"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
