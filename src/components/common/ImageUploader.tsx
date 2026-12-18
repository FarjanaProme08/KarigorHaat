"use client";

import { useState, useCallback, useEffect } from "react";
import { Upload, X, Loader2, Image as ImageIcon } from "lucide-react";
import Image from "next/image";
import { toast } from "sonner";
import type { ImageAsset } from "@/model/shared";

interface ImageUploaderProps {
    value?: ImageAsset[];
    onChange: (images: ImageAsset[]) => void;
    maxFiles?: number;
    folder?: string;
    disabled?: boolean;
}

export default function ImageUploader({
    value = [],
    onChange,
    maxFiles = 5,
    folder = "products",
    disabled = false
}: ImageUploaderProps) {
    const [uploading, setUploading] = useState(false);
    const [dragActive, setDragActive] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const handleUpload = async (files: FileList | File[]) => {
        const filesArray = Array.from(files);

        if (value.length + filesArray.length > maxFiles) {
            toast.error(`Maximum ${maxFiles} images allowed`);
            return;
        }

        const validFiles = filesArray.filter(file => {
            if (!file.type.startsWith("image/")) {
                toast.error(`${file.name} is not a valid image`, { id: "invalid-type" });
                return false;
            }
            if (file.size > 10 * 1024 * 1024) {
                toast.error(`${file.name} exceeds 10MB limit`, { id: "file-too-large" });
                return false;
            }
            return true;
        });

        if (validFiles.length === 0) return;

        setUploading(true);
        const formData = new FormData();
        validFiles.forEach((file) => {
            formData.append("file", file);
        });
        formData.append("folder", folder);

        try {
            // Using the existing multiples upload route
            const res = await fetch("/api/upload/images", {
                method: "POST",
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || "Upload failed");
            }

            const newImages = [...value, ...data.data]; // data.data contains ImageAsset[]
            onChange(newImages);
            toast.success("Images uploaded successfully");
        } catch (error: any) {
            console.error("Upload error:", error);
            toast.error(error.message || "Failed to upload images");
        } finally {
            setUploading(false);
        }
    };

    const handleDrag = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true);
        } else if (e.type === "dragleave") {
            setDragActive(false);
        }
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setDragActive(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleUpload(e.dataTransfer.files);
        }
    }, [value, maxFiles]);

    const handleRemove = (index: number) => {
        const newImages = [...value];
        newImages.splice(index, 1);
        onChange(newImages);
    };

    if (!mounted) return null;

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {/* Existing Images */}
                {value.map((image, index) => (
                    <div key={image.publicId || index} className="relative aspect-square rounded-lg overflow-hidden border border-gray-200 group bg-gray-50">
                        <Image
                            src={image.thumbnailUrl || image.url}
                            alt={image.alt || "Product image"}
                            fill
                            className="object-cover"
                            unoptimized // For Cloudinary URLs sometimes needed to avoid double optimization
                        />
                        <button
                            type="button"
                            onClick={() => handleRemove(index)}
                            disabled={disabled}
                            className="absolute top-1 right-1 p-1 bg-red-500 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 focus:opacity-100"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                ))}

                {/* Upload Button / Drop Zone */}
                {value.length < maxFiles && (
                    <div
                        className={`relative aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center p-4 text-center cursor-pointer transition-colors ${dragActive
                                ? "border-blue-500 bg-blue-50"
                                : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
                            } ${disabled || uploading ? "opacity-50 pointer-events-none" : ""}`}
                        onDragEnter={handleDrag}
                        onDragLeave={handleDrag}
                        onDragOver={handleDrag}
                        onDrop={handleDrop}
                        onClick={() => document.getElementById("image-upload-input")?.click()}
                    >
                        <input
                            id="image-upload-input"
                            type="file"
                            multiple
                            accept="image/png, image/jpeg, image/webp"
                            className="hidden"
                            onChange={(e) => e.target.files && handleUpload(e.target.files)}
                            disabled={disabled || uploading}
                        />
                        {uploading ? (
                            <Loader2 className="h-8 w-8 text-blue-500 animate-spin" />
                        ) : (
                            <>
                                <Upload className="h-8 w-8 text-gray-400 mb-2" />
                                <span className="text-xs text-gray-500 font-medium">
                                    Upload Images
                                </span>
                                <span className="text-[10px] text-gray-400 mt-1">
                                    {value.length}/{maxFiles}
                                </span>
                            </>
                        )}
                    </div>
                )}
            </div>

            <p className="text-xs text-gray-500">
                You can upload up to {maxFiles} images. Supports JPG, PNG, WEBP.
            </p>
        </div>
    );
}
