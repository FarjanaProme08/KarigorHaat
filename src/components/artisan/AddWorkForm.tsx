// components/artisan/AddWorkForm.tsx
"use client";

import { useState } from "react";
import { Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import Image from "next/image";

interface AddWorkFormProps {
    onSuccess: () => void;
    onCancel: () => void;
}

export default function AddWorkForm({ onSuccess, onCancel }: AddWorkFormProps) {
    const [step, setStep] = useState(1);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Form data
    const [titleEn, setTitleEn] = useState("");
    const [descriptionEn, setDescriptionEn] = useState("");
    const [category, setCategory] = useState("");
    const [images, setImages] = useState<any[]>([]);
    const [isPublished, setIsPublished] = useState(true);
    const [error, setError] = useState("");

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        setUploading(true);
        setError("");

        try {
            const formData = new FormData();
            Array.from(files).forEach((file, index) => {
                console.log(`Adding file ${index}:`, file.name, file.type, file.size);
                formData.append(`file${index}`, file);
            });
            formData.append("folder", "portfolios/works");

            console.log("Uploading images to /api/upload/images...");
            const res = await fetch("/api/upload/images", {
                method: "POST",
                body: formData,
            });

            console.log("Upload response status:", res.status);
            const data = await res.json();
            console.log("Upload response data:", data);

            if (res.ok && data.success) {
                console.log("Images uploaded successfully:", data.data);
                setImages((prev) => [...prev, ...data.data]);
            } else {
                const errorMsg = data.error || data.message || "Failed to upload images";
                console.error("Upload failed:", errorMsg, data);
                setError(errorMsg);
            }
        } catch (err) {
            console.error("Upload error:", err);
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

            console.log("Submitting work with payload:", payload);

            const res = await fetch("/api/portfolio/works", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });

            console.log("Work submission response status:", res.status);
            const data = await res.json();
            console.log("Work submission response data:", data);

            if (res.ok && data.success) {
                console.log("Work created successfully!");
                onSuccess();
            } else {
                const errorMsg = data.error || data.message || "Failed to create work";
                console.error("Work creation failed:", errorMsg, data);
                setError(errorMsg);
            }
        } catch (err) {
            console.error("Work submission error:", err);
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

            {/* Step 1: Images */}
            {step === 1 && (
                <div className="space-y-4">
                    <div>
                        <Label className="text-foreground font-semibold">Upload Images</Label>
                        <p className="text-sm text-muted-foreground mb-4">
                            Upload high-quality images of your work. First image will be the cover.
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
                            {images.map((image, index) => {
                                console.log(`Rendering image ${index}:`, image);
                                return (
                                    <div key={index} className="relative aspect-square rounded-xl overflow-hidden border border-border group shadow-sm">
                                        <Image
                                            src={image.thumbnailUrl || image.url}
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
                                );
                            })}
                        </div>
                    )}

                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onCancel}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => setStep(2)}
                            disabled={images.length === 0}
                            className="bg-amber-600 hover:bg-amber-700 text-white shadow-md"
                        >
                            Next: Details
                        </Button>
                    </div>
                </div>
            )}

            {/* Step 2: Details */}
            {step === 2 && (
                <div className="space-y-6">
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
                                Publish immediately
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
                        <Button type="button" variant="outline" onClick={() => setStep(1)}>
                            Back
                        </Button>
                        <Button type="submit" disabled={submitting} className="bg-amber-600 hover:bg-amber-700 text-white shadow-md min-w-[120px]">
                            {submitting ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Creating...
                                </>
                            ) : (
                                "Create Work"
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </form>
    );
}
