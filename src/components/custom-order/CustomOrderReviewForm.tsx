"use client";

import { useState, useRef } from "react";
import { Star, Upload, X, Loader2, Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Image from "next/image";

interface CustomOrderReviewFormProps {
    customOrderId: string;
    customOrderTitle: string;
    artisanName: string;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function CustomOrderReviewForm({
    customOrderId,
    customOrderTitle,
    artisanName,
    onSuccess,
    onCancel,
}: CustomOrderReviewFormProps) {
    const [rating, setRating] = useState(5);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [titleEn, setTitleEn] = useState("");
    const [titleBn, setTitleBn] = useState("");
    const [commentEn, setCommentEn] = useState("");
    const [commentBn, setCommentBn] = useState("");
    const [photos, setPhotos] = useState<{ url: string; publicId: string }[]>([]);
    const [uploading, setUploading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        if (photos.length + files.length > 5) {
            setError("Maximum 5 photos allowed");
            return;
        }

        setUploading(true);
        setError("");

        try {
            const uploadPromises = Array.from(files).map(async (file) => {
                const formData = new FormData();
                formData.append("file", file);
                formData.append("folder", "reviews");

                const res = await fetch("/api/upload/image", {
                    method: "POST",
                    body: formData,
                });

                if (!res.ok) throw new Error("Upload failed");
                const data = await res.json();
                // Response is wrapped in successResponse: { success: true, data: { url, publicId, ... } }
                const imageData = data.data || data;
                return { url: imageData.url, publicId: imageData.publicId };
            });

            const uploadedPhotos = await Promise.all(uploadPromises);
            setPhotos((prev) => [...prev, ...uploadedPhotos]);
        } catch (err) {
            setError("Failed to upload photo. Please try again.");
        } finally {
            setUploading(false);
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const removePhoto = (index: number) => {
        setPhotos((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!commentEn && !commentBn) {
            setError("Please write a review in at least one language");
            return;
        }

        if (commentEn && commentEn.length < 10) {
            setError("English review must be at least 10 characters");
            return;
        }

        setSubmitting(true);

        try {
            const res = await fetch(`/api/custom-orders/${customOrderId}/review`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    rating,
                    title: {
                        en: titleEn || undefined,
                        bn: titleBn || undefined,
                    },
                    comment: {
                        en: commentEn || undefined,
                        bn: commentBn || undefined,
                    },
                    photos: photos.map((p) => ({ url: p.url, publicId: p.publicId })),
                }),
            });

            const data = await res.json();

            if (res.ok) {
                onSuccess();
            } else {
                setError(data.error || "Failed to submit review");
            }
        } catch (err) {
            setError("An error occurred. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white border rounded-xl p-6 shadow-lg"
        >
            {/* Header */}
            <div className="mb-6">
                <h3 className="text-xl font-bold text-gray-900 mb-2">
                    Review Your Custom Order
                </h3>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                    <p className="text-sm text-emerald-800">
                        <span className="font-semibold">Order:</span> {customOrderTitle}
                    </p>
                    <p className="text-sm text-emerald-700">
                        <span className="font-semibold">Artisan:</span> {artisanName}
                    </p>
                </div>
            </div>

            {error && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
                    {error}
                </div>
            )}

            {/* Rating */}
            <div className="mb-6">
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    How would you rate this custom order experience?
                </Label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                            className="transition-transform hover:scale-110"
                        >
                            <Star
                                className={`w-10 h-10 ${star <= (hoveredRating || rating)
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300"
                                    }`}
                            />
                        </button>
                    ))}
                </div>
                <p className="text-sm text-gray-500 mt-2">
                    {rating === 5 && "Excellent! 🌟"}
                    {rating === 4 && "Very Good! 👍"}
                    {rating === 3 && "Good 👌"}
                    {rating === 2 && "Fair 😐"}
                    {rating === 1 && "Poor 😞"}
                </p>
            </div>

            {/* Photo Upload */}
            <div className="mb-6">
                <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    <Camera className="inline-block h-4 w-4 mr-1" />
                    Add Photos (Optional - up to 5)
                </Label>
                <p className="text-xs text-gray-500 mb-3">
                    Share photos of your custom order to help other buyers
                </p>

                <div className="flex flex-wrap gap-3">
                    {/* Photo previews */}
                    {photos.map((photo, index) => (
                        <div key={index} className="relative w-24 h-24 rounded-lg overflow-hidden border">
                            <Image
                                src={photo.url}
                                alt={`Review photo ${index + 1}`}
                                fill
                                className="object-cover"
                            />
                            <button
                                type="button"
                                onClick={() => removePhoto(index)}
                                className="absolute top-1 right-1 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                            >
                                <X className="h-3 w-3" />
                            </button>
                        </div>
                    ))}

                    {/* Upload button */}
                    {photos.length < 5 && (
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={uploading}
                            className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center hover:border-emerald-500 hover:bg-emerald-50 transition-colors disabled:opacity-50"
                        >
                            {uploading ? (
                                <Loader2 className="h-6 w-6 text-gray-400 animate-spin" />
                            ) : (
                                <>
                                    <Upload className="h-6 w-6 text-gray-400" />
                                    <span className="text-xs text-gray-500 mt-1">Upload</span>
                                </>
                            )}
                        </button>
                    )}
                </div>

                <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handlePhotoUpload}
                    className="hidden"
                />
            </div>

            {/* Bilingual Input */}
            <Tabs defaultValue="en" className="mb-6">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="en">English</TabsTrigger>
                    <TabsTrigger value="bn">বাংলা (Optional)</TabsTrigger>
                </TabsList>

                <TabsContent value="en" className="space-y-4 mt-4">
                    <div>
                        <Label htmlFor="title-en">Title (Optional)</Label>
                        <Input
                            id="title-en"
                            placeholder="Sum up your experience in a few words"
                            value={titleEn}
                            onChange={(e) => setTitleEn(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    <div>
                        <Label htmlFor="comment-en">
                            Review <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                            id="comment-en"
                            placeholder="Share your experience with this custom order. What did you like? How was the quality? Would you recommend this artisan?"
                            value={commentEn}
                            onChange={(e) => setCommentEn(e.target.value)}
                            rows={5}
                            required
                            minLength={10}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                            Minimum 10 characters ({commentEn.length}/10)
                        </p>
                    </div>
                </TabsContent>

                <TabsContent value="bn" className="space-y-4 mt-4">
                    <div>
                        <Label htmlFor="title-bn">শিরোনাম (ঐচ্ছিক)</Label>
                        <Input
                            id="title-bn"
                            placeholder="আপনার অভিজ্ঞতা সংক্ষেপে লিখুন"
                            value={titleBn}
                            onChange={(e) => setTitleBn(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    <div>
                        <Label htmlFor="comment-bn">পর্যালোচনা</Label>
                        <Textarea
                            id="comment-bn"
                            placeholder="এই কাস্টম অর্ডারের সাথে আপনার অভিজ্ঞতা শেয়ার করুন..."
                            value={commentBn}
                            onChange={(e) => setCommentBn(e.target.value)}
                            rows={5}
                        />
                    </div>
                </TabsContent>
            </Tabs>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button
                    type="submit"
                    disabled={submitting || uploading}
                    className="bg-emerald-600 hover:bg-emerald-700"
                >
                    {submitting ? (
                        <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Submitting...
                        </>
                    ) : (
                        "Submit Review"
                    )}
                </Button>
            </div>
        </form>
    );
}
