"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PRODUCT_LOCAL_IMAGES } from "@/lib/media";

interface ProductImageGalleryProps {
    images: any[];
    title: string;
}

export default function ProductImageGallery({ images, title }: ProductImageGalleryProps) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [failedUrls, setFailedUrls] = useState<Record<number, boolean>>({});

    const safeImages =
        images && images.length > 0
            ? images
            : [{ url: PRODUCT_LOCAL_IMAGES.pottery, alt: title }];

    const currentImage = safeImages[selectedIndex] || safeImages[0];
    const currentUrl =
        failedUrls[selectedIndex] || !currentImage?.url
            ? PRODUCT_LOCAL_IMAGES.pottery
            : currentImage.url;

    const handlePrevious = () => {
        setSelectedIndex((prev) => (prev === 0 ? safeImages.length - 1 : prev - 1));
    };

    const handleNext = () => {
        setSelectedIndex((prev) => (prev === safeImages.length - 1 ? 0 : prev + 1));
    };

    return (
        <div className="space-y-4">
            {/* Main Image */}
            <div className="relative h-96 md:h-[500px] bg-gray-100 rounded-xl overflow-hidden">
                <Image
                    src={currentUrl}
                    alt={currentImage.alt || title}
                    fill
                    onError={() =>
                        setFailedUrls((prev) => ({ ...prev, [selectedIndex]: true }))
                    }
                    className="object-contain"
                    unoptimized
                />

                {/* Navigation Arrows (if multiple images) */}
                {safeImages.length > 1 && (
                    <>
                        <Button
                            variant="outline"
                            size="icon"
                            className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white rounded-full"
                            onClick={handlePrevious}
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </Button>
                        <Button
                            variant="outline"
                            size="icon"
                            className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/90 hover:bg-white rounded-full"
                            onClick={handleNext}
                        >
                            <ChevronRight className="w-5 h-5" />
                        </Button>
                    </>
                )}

                {/* Image Counter */}
                {safeImages.length > 1 && (
                    <div className="absolute bottom-4 right-4 bg-black/60 text-white text-sm px-3 py-1 rounded-full">
                        {selectedIndex + 1} / {safeImages.length}
                    </div>
                )}
            </div>

            {/* Thumbnails */}
            {safeImages.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-2">
                    {safeImages.map((image, index) => (
                        <button
                            key={index}
                            onClick={() => setSelectedIndex(index)}
                            className={`flex-shrink-0 w-20 h-20 rounded-lg overflow-hidden border-2 transition-all ${selectedIndex === index
                                    ? "border-indigo-500 ring-2 ring-indigo-200"
                                    : "border-gray-200 hover:border-indigo-300"
                                }`}
                        >
                            <Image
                                src={
                                    failedUrls[index]
                                        ? PRODUCT_LOCAL_IMAGES.pottery
                                        : image.thumbnailUrl || image.url
                                }
                                alt={`Thumbnail ${index + 1}`}
                                width={80}
                                height={80}
                                onError={() =>
                                    setFailedUrls((prev) => ({ ...prev, [index]: true }))
                                }
                                className="object-cover w-full h-full"
                                unoptimized
                            />
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
