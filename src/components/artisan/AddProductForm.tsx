// components/artisan/AddProductForm.tsx
"use client";

import { useState, useEffect } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import dynamic from "next/dynamic";
const RichTextEditor = dynamic(() => import("@/components/ui/RichTextEditor"), { ssr: false });
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import Image from "next/image";
import { CRAFT_CATEGORIES, BD_DISTRICTS } from "@/lib/constants";

interface DbCategory {
    _id: string;
    name: string;
    slug: string;
}

interface AddProductFormProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function AddProductForm({ onSuccess, onCancel }: AddProductFormProps) {
    const [step, setStep] = useState(1);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [draftId, setDraftId] = useState<string | null>(null);

    // DB categories
    const [dbCategories, setDbCategories] = useState<DbCategory[]>([]);
    const [dbSubCategories, setDbSubCategories] = useState<DbCategory[]>([]);

    // Form data
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [subCategory, setSubCategory] = useState("");
    const [price, setPrice] = useState("");
    const [currency, setCurrency] = useState("BDT");
    const [stockQuantity, setStockQuantity] = useState("");
    const [district, setDistrict] = useState("");
    const [city, setCity] = useState("");
    const [tags, setTags] = useState("");

    const [images, setImages] = useState<any[]>([]);
    const [status] = useState("DRAFT");
    const [isCustomOrderEnabled, setIsCustomOrderEnabled] = useState(false);

    // Fetch top-level product categories from DB
    useEffect(() => {
        fetch("/api/categories?type=PRODUCT&parentId=root")
            .then((r) => r.json())
            .then((d) => setDbCategories(d.categories || []))
            .catch(() => {});
    }, []);

    // Fetch subcategories when category changes
    useEffect(() => {
        if (!category) { setDbSubCategories([]); return; }
        const parent = dbCategories.find((c) => c.slug === category || c.name === category);
        if (!parent) { setDbSubCategories([]); return; }
        fetch(`/api/categories?type=PRODUCT&parentId=${parent._id}`)
            .then((r) => r.json())
            .then((d) => setDbSubCategories(d.categories || []))
            .catch(() => {});
        setSubCategory("");
    }, [category, dbCategories]);

    // Use DB categories if available, fall back to constants
    const categoryOptions: { value: string; label: string }[] = dbCategories.length > 0
        ? dbCategories.map((c) => ({ value: c.slug, label: c.name }))
        : CRAFT_CATEGORIES.map((c) => ({ value: c, label: c }));


    const validateStep = (currentStep: number) => {
        const newErrors: Record<string, string> = {};

        if (currentStep === 1) {
            if (images.length === 0) {
                newErrors.images = "At least one product image is required";
            }
        } else if (currentStep === 2) {
            if (!title.trim()) newErrors.title = "Product title is required";
            if (!description.trim() || description === "<p></p>") newErrors.description = "Product description is required";
            if (!category) newErrors.category = "Category is required";
            if (!price) {
                newErrors.price = "Price is required";
            } else if (parseFloat(price) <= 0) {
                newErrors.price = "Price must be greater than zero";
            }
        } else if (currentStep === 3) {
            if (!district) newErrors.district = "District is required";
        }

        setFieldErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleNext = async (nextStep: number) => {
        if (validateStep(step)) {
            // If we have a draftId, update it with current data
            if (draftId && step >= 2) {
                await saveDraft();
            }
            setStep(nextStep);
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const saveDraft = async (currentImages?: any[]) => {
        const payload = {
            title: title || "Untitled Draft",
            description: (description && description !== "<p></p>") ? description : "Draft description...",
            category: category || "Uncategorized", // Providing a default to satisfy validation
            price: {
                amount: parseFloat(price) || 1,
                currency: currency || "BDT",
            },
            stockQuantity: parseInt(stockQuantity) || 0,
            images: currentImages || images,
            location: {
                district: district || "Dhaka",
            },
            status: "DRAFT",
        };

        try {
            const url = draftId ? `/api/products/${draftId}` : "/api/products";
            const method = draftId ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (res.ok) {
                if (!draftId) {
                    setDraftId(data.data._id);
                    console.log("Draft created:", data.data._id);
                }
            }
        } catch (err) {
            console.error("Error saving draft:", err);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setUploading(true);
        setError("");

        try {
            const formData = new FormData();
            Array.from(files).forEach((file, index) => {
                formData.append(`file${index}`, file);
            });
            formData.append("folder", "products");

            const res = await fetch("/api/upload/images", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (res.ok && data.success) {
                const newImages = [...images, ...data.data];
                setImages(newImages);
                // Auto-create draft on first image upload if not already exists
                await saveDraft(newImages);
            } else {
                setError(data.error || "Failed to upload images");
            }
        } catch (err) {
            setError("An error occurred during upload");
        } finally {
            setUploading(false);
        }
    };

    const removeImage = (index: number) => {
        setImages((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        // Validation
        if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
            setError("Please fix the errors in previous steps before submitting");
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                title,
                description,
                category,
                price: {
                    amount: parseFloat(price),
                    currency,
                },
                stockQuantity: parseInt(stockQuantity) || 0,
                manageStock: true,
                images,
                location: {
                    district,
                    city: city || undefined,
                },
                tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : undefined,

                status: "ACTIVE", // Force status to ACTIVE on final submission
                isCustomOrderEnabled,
            };

            const url = draftId ? `/api/products/${draftId}` : "/api/products";
            const method = draftId ? "PATCH" : "POST";

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (res.ok) {
                onSuccess();
            } else {
                setError(data.error || "Failed to create product");
            }
        } catch (err) {
            setError("An error occurred. Please try again");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg">
                    {error}
                </div>
            )}

            {/* Step 1: Images */}
            {step === 1 && (
                <div className="space-y-4">
                    <div>
                        <Label className="text-foreground">Product Images</Label>
                        <p className="text-sm text-muted-foreground mb-3">
                            Upload high-quality images. First image will be the cover.
                        </p>

                        <label className="border-2 border-dashed border-border rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all bg-muted/20">
                            <Upload className="w-10 h-10 text-muted-foreground/40 mb-3" />
                            <p className="text-sm font-medium text-foreground">Click to upload or drag and drop</p>
                            <p className="text-xs text-muted-foreground/60 mt-1">PNG, JPG, WebP up to 10MB each</p>
                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={handleImageUpload}
                                className="hidden"
                                disabled={uploading}
                            />
                        </label>
                        {fieldErrors.images && (
                            <p className="text-sm text-red-500 mt-2">{fieldErrors.images}</p>
                        )}
                    </div>

                    {uploading && (
                        <div className="flex items-center justify-center py-4">
                            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 mr-2" />
                            <span className="text-muted-foreground">Uploading images...</span>
                        </div>
                    )}

                    {images.length > 0 && (
                        <div className="grid grid-cols-3 gap-4">
                            {images.map((image, index) => (
                                <div key={index} className="relative aspect-square rounded-lg overflow-hidden border">
                                    <Image
                                        src={image.thumbnailUrl || image.url}
                                        alt={image.alt || "Product image"}
                                        fill
                                        className="object-cover"
                                        unoptimized
                                    />
                                    <button
                                        type="button"
                                        onClick={() => removeImage(index)}
                                        className="absolute top-2 right-2 bg-background/80 backdrop-blur-sm text-red-500 p-1.5 rounded-full hover:bg-red-500 hover:text-white transition-all shadow-sm"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                    {index === 0 && (
                                        <div className="absolute bottom-2 left-2 bg-emerald-600 text-white text-xs px-2 py-1 rounded-md">
                                            Cover
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onCancel} className="rounded-lg">
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => handleNext(2)}
                            className="bg-emerald-500 hover:bg-emerald-600 rounded-lg"
                        >
                            Next: Details
                        </Button>
                    </div>
                </div>
            )}

            {/* Step 2: Basic Details */}
            {step === 2 && (
                <div className="space-y-4">
                    <div>
                        <Label htmlFor="title" className="text-foreground">
                            Product Title <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="title"
                            placeholder="e.g., Handwoven Jamdani Saree"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            className="rounded-lg bg-background border-border"
                        />
                        {fieldErrors.title && (
                            <p className="text-sm text-red-500 mt-1">{fieldErrors.title}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="description" className="text-foreground">
                            Description <span className="text-red-500">*</span>
                        </Label>
                        <div className="mt-2">
                            <RichTextEditor
                                content={description}
                                onChange={setDescription}
                                placeholder="Describe your product in detail..."
                            />
                        </div>
                        {fieldErrors.description && (
                            <p className="text-sm text-red-500 mt-1">{fieldErrors.description}</p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="category">
                                Category <span className="text-red-500">*</span>
                            </Label>
                            <Select value={category} onValueChange={setCategory}>
                                <SelectTrigger className="rounded-lg">
                                    <SelectValue placeholder="Select category" />
                                </SelectTrigger>
                                <SelectContent>
                                    {categoryOptions.map((cat) => (
                                        <SelectItem key={cat.value} value={cat.value}>
                                            {cat.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {fieldErrors.category && (
                                <p className="text-sm text-red-500 mt-1">{fieldErrors.category}</p>
                            )}
                        </div>

                        {dbSubCategories.length > 0 && (
                            <div>
                                <Label htmlFor="subCategory">
                                    Subcategory
                                </Label>
                                <Select value={subCategory} onValueChange={setSubCategory}>
                                    <SelectTrigger className="rounded-lg">
                                        <SelectValue placeholder="Select subcategory" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {dbSubCategories.map((sub) => (
                                            <SelectItem key={sub._id} value={sub.slug}>
                                                {sub.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}


                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="price" className="text-foreground">
                                Price<span className="text-red-500">*</span>
                            </Label>
                            <Input
                                id="price"
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                required
                                className="rounded-lg bg-background border-border"
                            />
                            {fieldErrors.price && (
                                <p className="text-sm text-red-500 mt-1">{fieldErrors.price}</p>
                            )}
                        </div>

                        <div>
                            <Label htmlFor="currency">Currency</Label>
                            <Select value={currency} onValueChange={setCurrency}>
                                <SelectTrigger className="rounded-lg">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="BDT">BDT (৳)</SelectItem>
                                    <SelectItem value="USD">USD ($)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={() => setStep(1)} className="rounded-lg">
                            Back
                        </Button>
                        <Button
                            type="button"
                            onClick={() => handleNext(3)}
                            className="bg-emerald-500 hover:bg-emerald-600 rounded-lg"
                        >
                            Next: Inventory
                        </Button>
                    </div>
                </div>
            )}

            {/* Step 3: Inventory & Location */}
            {step === 3 && (
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <Label htmlFor="stock" className="text-foreground">Stock Quantity</Label>
                            <Input
                                id="stock"
                                type="number"
                                placeholder="0"
                                value={stockQuantity}
                                onChange={(e) => setStockQuantity(e.target.value)}
                                className="rounded-lg bg-background border-border"
                            />
                        </div>

                        <div>
                            <Label htmlFor="district">
                                District <span className="text-red-500">*</span>
                            </Label>
                            <Select value={district} onValueChange={setDistrict}>
                                <SelectTrigger className="rounded-lg">
                                    <SelectValue placeholder="Select district" />
                                </SelectTrigger>
                                <SelectContent>
                                    {BD_DISTRICTS.map((dist) => (
                                        <SelectItem key={dist} value={dist}>
                                            {dist}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {fieldErrors.district && (
                                <p className="text-sm text-red-500 mt-1">{fieldErrors.district}</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <Label htmlFor="city" className="text-foreground">City (Optional)</Label>
                        <Input
                            id="city"
                            placeholder="e.g., Mirpur"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            className="rounded-lg bg-background border-border"
                        />
                    </div>

                    <div>
                        <Label htmlFor="tags" className="text-foreground">Tags (Optional)</Label>
                        <Input
                            id="tags"
                            placeholder="handwoven, traditional, saree"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                            className="rounded-lg bg-background border-border"
                        />
                        <p className="text-xs text-muted-foreground mt-1">Separate tags with commas</p>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={() => setStep(2)} className="rounded-lg">
                            Back
                        </Button>
                        <Button
                            type="button"
                            onClick={() => handleNext(4)}
                            className="bg-emerald-500 hover:bg-emerald-600 rounded-lg"
                        >
                            Next: Review
                        </Button>
                    </div>
                </div>
            )}

            {/* Step 4: Review & Publish */}
            {step === 4 && (
                <div className="space-y-4">
                    <div className="bg-muted/30 rounded-lg p-6 space-y-4 border border-border">
                        <h3 className="font-semibold text-foreground flex items-center gap-2">
                             <div className="w-1 h-4 bg-emerald-500 rounded-full" />
                             Product Summary
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                            <div className="flex justify-between md:justify-start md:gap-4">
                                <span className="text-muted-foreground">Title:</span> <span className="font-medium text-foreground truncate">{title}</span>
                            </div>
                            <div className="flex justify-between md:justify-start md:gap-4">
                                <span className="text-muted-foreground">Category:</span> <span className="font-medium text-foreground">{category}</span>
                            </div>
                            <div className="flex justify-between md:justify-start md:gap-4">
                                <span className="text-muted-foreground">Price:</span>{" "}
                                <span className="font-medium text-foreground">
                                    {currency === "BDT" ? "৳" : "$"}
                                    {price}
                                </span>
                            </div>
                            <div className="flex justify-between md:justify-start md:gap-4">
                                <span className="text-muted-foreground">Location:</span>{" "}
                                <span className="font-medium text-foreground truncate">
                                    {city ? `${city}, ` : ""}
                                    {district}
                                </span>
                            </div>
                            <div className="flex justify-between md:justify-start md:gap-4 col-span-full">
                                <span className="text-muted-foreground">Images:</span> <span className="font-medium text-foreground">{images.length} photos uploaded</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
                        <div className="flex-1">
                            <Label htmlFor="customOrders" className="font-medium text-foreground">
                                Accept Custom Orders
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Allow buyers to request custom variations of this product
                            </p>
                        </div>
                        <Switch
                            id="customOrders"
                            checked={isCustomOrderEnabled}
                            onCheckedChange={setIsCustomOrderEnabled}
                        />
                    </div>

                    <div className="flex items-center justify-between p-4 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                        <div>
                            <Label className="font-medium text-foreground">
                                Ready to Publish
                            </Label>
                            <p className="text-sm text-muted-foreground">
                                Your product is currently a draft. Click below to make it active.
                            </p>
                        </div>
                    </div>

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={() => setStep(3)} className="rounded-lg">
                            Back
                        </Button>
                        <Button
                            type="submit"
                            disabled={submitting}
                            className="bg-emerald-500 hover:bg-emerald-600 rounded-lg"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Product"
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </form>
    );
}
