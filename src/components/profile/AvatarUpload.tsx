"use client";

import { useState, useRef } from "react";
import { Upload, X, User, Loader2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { ImageAsset } from "@/model/shared";

interface AvatarUploadProps {
    currentAvatar?: ImageAsset;
    userName?: string;
    onUploadComplete: (avatar: ImageAsset) => void;
    onRemove?: () => void;
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export default function AvatarUpload({
    currentAvatar,
    userName = "User",
    onUploadComplete,
    onRemove,
}: AvatarUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const getInitials = (name: string) => {
        const parts = name.trim().split(" ");
        if (parts.length >= 2) {
            return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
        }
        return name.substring(0, 2).toUpperCase();
    };

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        if (!ALLOWED_TYPES.includes(file.type)) {
            toast.error("Please select a valid image file (JPG, PNG, or WebP)");
            return;
        }

        // Validate file size
        if (file.size > MAX_FILE_SIZE) {
            toast.error("File size must be less than 5MB");
            return;
        }

        // Show preview
        const reader = new FileReader();
        reader.onload = (e) => {
            setPreviewUrl(e.target?.result as string);
        };
        reader.readAsDataURL(file);

        // Upload to server
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append("file", file);
            formData.append("folder", "avatars");
            formData.append("alt", `${userName} avatar`);

            const response = await fetch("/api/upload/image", {
                method: "POST",
                body: formData,
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Upload failed");
            }

            toast.success("Avatar uploaded successfully");
            onUploadComplete(result.data);
            setPreviewUrl(null);
        } catch (error: any) {
            console.error("Avatar upload error:", error);
            toast.error(error.message || "Failed to upload avatar");
            setPreviewUrl(null);
        } finally {
            setUploading(false);
            // Reset file input
            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }
        }
    };

    const handleRemove = () => {
        setPreviewUrl(null);
        if (onRemove) {
            onRemove();
        }
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const displayUrl = previewUrl || currentAvatar?.thumbnailUrl || currentAvatar?.url;

    return (
        <div className="flex flex-col items-center gap-4">
            <div className="relative">
                <Avatar className="h-32 w-32 border-4 border-white shadow-lg">
                    {displayUrl ? (
                        <AvatarImage src={displayUrl} alt={userName} />
                    ) : (
                        <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-600 text-white text-3xl">
                            {getInitials(userName)}
                        </AvatarFallback>
                    )}
                </Avatar>
                {uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full">
                        <Loader2 className="h-8 w-8 animate-spin text-white" />
                    </div>
                )}
            </div>

            <div className="flex gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                >
                    <Upload className="mr-2 h-4 w-4" />
                    {currentAvatar ? "Change Avatar" : "Upload Avatar"}
                </Button>

                {currentAvatar && onRemove && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemove}
                        disabled={uploading}
                    >
                        <X className="mr-2 h-4 w-4" />
                        Remove
                    </Button>
                )}
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_TYPES.join(",")}
                onChange={handleFileSelect}
                className="hidden"
            />

            <p className="text-xs text-gray-500 text-center">
                JPG, PNG or WebP. Max size 5MB.
            </p>
        </div>
    );
}
