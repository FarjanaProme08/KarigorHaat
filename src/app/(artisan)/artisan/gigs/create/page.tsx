"use client";

import { useState, useEffect, lazy, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowLeft,
  ArrowRight,
  Plus,
  Trash2,
  Check,
  Upload,
  X,
  ChartArea,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

const RichTextEditor = lazy(
  () => import("@/components/ui/RichTextEditor"),
);

const STEPS = [
  { id: 1, label: "Overview" },
  { id: 2, label: "Pricing & Delivery" },
  { id: 3, label: "Description & FAQ" },
  { id: 4, label: "Requirements" },
  { id: 5, label: "Gallery" },
];

interface GigFAQForm {
  question: string;
  answer: string;
}

interface GigRequirementForm {
  question: string;
  type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
  required: boolean;
  options: string[];
}

// Auto-generate SEO from title, tags, and description
function autoSeo(title: string, description: string, tags: string[]) {
  // Strip HTML tags for plain text
  const plainDesc = description.replace(/<[^>]+>/g, "").trim();

  const seoTitle = title.length > 70 ? title.substring(0, 67) + "..." : title;
  const seoDescription =
    plainDesc.length > 160 ? plainDesc.substring(0, 157) + "..." : plainDesc;
  const seoKeywords = [...tags];
  // Extract important words from title not already in tags
  const titleWords = title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3 && !tags.map((t) => t.toLowerCase()).includes(w));
  seoKeywords.push(...titleWords.slice(0, 5));

  return {
    seoTitle: seoTitle || undefined,
    seoDescription: seoDescription || undefined,
    seoKeywords: [...new Set(seoKeywords)],
  };
}

function CreateGigForm() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [currentStep, setCurrentStep] = useState(1);
  const [saving, setSaving] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [allCategories, setAllCategories] = useState<any[]>([]);

  // Form State — Overview
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>(
    [],
  );
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  // Pricing
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [deliveryDays, setDeliveryDays] = useState<number>(7);

  // Description & FAQ
  const [description, setDescription] = useState("");
  const [faqs, setFaqs] = useState<GigFAQForm[]>([]);

  // Requirements
  const [requirements, setRequirements] = useState<GigRequirementForm[]>([]);

  // Gallery
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [images, setImages] = useState<any[]>([]);
  const [videoUrl, setVideoUrl] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    else if (status === "authenticated") {
      fetchCategories();
      if (editId) fetchGigForEdit(editId);
    }
  }, [status]);

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories?type=GIG");
      const data = await res.json();
      if (data.categories) setAllCategories(data.categories);
    } catch (e) {
      console.error("Failed to fetch categories:", e);
    }
  };

  const parentCategories = allCategories.filter((c) => !c.parent);
  const subcategories = category
    ? allCategories.filter(
        (c) => c.parent === category || c.parent?._id === category,
      )
    : [];

  const fetchGigForEdit = async (id: string) => {
    try {
      const res = await fetch(`/api/gigs/${id}`);
      const data = await res.json();
      if (data.gig) {
        const g = data.gig;
        setTitle(g.title || "");
        setDescription(g.description || "");
        setCategory(g.category?._id || g.category || "");
        setSelectedSubcategories(
          (g.subcategories || []).map((s: any) => s._id || s),
        );
        setTags(g.tags || []);
        setMinPrice(g.priceRange?.min?.amount || 0);
        setMaxPrice(g.priceRange?.max?.amount || 0);
        setDeliveryDays(g.deliveryDays || 7);
        setFaqs(g.faqs || []);
        setRequirements(g.requirements || []);
        setImages(g.images || []);
        setVideoUrl(g.videoUrl || "");
      }
    } catch (e) {
      console.error("Failed to fetch gig:", e);
    }
  };

  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]);
      setTagInput("");
    }
  };

  const toggleSubcategory = (id: string) => {
    setSelectedSubcategories((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  const addFaq = () => setFaqs([...faqs, { question: "", answer: "" }]);
  const removeFaq = (i: number) => setFaqs(faqs.filter((_, idx) => idx !== i));

  const addRequirement = () =>
    setRequirements([
      ...requirements,
      { question: "", type: "TEXT", required: true, options: [] },
    ]);
  const removeRequirement = (i: number) =>
    setRequirements(requirements.filter((_, idx) => idx !== i));

  const handleImageUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("folder", "gigs");
      for (let i = 0; i < files.length; i++) {
        formData.append(`file${i}`, files[i]);
      }
      
      const res = await fetch("/api/upload/images", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      
      if (res.ok && data.success) {
        const uploadedImages = data.data.map((img: any) => ({
          url: img.url,
          publicId: img.publicId,
        }));
        setImages((prev) => [...prev, ...uploadedImages]);
      } else {
        alert(data.message || "Failed to upload images");
      }
    } catch (err) {
      console.error("Upload failed:", err);
      alert("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleImageDelete = async (index: number) => {
    const image = images[index];
    if (image.publicId) {
      try {
        await fetch("/api/upload/delete", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicId: image.publicId }),
        });
      } catch (err) {
        console.error("Failed to delete from Cloudinary:", err);
      }
    }
    setImages(images.filter((_, i) => i !== index));
  };

  const handleSave = async (publishStatus: "DRAFT" | "PENDING_REVIEW") => {
    setSaving(true);
    try {
      // Auto-compute SEO from title + tags + description
      const seo = autoSeo(title, description, tags);

      const payload = {
        title,
        description,
        category,
        subcategories: selectedSubcategories,
        tags,
        priceRange: {
          min: { amount: minPrice, currency: "BDT" },
          max: { amount: maxPrice || minPrice, currency: "BDT" },
        },
        deliveryDays,
        faqs: faqs.filter((f) => f.question && f.answer),
        requirements: requirements.filter((r) => r.question),
        images,
        videoUrl: videoUrl || undefined,
        seoTitle: seo.seoTitle,
        seoDescription: seo.seoDescription,
        seoKeywords: seo.seoKeywords,
        status: publishStatus,
      };

      const url = editId ? `/api/gigs/${editId}` : "/api/gigs";
      const method = editId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        router.push("/artisan/gigs");
      } else {
        const err = await res.json();
        alert(err.message || "Failed to save gig");
      }
    } catch (error) {
      console.error("Failed to save gig:", error);
    } finally {
      setSaving(false);
    }
  };

  // Compute quality score preview
  const plainDesc = description.replace(/<[^>]+>/g, "").trim();
  const qualityChecks = [
    { label: "Title 40+ characters", pass: title.length >= 40, value: title.length },
    { label: "Description 500+ characters", pass: plainDesc.length >= 500, value: plainDesc.length },
    { label: "3+ images", pass: images.length >= 3, value: images.length },
    { label: "2+ FAQs", pass: faqs.filter((f) => f.question && f.answer).length >= 2, value: faqs.filter((f) => f.question).length },
    { label: "3+ tags", pass: tags.length >= 3, value: tags.length },
  ];

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background p-8">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/artisan/gigs")}
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Back
          </Button>
          <h1 className="text-2xl font-bold">
            {editId ? "Edit Gig" : "Create New Gig"}
          </h1>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between">
          {STEPS.map((step, idx) => (
            <div key={step.id} className="flex items-center flex-1">
              <button
                onClick={() => setCurrentStep(step.id)}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium transition-colors ${
                  currentStep === step.id
                    ? "bg-emerald-600 text-white"
                    : currentStep > step.id
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                }`}
              >
                {currentStep > step.id ? (
                  <Check className="w-4 h-4" />
                ) : (
                  step.id
                )}
              </button>
              {idx < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-0.5 mx-2 ${
                    currentStep > step.id ? "bg-emerald-400" : "bg-muted"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        <p className="text-center text-sm font-medium text-muted-foreground">
          {STEPS[currentStep - 1].label}
        </p>

        {/* Step 1: Overview */}
        {currentStep === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Gig Overview</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>Title *</Label>
                <Input
                  placeholder="I will create a beautiful handcrafted Nakshi Kantha"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Start with &quot;I will&quot; for best results. Longer,
                  descriptive titles rank higher.
                </p>
              </div>
              <div>
                <Label>Category *</Label>
                <Select
                  value={category}
                  onValueChange={(v) => {
                    setCategory(v);
                    setSelectedSubcategories([]);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {parentCategories.map((c) => (
                      <SelectItem key={c._id} value={c._id}>
                        {c.icon} {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {subcategories.length > 0 && (
                <div>
                  <Label>Subcategories (select multiple)</Label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {subcategories.map((sub) => (
                      <Badge
                        key={sub._id}
                        variant={
                          selectedSubcategories.includes(sub._id)
                            ? "default"
                            : "outline"
                        }
                        className={`cursor-pointer transition-colors ${
                          selectedSubcategories.includes(sub._id)
                            ? "bg-emerald-600 text-white hover:bg-emerald-700"
                            : "hover:bg-muted"
                        }`}
                        onClick={() => toggleSubcategory(sub._id)}
                      >
                        {sub.name}
                        {selectedSubcategories.includes(sub._id) && (
                          <X className="w-3 h-3 ml-1" />
                        )}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <Label>Tags</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add tag and press Enter"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addTag();
                      }
                    }}
                  />
                  <Button variant="outline" onClick={addTag} type="button">
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  {tags.map((tag) => (
                    <Badge
                      key={tag}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => setTags(tags.filter((t) => t !== tag))}
                    >
                      {tag} ×
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Tags help buyers find your gig and automatically improve search optimization.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 2: Pricing & Delivery */}
        {currentStep === 2 && (
          <Card>
            <CardHeader>
              <CardTitle>Pricing & Delivery</CardTitle>
              <p className="text-sm text-muted-foreground">
                Set your price range and estimated delivery time
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>Minimum Price (BDT) *</Label>
                  <Input
                    type="number"
                    value={minPrice || ""}
                    onChange={(e) =>
                      setMinPrice(parseInt(e.target.value) || 0)
                    }
                    placeholder="e.g. 500"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Starting price for your service
                  </p>
                </div>
                <div>
                  <Label>Maximum Price (BDT) *</Label>
                  <Input
                    type="number"
                    value={maxPrice || ""}
                    onChange={(e) =>
                      setMaxPrice(parseInt(e.target.value) || 0)
                    }
                    placeholder="e.g. 5000"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Upper limit depending on complexity
                  </p>
                </div>
              </div>
              <div className="max-w-xs">
                <Label>Estimated Delivery (days) *</Label>
                <Input
                  type="number"
                  value={deliveryDays}
                  onChange={(e) =>
                    setDeliveryDays(parseInt(e.target.value) || 1)
                  }
                  min={1}
                />
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 3: Description & FAQ — uses RichTextEditor */}
        {currentStep === 3 && (
          <Card>
            <CardHeader>
              <CardTitle>Description & FAQ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label>Detailed Description *</Label>
                <div className="mt-2">
                  <Suspense
                    fallback={
                      <div className="h-[200px] bg-muted rounded-lg animate-pulse" />
                    }
                  >
                    <RichTextEditor
                      content={description}
                      onChange={setDescription}
                      placeholder="Describe your service in detail. What will the buyer get? What makes your craft unique? Use headings, lists, and formatting to make it attractive."
                    />
                  </Suspense>
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  {plainDesc.length}/500+ characters recommended for better
                  ranking. Use headings, bold text, and lists to make your
                  description stand out.
                </p>
              </div>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label>Frequently Asked Questions</Label>
                  <Button variant="outline" size="sm" onClick={addFaq}>
                    <Plus className="w-4 h-4 mr-1" /> Add FAQ
                  </Button>
                </div>
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="border rounded-lg p-4 mb-3 space-y-2"
                  >
                    <div className="flex justify-between">
                      <Label>Question</Label>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFaq(index)}
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                    <Input
                      value={faq.question}
                      onChange={(e) => {
                        const u = [...faqs];
                        u[index].question = e.target.value;
                        setFaqs(u);
                      }}
                    />
                    <Label>Answer</Label>
                    <Textarea
                      value={faq.answer}
                      onChange={(e) => {
                        const u = [...faqs];
                        u[index].answer = e.target.value;
                        setFaqs(u);
                      }}
                      rows={2}
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 4: Requirements */}
        {currentStep === 4 && (
          <Card>
            <CardHeader>
              <CardTitle>Buyer Requirements</CardTitle>
              <p className="text-sm text-muted-foreground">
                What information do you need from the buyer?
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {requirements.map((req, index) => (
                <div key={index} className="border rounded-lg p-4 space-y-3">
                  <div className="flex justify-between">
                    <Label>Question</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeRequirement(index)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                  <Input
                    value={req.question}
                    onChange={(e) => {
                      const u = [...requirements];
                      u[index].question = e.target.value;
                      setRequirements(u);
                    }}
                    placeholder="e.g. What size do you need?"
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Answer Type</Label>
                      <Select
                        value={req.type}
                        onValueChange={(val) => {
                          const u = [...requirements];
                          u[index].type = val as any;
                          setRequirements(u);
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="TEXT">Text</SelectItem>
                          <SelectItem value="FILE">File Upload</SelectItem>
                          <SelectItem value="MULTIPLE_CHOICE">
                            Multiple Choice
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2 pt-6">
                      <input
                        type="checkbox"
                        checked={req.required}
                        onChange={(e) => {
                          const u = [...requirements];
                          u[index].required = e.target.checked;
                          setRequirements(u);
                        }}
                      />
                      <Label>Required</Label>
                    </div>
                  </div>
                  {req.type === "MULTIPLE_CHOICE" && (
                    <div className="mt-4 space-y-2">
                       <Label>Options</Label>
                       {req.options?.map((opt, optIdx) => (
                         <div key={optIdx} className="flex gap-2">
                           <Input 
                             value={opt} 
                             onChange={(e) => {
                               const u = [...requirements];
                               if (!u[index].options) u[index].options = [];
                               u[index].options[optIdx] = e.target.value;
                               setRequirements(u);
                             }}
                             placeholder={`Option ${optIdx + 1}`}
                           />
                           <Button 
                             variant="ghost" 
                             size="sm" 
                             type="button"
                             onClick={() => {
                               const u = [...requirements];
                               u[index].options.splice(optIdx, 1);
                               setRequirements(u);
                             }}
                            >
                               <Trash2 className="w-4 h-4 text-red-500" />
                            </Button>
                         </div>
                       ))}
                       <Button 
                         variant="outline" 
                         size="sm" 
                         type="button"
                         onClick={() => {
                           const u = [...requirements];
                           if (!u[index].options) u[index].options = [];
                           u[index].options.push("");
                           setRequirements(u);
                         }}
                       >
                         <Plus className="w-4 h-4 mr-1" /> Add Option
                       </Button>
                    </div>
                  )}
                </div>
              ))}
              <Button variant="outline" onClick={addRequirement}>
                <Plus className="w-4 h-4 mr-1" /> Add Requirement
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Step 5: Gallery (multi-image) */}
        {currentStep === 5 && (
          <Card>
            <CardHeader>
              <CardTitle>Gallery</CardTitle>
              <p className="text-sm text-muted-foreground">
                Upload multiple images. First image is the gig thumbnail. More
                images = better ranking.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {images.map((img, index) => (
                  <div
                    key={index}
                    className="relative aspect-video bg-muted rounded-lg overflow-hidden group"
                  >
                    <img
                      src={img.url}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                    <button
                      className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleImageDelete(index)}
                      type="button"
                    >
                      ×
                    </button>
                    {index === 0 && (
                      <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[10px] px-2 py-0.5 rounded">
                        Thumbnail
                      </span>
                    )}
                  </div>
                ))}
                <label className="aspect-video bg-muted rounded-lg border-2 border-dashed border-border flex flex-col items-center justify-center cursor-pointer hover:bg-muted/80 transition">
                  <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                  <span className="text-sm text-muted-foreground">
                    {uploading ? "Uploading..." : "Upload Images"}
                  </span>
                  <span className="text-xs text-muted-foreground mt-1">
                    Select multiple
                  </span>
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    multiple
                    disabled={uploading}
                    onChange={(e) => handleImageUpload(e.target.files)}
                  />
                </label>
              </div>
              <div>
                <Label>Video URL (optional)</Label>
                <Input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                />
              </div>

              {/* Quality Score Preview */}
              <div className="p-4 bg-muted/50 rounded-lg border border-border">
                <div className="flex items-center gap-2 mb-2">
  <ChartArea className="w-4 h-4" />
  <p className="text-sm font-medium">
    Gig Quality Checklist
  </p>
</div>
                <ul className="space-y-1 text-sm">
                  {qualityChecks.map((check) => (
                    <li
                      key={check.label}
                      className={
                        check.pass
                          ? "text-emerald-600"
                          : "text-muted-foreground"
                      }
                    >
                      {check.pass ? "✅" : "⬜"} {check.label} ({check.value})
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-2">
                  Better gig quality = higher ranking in search and category
                  pages.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
          >
            <ArrowLeft className="w-4 h-4 mr-1" /> Previous
          </Button>
          <div className="flex gap-2">
            {currentStep === STEPS.length ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => handleSave("DRAFT")}
                  disabled={saving}
                >
                  Save as Draft
                </Button>
                <Button
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => handleSave("PENDING_REVIEW")}
                  disabled={saving}
                >
                  {saving ? "Publishing..." : "Publish Gig"}
                </Button>
              </>
            ) : (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={() =>
                  setCurrentStep(Math.min(STEPS.length, currentStep + 1))
                }
              >
                Next <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CreateGigPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background p-8">Loading...</div>}>
      <CreateGigForm />
    </Suspense>
  );
}
