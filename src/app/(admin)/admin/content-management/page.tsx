"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import Image from "next/image";
import { CRAFT_CATEGORIES } from "@/lib/constants";
import {
  Plus,
  Pencil,
  Trash2,
  GripVertical,
  Eye,
  EyeOff,
  ChevronDown,
  X,
  Upload,
  Image as ImageIcon,
  Layers,
  FileText,
  ShoppingBag,
  Users,
  Grid3X3,
  BookOpen,
  Megaphone,
  Code,
  Bell,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

// ============================================================================
// Types
// ============================================================================

const BLOCK_TYPES = [
  {
    value: "HERO_CAROUSEL",
    label: "Hero Carousel",
    icon: Layers,
    description: "Full-width image carousel with text overlays and CTAs",
  },
  {
    value: "SECTION_PRODUCTS",
    label: "Product Section",
    icon: ShoppingBag,
    description: "Display products as a grid or carousel",
  },
  {
    value: "SECTION_ARTISANS",
    label: "Artisan Section",
    icon: Users,
    description: "Showcase artisans as a grid or carousel",
  },
  {
    value: "CATEGORY_GRID",
    label: "Category Grid",
    icon: Grid3X3,
    description: "Visual category cards with images/icons",
  },
  {
    value: "ARTISAN_STORY",
    label: "Artisan Story",
    icon: BookOpen,
    description: "Spotlight on an artisan with their story",
  },
  {
    value: "BANNER",
    label: "Promo Banner",
    icon: Megaphone,
    description: "Promotional banner with image and link",
  },
  {
    value: "HTML_BLOCK",
    label: "HTML Block",
    icon: Code,
    description: "Custom HTML content block",
  },
  {
    value: "POPUP",
    label: "Popup",
    icon: Bell,
    description: "Modal popup with frequency control",
  },
];

const PAGES = [
  { value: "homepage", label: "Homepage" },
  { value: "artisans-page", label: "Artisans Page" },
  { value: "products-page", label: "Products Page" },
  { value: "tshirts-page", label: "T-Shirts Page" },
  { value: "stores-page", label: "Stores Page" },
];

interface ContentBlock {
  _id: string;
  identifier: string;
  type: string;
  page: string;
  title: string;
  subtitle?: string;
  isActive: boolean;
  sortOrder: number;
  config: any;
  startDate?: string;
  endDate?: string;
}

// ============================================================================
// SlideEditor
// ============================================================================

function SlideEditor({
  slides,
  onChange,
}: {
  slides: any[];
  onChange: (s: any[]) => void;
}) {
  const [uploading, setUploading] = useState<number | null>(null);

  const addSlide = () => {
    onChange([
      ...slides,
      { title: "", subtitle: "", image: null, link: "", buttonText: "" },
    ]);
  };

  const removeSlide = (idx: number) => {
    onChange(slides.filter((_, i) => i !== idx));
  };

  const updateSlide = (idx: number, field: string, value: any) => {
    const updated = [...slides];
    updated[idx] = { ...updated[idx], [field]: value };
    onChange(updated);
  };

  const handleImageUpload = async (idx: number, file: File) => {
    setUploading(idx);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload/image", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        updateSlide(idx, "image", data.data);
      } else {
        toast.error("Image upload failed");
      }
    } catch {
      toast.error("Image upload failed");
    } finally {
      setUploading(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-foreground text-sm font-bold">Slides</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addSlide}
          className="border-border text-foreground hover:bg-muted font-bold shadow-sm transition-all"
        >
          <Plus className="h-3 w-3 mr-1" /> Add Slide
        </Button>
      </div>
      {slides.map((slide, idx) => (
        <div
          key={idx}
          className="border border-border rounded-xl p-4 space-y-3 bg-muted/30 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold text-primary">
              Slide {idx + 1}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeSlide(idx)}
              className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-7 w-7 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Image Upload */}
          <div>
            <Label className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1 mb-1 block">Image</Label>
            {slide.image?.url ? (
              <div className="relative w-full h-36 mt-1 rounded-xl overflow-hidden bg-muted border border-border shadow-inner group">
                <Image
                  src={slide.image.url}
                  alt="Slide"
                  fill
                  className="object-cover"
                  unoptimized
                />
                <button
                  type="button"
                  onClick={() => updateSlide(idx, "image", null)}
                  className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="mt-1 flex flex-col items-center justify-center w-full h-24 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImageUpload(idx, f);
                  }}
                />
                {uploading === idx ? (
                  <div className="flex flex-col items-center">
                    <Loader2 className="h-6 w-6 text-primary animate-spin" />
                    <span className="text-[10px] text-muted-foreground mt-2 font-bold uppercase">Uploading...</span>
                  </div>
                ) : (
                  <div className="text-center">
                    <Upload className="h-6 w-6 text-muted-foreground mx-auto mb-1 group-hover:text-primary group-hover:scale-110 transition-all" />
                    <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Upload slide image</span>
                  </div>
                )}
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1 mb-1 block">Title</Label>
              <Input
                value={slide.title || ""}
                onChange={(e) => updateSlide(idx, "title", e.target.value)}
                placeholder="Slide title"
                className="bg-background border-border text-foreground mt-1 h-9 font-bold focus:ring-primary shadow-inner"
              />
            </div>
            <div>
              <Label className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1 mb-1 block">Subtitle</Label>
              <Input
                value={slide.subtitle || ""}
                onChange={(e) => updateSlide(idx, "subtitle", e.target.value)}
                placeholder="Subtitle"
                className="bg-background border-border text-foreground mt-1 h-9 font-medium focus:ring-primary shadow-inner"
              />
            </div>
            <div>
              <Label className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1 mb-1 block">Link URL</Label>
              <Input
                value={slide.link || ""}
                onChange={(e) => updateSlide(idx, "link", e.target.value)}
                placeholder="/products or https://..."
                className="bg-background border-border text-foreground mt-1 h-9 font-mono text-xs focus:ring-primary shadow-inner"
              />
            </div>
            <div>
              <Label className="text-muted-foreground text-[10px] font-black uppercase tracking-widest pl-1 mb-1 block">Button Text</Label>
              <Input
                value={slide.buttonText || ""}
                onChange={(e) =>
                  updateSlide(idx, "buttonText", e.target.value)
                }
                placeholder="Shop Now"
                className="bg-background border-border text-foreground mt-1 h-9 font-bold focus:ring-primary shadow-inner"
              />
            </div>
          </div>
        </div>
      ))}
      {slides.length === 0 && (
        <div className="text-center py-8 bg-muted/20 border-2 border-dashed border-border rounded-xl">
           <ImageIcon className="h-8 w-8 text-muted-foreground/20 mx-auto mb-2" />
           <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
            No slides yet. Click &quot;Add Slide&quot; to get started.
          </p>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// CategoryEditor
// ============================================================================

function CategoryEditor({
  categories,
  onChange,
}: {
  categories: any[];
  onChange: (c: any[]) => void;
}) {
  const addCategory = () => {
    onChange([
      ...categories,
      { name: "", slug: "", image: null, icon: "", description: "" },
    ]);
  };

  const removeCategory = (idx: number) => {
    onChange(categories.filter((_, i) => i !== idx));
  };

  const updateCategory = (idx: number, field: string, value: any) => {
    const updated = [...categories];
    updated[idx] = { ...updated[idx], [field]: value };
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label className="text-foreground text-sm font-bold">Categories</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addCategory}
          className="border-border text-foreground hover:bg-muted font-bold shadow-sm transition-all"
        >
          <Plus className="h-3 w-3 mr-1" /> Add Category
        </Button>
      </div>
      {categories.map((cat, idx) => (
        <div
          key={idx}
          className="border border-border rounded-xl p-3 bg-muted/30 shadow-sm"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">
              Category {idx + 1}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => removeCategory(idx)}
              className="text-red-400 hover:text-red-300 h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Input
              value={cat.name || ""}
              onChange={(e) => updateCategory(idx, "name", e.target.value)}
              placeholder="Category name"
              className="bg-slate-900 border-slate-700 text-white h-8 text-sm"
            />
            <Input
              value={cat.slug || ""}
              onChange={(e) => updateCategory(idx, "slug", e.target.value)}
              placeholder="slug"
              className="bg-slate-900 border-slate-700 text-white h-8 text-sm"
            />
            <Input
              value={cat.icon || ""}
              onChange={(e) => updateCategory(idx, "icon", e.target.value)}
              placeholder="Icon (emoji)"
              className="bg-slate-900 border-slate-700 text-white h-8 text-sm"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ============================================================================
// BlockForm
// ============================================================================

function BlockForm({
  block,
  onSave,
  onClose,
}: {
  block: ContentBlock | null;
  onSave: () => void;
  onClose: () => void;
}) {
  const isEditing = !!block;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({
    identifier: block?.identifier || "",
    type: block?.type || "HERO_CAROUSEL",
    page: block?.page || "homepage",
    title: block?.title || "",
    subtitle: block?.subtitle || "",
    isActive: block?.isActive ?? true,
    config: block?.config || {},
    startDate: block?.startDate
      ? new Date(block.startDate).toISOString().slice(0, 16)
      : "",
    endDate: block?.endDate
      ? new Date(block.endDate).toISOString().slice(0, 16)
      : "",
  });

  const updateForm = (field: string, value: any) => {
    setForm((prev: any) => ({ ...prev, [field]: value }));
  };

  const updateConfig = (field: string, value: any) => {
    setForm((prev: any) => ({
      ...prev,
      config: { ...prev.config, [field]: value },
    }));
  };

  const handleSave = async () => {
    if (!form.identifier || !form.title) {
      toast.error("Identifier and Title are required");
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.startDate)
        payload.startDate = new Date(payload.startDate).toISOString();
      else delete payload.startDate;
      if (payload.endDate)
        payload.endDate = new Date(payload.endDate).toISOString();
      else delete payload.endDate;

      const url = isEditing
        ? `/api/admin/content-blocks/${block._id}`
        : "/api/admin/content-blocks";

      const res = await fetch(url, {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (data.success) {
        toast.success(isEditing ? "Block updated" : "Block created");
        onSave();
      } else {
        toast.error(data.error || "Failed to save");
      }
    } catch {
      toast.error("Failed to save content block");
    } finally {
      setSaving(false);
    }
  };

  // Auto-generate identifier from title when creating
  useEffect(() => {
    if (!isEditing && form.title && !form.identifier) {
      updateForm(
        "identifier",
        form.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/-+$/, ""),
      );
    }
  }, [form.title, isEditing]);

  return (
    <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
      {/* Basic Info */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Identifier *</Label>
          <Input
            value={form.identifier}
            onChange={(e) => updateForm("identifier", e.target.value)}
            placeholder="e.g. homepage-hero"
            className="bg-background border-border text-foreground mt-1 font-mono text-sm focus:ring-primary shadow-inner"
            disabled={isEditing}
          />
        </div>
        <div>
          <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Block Type *</Label>
          <Select
            value={form.type}
            onValueChange={(val) => updateForm("type", val)}
            disabled={isEditing}
          >
            <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold focus:ring-primary shadow-inner">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-foreground font-medium">
              {BLOCK_TYPES.map((t) => (
                <SelectItem key={t.value} value={t.value}>
                  {t.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-slate-300">Title *</Label>
          <Input
            value={form.title}
            onChange={(e) => updateForm("title", e.target.value)}
            placeholder="Block title"
            className="bg-slate-800 border-slate-700 text-white mt-1"
          />
        </div>
        <div>
          <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Target Page *</Label>
          <Select
            value={form.page}
            onValueChange={(val) => updateForm("page", val)}
          >
            <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold focus:ring-primary shadow-inner">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-foreground font-medium">
              {PAGES.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-2">
          <Label className="text-slate-300">Subtitle</Label>
          <Input
            value={form.subtitle || ""}
            onChange={(e) => updateForm("subtitle", e.target.value)}
            placeholder="Optional subtitle"
            className="bg-slate-800 border-slate-700 text-white mt-1"
          />
        </div>
      </div>

      {/* Scheduling */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Start Date (optional)</Label>
          <Input
            type="datetime-local"
            value={form.startDate || ""}
            onChange={(e) => updateForm("startDate", e.target.value)}
            className="bg-background border-border text-foreground mt-1 font-medium focus:ring-primary shadow-inner scheme-light dark:scheme-dark"
          />
        </div>
        <div>
          <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">End Date (optional)</Label>
          <Input
            type="datetime-local"
            value={form.endDate || ""}
            onChange={(e) => updateForm("endDate", e.target.value)}
            className="bg-background border-border text-foreground mt-1 font-medium focus:ring-primary shadow-inner scheme-light dark:scheme-dark"
          />
        </div>
      </div>

      {/* Type-Specific Config */}
      <div className="border-t border-border pt-4">
        <h3 className="text-foreground font-black text-sm uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
          <Code className="h-4 w-4 text-primary" />
          Configuration
        </h3>

        {/* HERO_CAROUSEL / BANNER / POPUP - Slides */}
        {["HERO_CAROUSEL", "BANNER", "POPUP"].includes(form.type) && (
          <SlideEditor
            slides={form.config?.slides || []}
            onChange={(slides) => updateConfig("slides", slides)}
          />
        )}

        {/* POPUP frequency */}
        {form.type === "POPUP" && (
          <div className="mt-4">
            <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Popup Frequency</Label>
            <Select
              value={form.config?.frequency || "ONCE_PER_SESSION"}
              onValueChange={(val) => updateConfig("frequency", val)}
            >
              <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold focus:ring-primary shadow-inner">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border text-foreground font-medium">
                <SelectItem value="ALWAYS">Every page load</SelectItem>
                <SelectItem value="ONCE_PER_SESSION">
                  Once per session
                </SelectItem>
                <SelectItem value="ONCE_EVER">Once ever</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        {/* SECTION_PRODUCTS / SECTION_ARTISANS */}
        {["SECTION_PRODUCTS", "SECTION_ARTISANS"].includes(form.type) && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">View Type</Label>
                <Select
                  value={form.config?.viewType || "GRID"}
                  onValueChange={(val) => updateConfig("viewType", val)}
                >
                  <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold shadow-inner">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-border text-foreground font-medium">
                    <SelectItem value="GRID">Grid</SelectItem>
                    <SelectItem value="CAROUSEL">Carousel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-slate-300">Limit</Label>
                <Input
                  type="number"
                  value={form.config?.limit || 8}
                  onChange={(e) =>
                    updateConfig("limit", parseInt(e.target.value) || 8)
                  }
                  className="bg-slate-800 border-slate-700 text-white mt-1"
                  min={1}
                  max={24}
                />
              </div>
            </div>
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Query Filter</Label>
              <Select
                value={form.config?.queryFilter || "newest"}
                onValueChange={(val) => updateConfig("queryFilter", val)}
              >
                <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold shadow-inner">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground font-medium">
                  <SelectItem value="newest">Newest</SelectItem>
                  <SelectItem value="top_rated">Top Rated</SelectItem>
                  <SelectItem value="best_selling">Best Selling</SelectItem>
                  <SelectItem value="featured">Featured</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* Category Filter — multi-select from existing categories */}
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-2 block">Category Filter</Label>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-widest pl-1 mb-2">Select categories to show, or leave empty for all.</p>
              <div className="max-h-48 overflow-y-auto space-y-1 border border-border rounded-xl p-3 bg-muted/20 shadow-inner">
                {CRAFT_CATEGORIES.map((cat) => {
                  const selected: string[] = form.config?.categoryFilter || [];
                  const isChecked = selected.includes(cat);
                  return (
                    <label
                      key={cat}
                      className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-background cursor-pointer transition-all border border-transparent hover:border-border group"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => {
                          const next = isChecked
                            ? selected.filter((c: string) => c !== cat)
                            : [...selected, cat];
                          updateConfig("categoryFilter", next);
                        }}
                        className="rounded border-border bg-background text-primary focus:ring-primary shadow-sm"
                      />
                      <span className="text-sm text-foreground font-medium group-hover:text-primary transition-colors">{cat}</span>
                    </label>

                  );
                })}
              </div>
              {(form.config?.categoryFilter?.length > 0) && (
                <button
                  type="button"
                  onClick={() => updateConfig("categoryFilter", [])}
                  className="text-[10px] text-primary hover:text-primary/70 font-black uppercase tracking-widest mt-2 pl-1"
                >
                  Clear all categories
                </button>
              )}
            </div>
          </div>
        )}

        {/* CATEGORY_GRID */}
        {form.type === "CATEGORY_GRID" && (
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Grid Columns</Label>
              <Input
                type="number"
                value={form.config?.columns || 4}
                onChange={(e) =>
                  updateConfig("columns", parseInt(e.target.value) || 4)
                }
                className="bg-background border-border text-foreground mt-1 font-bold shadow-inner"
                min={2}
                max={6}
              />
            </div>
            <CategoryEditor
              categories={form.config?.categories || []}
              onChange={(cats) => updateConfig("categories", cats)}
            />
          </div>
        )}

        {/* ARTISAN_STORY */}
        {form.type === "ARTISAN_STORY" && (
          <div className="space-y-4">
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Artisan ID</Label>
              <Input
                value={form.config?.artisanId || ""}
                onChange={(e) => updateConfig("artisanId", e.target.value)}
                placeholder="MongoDB ObjectId of the artisan"
                className="bg-background border-border text-foreground mt-1 font-mono text-xs shadow-inner"
              />
            </div>
            <div>
              <Label className="text-slate-300">Quote</Label>
              <Textarea
                value={form.config?.quote || ""}
                onChange={(e) => updateConfig("quote", e.target.value)}
                placeholder='Artisan quote, e.g. "I learned this craft from my grandmother..."'
                className="bg-slate-800 border-slate-700 text-white mt-1"
                rows={3}
              />
            </div>
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Story Text</Label>
              <Textarea
                value={form.config?.storyText || ""}
                onChange={(e) => updateConfig("storyText", e.target.value)}
                placeholder="Tell the artisan's story..."
                className="bg-background border-border text-foreground mt-1 font-medium shadow-inner leading-relaxed"
                rows={4}
              />
            </div>
          </div>
        )}

        {/* HTML_BLOCK */}
        {form.type === "HTML_BLOCK" && (
          <div>
            <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">HTML Content</Label>
            <Textarea
              value={form.config?.htmlContent || ""}
              onChange={(e) => updateConfig("htmlContent", e.target.value)}
              placeholder="<div>Your custom HTML content here...</div>"
              className="bg-background border-border text-foreground font-mono text-xs mt-1 shadow-inner"
              rows={8}
            />
          </div>
        )}

        {/* BANNER layout */}
        {form.type === "BANNER" && (
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Background Color</Label>
              <Input
                value={form.config?.backgroundColor || ""}
                onChange={(e) =>
                  updateConfig("backgroundColor", e.target.value)
                }
                placeholder="#10b981"
                className="bg-background border-border text-foreground mt-1 font-mono text-xs shadow-inner"
              />
            </div>
            <div>
              <Label className="text-slate-300">Text Color</Label>
              <Input
                value={form.config?.textColor || ""}
                onChange={(e) => updateConfig("textColor", e.target.value)}
                placeholder="#ffffff"
                className="bg-slate-800 border-slate-700 text-white mt-1"
              />
            </div>            <div>
              <Label className="text-muted-foreground font-bold text-xs uppercase tracking-wider pl-1 mb-1 block">Layout</Label>
              <Select
                value={form.config?.layoutVariant || "contained"}
                onValueChange={(val) => updateConfig("layoutVariant", val)}
              >
                <SelectTrigger className="bg-background border-border text-foreground mt-1 font-bold shadow-inner">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border-border text-foreground font-medium">
                  <SelectItem value="full-width">Full Width</SelectItem>
                  <SelectItem value="contained">Contained</SelectItem>
                  <SelectItem value="split">Split</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>
        )}
      </div>
      {/* Actions */}
      <div className="flex justify-end gap-3 border-t border-border pt-6 mt-4">
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          className="text-muted-foreground hover:text-foreground hover:bg-muted font-bold"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-black uppercase tracking-widest px-8 shadow-lg shadow-primary/20 transition-all active:scale-95"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {saving ? "Saving..." : isEditing ? "Update Block" : "Create Block"}
        </Button>
      </div>

    </div>
  );
}

// ============================================================================
// Main Page
// ============================================================================

export default function ContentManagementPage() {
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("homepage");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ContentBlock | null>(null);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

  const fetchBlocks = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/content-blocks?limit=100");
      const data = await res.json();
      if (data.success) {
        setBlocks(data.data.blocks);
      }
    } catch {
      toast.error("Failed to load content blocks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlocks();
  }, [fetchBlocks]);

  const filteredBlocks = blocks
    .filter((b) => b.page === activeTab)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const handleToggleActive = async (block: ContentBlock) => {
    try {
      const res = await fetch(`/api/admin/content-blocks/${block._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !block.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        setBlocks((prev) =>
          prev.map((b) =>
            b._id === block._id ? { ...b, isActive: !b.isActive } : b,
          ),
        );
        toast.success(
          `Block ${!block.isActive ? "activated" : "deactivated"}`,
        );
      }
    } catch {
      toast.error("Failed to update block");
    }
  };

  const handleDelete = async (block: ContentBlock) => {
    if (!confirm(`Delete "${block.title}"? This action cannot be undone.`))
      return;

    try {
      const res = await fetch(`/api/admin/content-blocks/${block._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        setBlocks((prev) => prev.filter((b) => b._id !== block._id));
        toast.success("Block deleted");
      }
    } catch {
      toast.error("Failed to delete block");
    }
  };

  const handleDragStart = (idx: number) => setDraggedIdx(idx);
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  const handleDrop = async (targetIdx: number) => {
    if (draggedIdx === null || draggedIdx === targetIdx) return;

    const updated = [...filteredBlocks];
    const [moved] = updated.splice(draggedIdx, 1);
    updated.splice(targetIdx, 0, moved);

    // Update sortOrders
    const items = updated.map((b, i) => ({ id: b._id, sortOrder: i }));

    // Optimistic update
    setBlocks((prev) => {
      const newBlocks = [...prev];
      items.forEach(({ id, sortOrder }) => {
        const idx = newBlocks.findIndex((b) => b._id === id);
        if (idx >= 0) newBlocks[idx] = { ...newBlocks[idx], sortOrder };
      });
      return newBlocks;
    });

    setDraggedIdx(null);

    try {
      await fetch("/api/admin/content-blocks/reorder", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
    } catch {
      toast.error("Failed to save order");
      fetchBlocks();
    }
  };

  const openCreate = () => {
    setEditingBlock(null);
    setDialogOpen(true);
  };

  const openEdit = (block: ContentBlock) => {
    setEditingBlock(block);
    setDialogOpen(true);
  };

  const getTypeInfo = (type: string) =>
    BLOCK_TYPES.find((t) => t.value === type);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Content Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage dynamic content blocks across your marketplace pages
          </p>
        </div>
        <Button
          onClick={openCreate}
          className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold shadow-lg shadow-primary/20"
        >
          <Plus className="h-4 w-4 mr-2" /> New Block
        </Button>
      </div>

      {/* Page Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="bg-muted/50 border border-border p-1 h-12 rounded-xl">
          {PAGES.map((p) => (
            <TabsTrigger
              key={p.value}
              value={p.value}
              className="data-[state=active]:bg-background data-[state=active]:text-primary data-[state=active]:shadow-sm text-muted-foreground font-bold rounded-lg px-6 transition-all"
            >
              {p.label}
              <Badge
                variant="secondary"
                className="ml-2 bg-muted text-muted-foreground text-[10px] font-black"
              >
                {blocks.filter((b) => b.page === p.value).length}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>

        {PAGES.map((p) => (
          <TabsContent key={p.value} value={p.value} className="mt-4">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-20 bg-muted/50 rounded-xl animate-pulse border border-border"
                  />
                ))}
              </div>
            ) : filteredBlocks.length === 0 ? (
              <div className="text-center py-16 bg-slate-800/30 rounded-xl border border-slate-700">
                <Layers className="h-12 w-12 text-slate-500 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-white mb-1">
                  No content blocks
                </h3>
                <p className="text-slate-400 text-sm mb-4">
                  Create your first content block for {p.label}
                </p>
                <Button
                  onClick={openCreate}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Plus className="h-4 w-4 mr-2" /> Create Block
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredBlocks.map((block, idx) => {
                  const typeInfo = getTypeInfo(block.type);
                  const TypeIcon = typeInfo?.icon || FileText;
                  return (
                    <div
                      key={block._id}
                      draggable
                      onDragStart={() => handleDragStart(idx)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(idx)}
                      className={`flex items-center gap-4 p-4 rounded-xl border transition-all cursor-move group ${
                        block.isActive
                          ? "bg-card border-border hover:border-primary shadow-sm hover:shadow-md"
                          : "bg-muted/30 border-dashed border-border opacity-60"
                      } ${draggedIdx === idx ? "ring-2 ring-primary scale-[1.02] shadow-2xl z-10" : ""}`}
                    >
                      {/* Drag Handle */}
                      <GripVertical className="h-5 w-5 text-muted-foreground/30 group-hover:text-primary transition-colors flex-shrink-0" />

                      {/* Icon */}
                      <div
                        className={`h-12 w-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors shadow-inner ${
                          block.isActive
                            ? "bg-primary/10"
                            : "bg-muted"
                        }`}
                      >
                        <TypeIcon
                          className={`h-6 w-6 ${block.isActive ? "text-primary" : "text-muted-foreground/30"}`}
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">
                            {block.title}
                          </h3>
                          <Badge
                            variant="secondary"
                            className="text-[10px] font-bold bg-muted text-muted-foreground border-none"
                          >
                            {typeInfo?.label}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground font-medium truncate">
                          <span className="font-mono bg-muted/50 px-1 rounded border border-border/50 text-[10px] mr-2">{block.identifier}</span>
                          {block.subtitle && ` · ${block.subtitle}`}
                        </p>
                      </div>

                      <div className="flex items-center gap-4 flex-shrink-0 border-l border-border pl-4">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Active</span>
                          <Switch
                            checked={block.isActive}
                            onCheckedChange={() => handleToggleActive(block)}
                            className="data-[state=checked]:bg-emerald-500"
                          />
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(block)}
                          className="h-8 w-8 p-0 text-slate-400 hover:text-white hover:bg-slate-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(block)}
                          className="h-8 w-8 p-0 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      {/* Create / Edit Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDialogOpen(false);
            setEditingBlock(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-2xl bg-card border-border text-foreground max-h-[90vh] shadow-2xl overflow-hidden p-0 gap-0">
          <DialogHeader className="p-6 border-b border-border bg-muted/30">
            <DialogTitle className="text-foreground font-black text-xl flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
                 {editingBlock ? <Pencil className="h-5 w-5 text-primary" /> : <Plus className="h-5 w-5 text-primary" />}
              </div>
              {editingBlock ? "Edit Content Block" : "Create Content Block"}
            </DialogTitle>
          </DialogHeader>
          <div className="p-6">
            <BlockForm
              block={editingBlock}
              onSave={() => {
                setDialogOpen(false);
                setEditingBlock(null);
                fetchBlocks();
              }}
              onClose={() => {
                setDialogOpen(false);
                setEditingBlock(null);
              }}
            />
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
