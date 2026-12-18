// components/portfolio/CustomLightbox.tsx
"use client";

import { useEffect } from "react";
import Image from "next/image";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

interface LightboxSlide {
    src: string;
    alt?: string;
    title?: string;
    description?: string;
    width?: number;
    height?: number;
}

interface CustomLightboxProps {
    open: boolean;
    slides: LightboxSlide[];
    index: number;
    onClose: () => void;
    onIndexChange: (newIndex: number) => void;
}

export default function CustomLightbox({
    open,
    slides,
    index,
    onClose,
    onIndexChange,
}: CustomLightboxProps) {
    const currentSlide = slides[index];
    const hasNext = index < slides.length - 1;
    const hasPrev = index > 0;

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
            if (e.key === "ArrowRight" && hasNext) onIndexChange(index + 1);
            if (e.key === "ArrowLeft" && hasPrev) onIndexChange(index - 1);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [open, index, hasNext, hasPrev, onClose, onIndexChange]);

    if (!open || !currentSlide) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center">
            {/* Close Button */}
            <button
                onClick={onClose}
                className="absolute top-4 right-4 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                aria-label="Close"
            >
                <X className="w-6 h-6 text-white" />
            </button>

            {/* Navigation Buttons */}
            {hasPrev && (
                <button
                    onClick={() => onIndexChange(index - 1)}
                    className="absolute left-4 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="Previous"
                >
                    <ChevronLeft className="w-6 h-6 text-white" />
                </button>
            )}
            {hasNext && (
                <button
                    onClick={() => onIndexChange(index + 1)}
                    className="absolute right-4 z-50 p-2 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
                    aria-label="Next"
                >
                    <ChevronRight className="w-6 h-6 text-white" />
                </button>
            )}

            {/* Content Container */}
            <div className="w-full h-full max-w-7xl mx-auto p-4 flex items-center">
                <div className="w-full h-full flex flex-col md:flex-row gap-4 max-h-[90vh]">
                    {/* Image - Left Side */}
                    <div className="flex-1 relative min-h-0 bg-black rounded-lg overflow-hidden">
                        <Image
                            src={currentSlide.src}
                            alt={currentSlide.alt || ""}
                            fill
                            className="object-contain"
                            unoptimized
                        />
                    </div>

                    {/* Text - Right Side */}
                    {(currentSlide.title || currentSlide.description) && (
                        <div className="md:w-96 bg-card rounded-lg p-6 overflow-y-auto border border-border">
                            {currentSlide.title && (
                                <h2 className="text-2xl font-bold text-foreground mb-4">
                                    {currentSlide.title}
                                </h2>
                            )}
                            {currentSlide.description && (
                                <p className="text-muted-foreground leading-relaxed">
                                    {currentSlide.description}
                                </p>
                            )}

                            {/* Image Counter */}
                            <div className="mt-6 pt-4 border-t border-border text-sm text-muted-foreground">
                                Image {index + 1} of {slides.length}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
