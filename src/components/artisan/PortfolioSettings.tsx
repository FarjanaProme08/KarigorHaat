// components/artisan/PortfolioSettings.tsx
"use client";

import { useState, useEffect } from "react";
import { Loader2, Save, ExternalLink, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

interface DbCategory {
    _id: string;
    name: string;
    slug: string;
}

interface PortfolioSettingsProps {
  portfolio: any;
  onUpdate: () => void;
}

export default function PortfolioSettings({
  portfolio,
  onUpdate,
}: PortfolioSettingsProps) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Form state
  const [slug, setSlug] = useState(portfolio.slug);
  const [bioEn, setBioEn] = useState(portfolio.bio?.en || "");

  const [isPublic, setIsPublic] = useState(portfolio.isPublic);
  const [metaTitle, setMetaTitle] = useState(portfolio.metaTitle || "");
  const [metaDescription, setMetaDescription] = useState(
    portfolio.metaDescription || "",
  );

  // Artisan Metadata
  const [headline, setHeadline] = useState(
    portfolio.artisan?.artisanMetadata?.headline || "",
  );
  const [categories, setCategories] = useState<string[]>(
    portfolio.artisan?.artisanMetadata?.craftsmanshipCategories || [],
  );

  // DB categories
  const [dbCategories, setDbCategories] = useState<DbCategory[]>([]);
  const [dbSubCategories, setDbSubCategories] = useState<DbCategory[]>([]);
  const [selectedParentCat, setSelectedParentCat] = useState("");

  useEffect(() => {
    fetch("/api/categories?type=ARTISAN&parentId=root")
      .then(r => r.json())
      .then(d => setDbCategories(d.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedParentCat) { setDbSubCategories([]); return; }
    const parent = dbCategories.find(c => c.slug === selectedParentCat || c.name === selectedParentCat);
    if (!parent) { setDbSubCategories([]); return; }
    fetch(`/api/categories?type=ARTISAN&parentId=${parent._id}`)
      .then(r => r.json())
      .then(d => setDbSubCategories(d.categories || []))
      .catch(() => {});
  }, [selectedParentCat, dbCategories]);

  const handleAddCategoryFromDb = (catName: string) => {
    if (catName && !categories.includes(catName)) {
      setCategories([...categories, catName]);
    }
  };

  const handleRemoveCategory = (categoryToRemove: string) => {
    setCategories(categories.filter((c) => c !== categoryToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const res = await fetch("/api/portfolio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          bio: {
            en: bioEn || undefined,

          },
          isPublic,
          metaTitle: metaTitle || undefined,
          metaDescription: metaDescription || undefined,
          headline: headline || undefined,
          craftsmanshipCategories: categories,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess("Settings saved successfully!");
        onUpdate();
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || "Failed to save settings");
      }
    } catch (err) {
      setError("An error occurred. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg shadow-xs">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-4 py-3 rounded-lg shadow-xs">
          {success}
        </div>
      )}

      {/* Visibility */}
      <Card>
        <CardHeader>
          <CardTitle>Portfolio Visibility</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="public" className="font-semibold text-foreground">
                Public Portfolio
              </Label>
              <p className="text-sm text-muted-foreground mt-0.5">
                Make your portfolio visible to everyone
              </p>
            </div>
            <Switch
              id="public"
              checked={isPublic}
              onCheckedChange={setIsPublic}
            />
          </div>

          {isPublic && (
            <div className="mt-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg shadow-xs">
              <p className="text-sm text-blue-700 dark:text-blue-400">
                Your portfolio is public at:{" "}
                <a
                  href={`/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline inline-flex items-center gap-1 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                >
                  /{slug}
                  <ExternalLink className="w-3 h-3" />
                </a>
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Profile Info */}
      <Card>
        <CardHeader>
          <CardTitle>Profile Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="headline" className="text-foreground">Professional Headline</Label>
            <Input
              id="headline"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. Master Weaver & Textile Artist"
              maxLength={100}
              className="bg-background border-border mt-1.5"
            />
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
              A short title that appears under your name
            </p>
          </div>

          <div>
            <Label className="text-foreground">Craftsmanship Categories</Label>

            {/* DB-driven category selection */}
            {dbCategories.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2 mb-3">
                <div>
                  <Select
                    value={selectedParentCat}
                    onValueChange={(val) => {
                      setSelectedParentCat(val);
                      handleAddCategoryFromDb(val);
                    }}
                  >
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {dbCategories.map((cat) => (
                        <SelectItem key={cat._id} value={cat.name}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {dbSubCategories.length > 0 && (
                  <div>
                    <Select
                      onValueChange={(val) => handleAddCategoryFromDb(val)}
                    >
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Select subcategory" />
                      </SelectTrigger>
                      <SelectContent>
                        {dbSubCategories.map((sub) => (
                          <SelectItem key={sub._id} value={sub.name}>
                            {sub.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            )}


            <div className="flex flex-wrap gap-2 mt-3">
              {categories.map((category, index) => (
                  <Badge
                    key={index}
                    variant="secondary"
                    className="pl-3 pr-2 py-1.5 bg-muted text-foreground border border-border"
                  >
                    {category}
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(category)}
                      className="ml-2 hover:text-red-600 dark:hover:text-red-400 focus:outline-none transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </Badge>
                ))}
                {categories.length === 0 && (
                  <span className="text-sm text-muted-foreground italic">
                    No categories added yet
                  </span>
                )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Slug */}
      <Card>
        <CardHeader>
          <CardTitle>Portfolio URL</CardTitle>
        </CardHeader>
        <CardContent>
          <div>
            <Label htmlFor="slug" className="text-foreground font-medium">Portfolio URL Slug</Label>
            <div className="flex items-center gap-2 mt-2">
              <span className="text-sm text-muted-foreground font-mono">/</span>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase())}
                pattern="[a-z0-9-]+"
                placeholder="your-name"
                className="grow bg-background border-border font-mono text-amber-600 dark:text-amber-400"
              />
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Only lowercase letters, numbers, and hyphens allowed
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Bio */}
      <Card>
        <CardHeader>
          <CardTitle>Bio</CardTitle>
        </CardHeader>
        <CardContent>
            <Textarea
              placeholder="Tell visitors about yourself, your experience, and your craft..."
              value={bioEn}
              onChange={(e) => setBioEn(e.target.value)}
              rows={6}
              className="bg-background border-border resize-none mt-4"
            />
        </CardContent>
      </Card>

      {/* SEO Settings */}
      <Card>
        <CardHeader>
          <CardTitle>SEO Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="metaTitle" className="text-foreground">Meta Title</Label>
            <Input
              id="metaTitle"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              placeholder="Your Name - Artisan Portfolio"
              maxLength={60}
              className="bg-background border-border mt-1.5"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              {metaTitle.length}/60 characters
            </p>
          </div>

          <div>
            <Label htmlFor="metaDescription" className="text-foreground">Meta Description</Label>
            <Textarea
              id="metaDescription"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              placeholder="A brief description of your work and expertise..."
              rows={3}
              maxLength={160}
              className="bg-background border-border mt-1.5 resize-none"
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              {metaDescription.length}/160 characters
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <div className="flex justify-end pt-4">
        <Button type="submit" disabled={saving} size="lg" className="bg-amber-600 hover:bg-amber-700 text-white px-8 shadow-md">
          {saving ? (
            <>
              <Loader2 className="w-5 h-5 mr-3 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5 mr-3" />
              Save Settings
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
