"use client";

import { useState, useEffect } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import dynamic from "next/dynamic";
const RichTextEditor = dynamic(() => import("@/components/ui/RichTextEditor"), { ssr: false });
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Image from "next/image";
import { CRAFT_CATEGORIES, BD_DISTRICTS } from "@/lib/constants";

interface DbCategory {
    _id: string;
    name: string;
    slug: string;
}

interface EditProductFormProps {
    product: any;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function EditProductForm({ product, onSuccess, onCancel }: EditProductFormProps) {
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    // DB categories
    const [dbCategories, setDbCategories] = useState<DbCategory[]>([]);
    const [dbSubCategories, setDbSubCategories] = useState<DbCategory[]>([]);

    // Form data - initialize with existing product data
    const [title, setTitle] = useState(product.title || "");
    const [description, setDescription] = useState(product.description || "");
    const [category, setCategory] = useState(product.category || "");
    const [subCategory, setSubCategory] = useState(product.subCategory || "");
    const [price, setPrice] = useState(product.price?.amount?.toString() || "");
    const [currency, setCurrency] = useState(product.price?.currency || "BDT");
    const [stockQuantity, setStockQuantity] = useState(product.stockQuantity?.toString() || "");
    const [district, setDistrict] = useState(product.location?.district || "");
    const [city, setCity] = useState(product.location?.city || "");
    const [tags, setTags] = useState(product.tags?.join(", ") || "");

    const [images, setImages] = useState<any[]>(product.images || []);
    const [status, setStatus] = useState(product.status || "DRAFT");
    const [isCustomOrderEnabled, setIsCustomOrderEnabled] = useState(product.isCustomOrderEnabled || false);

    // Fetch DB categories
    useEffect(() => {
        fetch("/api/categories?type=PRODUCT&parentId=root")
            .then(r => r.json())
            .then(d => setDbCategories(d.categories || []))
            .catch(() => {});
    }, []);

    // Fetch subcategories when category changes
    useEffect(() => {
        if (!category) { setDbSubCategories([]); return; }
        const parent = dbCategories.find(c => c.name === category || c.slug === category);
        if (!parent) { setDbSubCategories([]); return; }
        fetch(`/api/categories?type=PRODUCT&parentId=${parent._id}`)
            .then(r => r.json())
            .then(d => setDbSubCategories(d.categories || []))
            .catch(() => {});
    }, [category, dbCategories]);

    // Derive the categories to display
    const displayCategories = dbCategories.length > 0
        ? dbCategories.map(c => c.name)
        : [...CRAFT_CATEGORIES];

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
                setImages((prev) => [...prev, ...data.data]);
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
        if (!title) {
            setError("Title is required");
            return;
        }
        if (!category) {
            setError("Category is required");
            return;
        }
        if (!price || parseFloat(price) <= 0) {
            setError("Valid price is required");
            return;
        }
        if (images.length === 0) {
            setError("At least one image is required");
            return;
        }
        if (!district) {
            setError("District is required");
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                title,
                description,
                category,
                subCategory: subCategory || undefined,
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
                tags: tags ? tags.split(",").map((t: string) => t.trim()).filter(Boolean) : undefined,

                status,
                isCustomOrderEnabled,
            };

            const res = await fetch(`/api/products/${product._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (res.ok && data.success) {
                onSuccess();
            } else {
                setError(data.error || "Failed to update product");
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

            {/* Images Section */}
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
                            <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-border">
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
            </div>

            {/* Basic Details */}
            <div className="space-y-4">
                <div>
                    <Label htmlFor="title" className="text-foreground">
                        Product Title <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="title"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        required
                        className="rounded-lg bg-background border-border"
                    />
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
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="category" className="text-foreground">
                            Category <span className="text-red-500">*</span>
                        </Label>
                        <Select value={category} onValueChange={(val) => { setCategory(val); setSubCategory(""); }}>
                            <SelectTrigger className="rounded-lg bg-background border-border">
                                <SelectValue placeholder="Select category" />
                            </SelectTrigger>
                            <SelectContent>
                                {displayCategories.map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {dbSubCategories.length > 0 && (
                        <div>
                            <Label htmlFor="subCategory" className="text-foreground">
                                Subcategory
                            </Label>
                            <Select value={subCategory} onValueChange={setSubCategory}>
                                <SelectTrigger className="rounded-lg bg-background border-border">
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



                <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2">
                        <Label htmlFor="price" className="text-foreground">
                            Price <span className="text-red-500">*</span>
                        </Label>
                        <Input
                            id="price"
                            type="number"
                            step="0.01"
                            value={price}
                            onChange={(e) => setPrice(e.target.value)}
                            required
                            className="rounded-lg bg-background border-border"
                        />
                    </div>

                    <div>
                        <Label htmlFor="currency" className="text-foreground">Currency</Label>
                        <Select value={currency} onValueChange={setCurrency}>
                            <SelectTrigger className="rounded-lg bg-background border-border">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="BDT">BDT (৳)</SelectItem>
                                <SelectItem value="USD">USD ($)</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <Label htmlFor="stock" className="text-foreground">Stock Quantity</Label>
                        <Input
                            id="stock"
                            type="number"
                            value={stockQuantity}
                            onChange={(e) => setStockQuantity(e.target.value)}
                            className="rounded-lg bg-background border-border"
                        />
                    </div>

                    <div>
                        <Label htmlFor="district" className="text-foreground">
                            District <span className="text-red-500">*</span>
                        </Label>
                        <Select value={district} onValueChange={setDistrict}>
                            <SelectTrigger className="rounded-lg bg-background border-border">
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
                    </div>
                </div>

                <div>
                    <Label htmlFor="city" className="text-foreground">City (Optional)</Label>
                    <Input
                        id="city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="rounded-lg bg-background border-border"
                    />
                </div>

                <div>
                    <Label htmlFor="tags" className="text-foreground">Tags (Optional)</Label>
                    <Input
                        id="tags"
                        value={tags}
                        onChange={(e) => setTags(e.target.value)}
                        className="rounded-lg bg-background border-border"
                        placeholder="handwoven, traditional, saree"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Separate tags with commas</p>
                </div>

                <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg border border-border">
                    <div className="flex-1">
                        <Label htmlFor="customOrders" className="font-medium text-foreground">
                            Accept Custom Orders
                        </Label>
                        <p className="text-sm text-muted-foreground mt-1">
                            Allow buyers to request custom variations of this product
                        </p>
                    </div>
                    <Switch
                        id="customOrders"
                        checked={isCustomOrderEnabled}
                        onCheckedChange={setIsCustomOrderEnabled}
                    />
                </div>

                <div>
                    <Label htmlFor="status" className="text-foreground">Status</Label>
                    <Select value={status} onValueChange={setStatus}>
                        <SelectTrigger className="rounded-lg bg-background border-border">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="ACTIVE">Active</SelectItem>
                            <SelectItem value="INACTIVE">Inactive</SelectItem>
                            <SelectItem value="ARCHIVED">Archived</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3 pt-4">
                <Button type="button" variant="outline" onClick={onCancel} className="rounded-lg border-border">
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-lg"
                >
                    {submitting ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Updating...
                        </>
                    ) : (
                        "Update Product"
                    )}
                </Button>
            </div>
        </form >
    );
}
