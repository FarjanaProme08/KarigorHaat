// components/artisan/EditWorkForm.tsx
"use client";

import { useState, useEffect } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import Image from "next/image";

// Helper function to get clean Cloudinary URL from publicId
function getCleanImageUrl(image: any): string {
    // If we have publicId, regenerate the URL without transformations
    if (image?.publicId) {
        const cloudName = 'dcdj4uba1'; // Your Cloudinary cloud name
        return `https://res.cloudinary.com/${cloudName}/image/upload/${image.publicId}`;
    }
    // Fallback to existing URLs
    return image?.url || image?.mediumUrl || image?.thumbnailUrl || '';
}

interface EditWorkFormProps {
    work: any;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function EditWorkForm({ work, onSuccess, onCancel }: EditWorkFormProps) {
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form data - initialize with existing work data
    const [titleEn, setTitleEn] = useState(work.title?.en || work.title || "");
    const [descriptionEn, setDescriptionEn] = useState(work.description?.en || work.description || "");
    const [category, setCategory] = useState(work.category || "");
    const [images, setImages] = useState<any[]>(work.images || []);
    const [isPublished, setIsPublished] = useState(work.isPublished ?? true);
    const [error, setError] = useState("");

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
            formData.append("folder", "portfolios/works");

            const res = await fetch("/api/upload/images", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (res.ok && data.success) {
                setImages((prev) => [...prev, ...data.data]);
            } else {
                const errorMsg = data.error || data.message || "Failed to upload images";
                setError(errorMsg);
            }
        } catch (err) {
            setError(`An error occurred during upload: ${err instanceof Error ? err.message : String(err)}`);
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

        if (!titleEn) {
            setError("English title is required");
            return;
        }

        if (images.length === 0) {
            setError("At least one image is required");
            return;
        }

        setSubmitting(true);

        try {
            const payload = {
                title: titleEn,
                description: descriptionEn || undefined,
                category: category || undefined,
                images,
                isPublished,
            };

            const res = await fetch(`/api/portfolio/works/${work._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            const data = await res.json();

            if (res.ok && data.success) {
                onSuccess();
            } else {
                const errorMsg = data.error || data.message || "Failed to update work";
                setError(errorMsg);
            }
        } catch (err) {
            setError(`An error occurred. Please try again: ${err instanceof Error ? err.message : String(err)}`);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-700 dark:text-red-400 px-4 py-3 rounded-lg shadow-sm">
                    {error}
                </div>
            )}

            {/* Images Section */}
            <div className="space-y-4">
                <div>
                    <Label className="text-foreground font-semibold">Images</Label>
                    <p className="text-sm text-muted-foreground mb-4">
                        Manage your work images. First image will be the cover.
                    </p>

                    <label className="border-2 border-dashed border-border rounded-xl p-10 flex flex-col items-center justify-center cursor-pointer hover:border-amber-500/50 hover:bg-muted/50 transition-all group">
                        <Upload className="w-12 h-12 text-muted-foreground/50 mb-3 group-hover:text-amber-500 transition-colors" />
                        <p className="text-sm text-muted-foreground font-medium group-hover:text-foreground">
                            Click to upload or drag and drop
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1.5">
                            PNG, JPG, WebP up to 10MB each
                        </p>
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
                    <div className="flex items-center justify-center py-6 bg-muted/30 rounded-lg">
                        <Loader2 className="w-5 h-5 animate-spin text-amber-600 mr-3" />
                        <span className="text-sm text-muted-foreground font-medium">Uploading images...</span>
                    </div>
                )}

                {/* Image Preview */}
                {images.length > 0 && (
                    <div className="grid grid-cols-3 gap-4">
                        {images.map((image, index) => (
                            <div key={index} className="relative aspect-square rounded-xl overflow-hidden border border-border group shadow-sm">
                                <Image
                                    src={getCleanImageUrl(image)}
                                    alt={image.alt || "Work image"}
                                    fill
                                    className="object-cover"
                                    unoptimized
                                />
                                <button
                                    type="button"
                                    onClick={() => removeImage(index)}
                                    className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100 shadow-lg"
                                >
                                    <X className="w-3.5 h-3.5" />
                                </button>
                                {index === 0 && (
                                    <div className="absolute bottom-2 left-2 bg-amber-600 text-white text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-lg">
                                        Cover
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Category */}
            <div>
                <Label htmlFor="category" className="text-foreground">Category (Optional)</Label>
                <Input
                    id="category"
                    placeholder="e.g., Jamdani, Nakshi Kantha"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="bg-background border-border mt-1.5"
                />
            </div>

            {/* Bilingual Title & Description */}
            <div className="space-y-4 mt-4">
                <div>
                    <Label htmlFor="title-en" className="text-foreground">
                        Title <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="title-en"
                        placeholder="Name of your work..."
                        value={titleEn}
                        onChange={(e) => setTitleEn(e.target.value)}
                        required
                        className="bg-background border-border mt-1.5"
                    />
                </div>

                <div>
                    <Label htmlFor="description-en" className="text-foreground">Description</Label>
                    <Textarea
                        id="description-en"
                        placeholder="Describe your work, techniques used, materials, etc."
                        value={descriptionEn}
                        onChange={(e) => setDescriptionEn(e.target.value)}
                        rows={4}
                        className="bg-background border-border mt-1.5 resize-none"
                    />
                </div>
            </div>

            {/* Publish Toggle */}
            <div className="flex items-center justify-between p-4 bg-muted/50 border border-border rounded-xl shadow-sm">
                <div>
                    <Label htmlFor="published" className="font-semibold text-foreground">
                        Published
                    </Label>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Make this work visible on your public portfolio
                    </p>
                </div>
                <Switch
                    id="published"
                    checked={isPublished}
                    onCheckedChange={setIsPublished}
                />
            </div>

            <div className="flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={submitting} className="bg-amber-600 hover:bg-amber-700 text-white shadow-md min-w-[120px]">
                    {submitting ? (
                        <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Updating...
                        </>
                    ) : (
                        "Update Work"
                    )}
                </Button>
            </div>
        </form>
    );
}
