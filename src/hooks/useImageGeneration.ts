"use client";

import { useState, useCallback } from "react";
import type {
    GeneratedImage,
    ImageGenerationRequest,
    GenerateDesignAPIResponse,
} from "@/types/ai-design-studio.types";

interface UseImageGenerationReturn {
    images: GeneratedImage[];
    currentImage: GeneratedImage | null;
    isGenerating: boolean;
    error: string | null;
    generateImage: (request: ImageGenerationRequest) => Promise<GeneratedImage | null>;
    clearImages: () => void;
    clearError: () => void;
}

/**
 * Custom hook for managing AI image generation
 */
export function useImageGeneration(): UseImageGenerationReturn {
    const [images, setImages] = useState<GeneratedImage[]>([]);
    const [currentImage, setCurrentImage] = useState<GeneratedImage | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const generateImageId = useCallback(() => {
        return `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }, []);

    const generateImage = useCallback(
        async (request: ImageGenerationRequest): Promise<GeneratedImage | null> => {
            setError(null);
            setIsGenerating(true);

            const imageId = generateImageId();

            // Create placeholder image in generating state
            const placeholderImage: GeneratedImage = {
                id: imageId,
                url: "",
                prompt: request.designDescription,
                productType: request.productType,
                timestamp: new Date(),
                status: "generating",
            };

            setCurrentImage(placeholderImage);
            setImages((prev) => [placeholderImage, ...prev]);

            try {
                const response = await fetch("/api/ai/generate-design", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(request),
                });

                const data: GenerateDesignAPIResponse = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(data.error || "Failed to generate image");
                }

                const completedImage: GeneratedImage = {
                    id: imageId,
                    url: data.data?.imageUrl || "",
                    prompt: data.data?.prompt || request.designDescription,
                    productType: request.productType,
                    timestamp: new Date(),
                    status: "completed",
                };

                // Update the image in the list
                setImages((prev) =>
                    prev.map((img) => (img.id === imageId ? completedImage : img))
                );
                setCurrentImage(completedImage);

                return completedImage;
            } catch (err: any) {
                console.error("Image Generation Error:", err);

                const failedImage: GeneratedImage = {
                    id: imageId,
                    url: "",
                    prompt: request.designDescription,
                    productType: request.productType,
                    timestamp: new Date(),
                    status: "failed",
                    error: err.message,
                };

                setImages((prev) =>
                    prev.map((img) => (img.id === imageId ? failedImage : img))
                );
                setCurrentImage(failedImage);
                setError(err.message || "Failed to generate image");

                return null;
            } finally {
                setIsGenerating(false);
            }
        },
        [generateImageId]
    );

    const clearImages = useCallback(() => {
        setImages([]);
        setCurrentImage(null);
    }, []);

    const clearError = useCallback(() => {
        setError(null);
    }, []);

    return {
        images,
        currentImage,
        isGenerating,
        error,
        generateImage,
        clearImages,
        clearError,
    };
}
