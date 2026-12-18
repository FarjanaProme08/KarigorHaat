"use client";

import { Star, MessageSquare, BadgeCheck, Camera } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import Image from "next/image";
import { useState } from "react";

interface CustomOrderReviewCardProps {
    review: {
        _id: string;
        rating: number;
        title?: { en?: string; bn?: string } | string;
        comment?: { en?: string; bn?: string } | string;
        photos?: { url: string }[];
        customOrderTitle?: string;
        createdAt: string;
        customer?: {
            firstName: string;
            lastName: string;
            profile?: { avatar?: { url: string } };
        };
        reviewerId?: {
            firstName: string;
            lastName: string;
            profile?: { avatar?: { url: string } };
        };
        response?: {
            text: string;
            respondedAt: string;
        };
    };
    lang?: "en" | "bn";
    featured?: boolean;
}

export default function CustomOrderReviewCard({
    review,
    lang = "en",
    featured = false,
}: CustomOrderReviewCardProps) {
    const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

    const customer = review.customer || review.reviewerId;
    const customerName = customer
        ? `${customer.firstName} ${customer.lastName}`
        : "Customer";

    const getBilingualText = (text: any): string => {
        if (!text) return "";
        if (typeof text === "string") return text;
        return text[lang] || text.en || "";
    };

    const reviewText = getBilingualText(review.comment);
    const reviewTitle = getBilingualText(review.title);

    return (
        <>
            <div
                className={`bg-white border rounded-xl p-6 ${featured
                        ? "border-emerald-300 shadow-lg ring-2 ring-emerald-100"
                        : ""
                    }`}
            >
                {/* Featured Badge */}
                {featured && (
                    <div className="flex items-center gap-2 mb-4">
                        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
                            <BadgeCheck className="h-3 w-3 mr-1" />
                            Custom Order Review
                        </Badge>
                    </div>
                )}

                {/* Custom Order Title */}
                {review.customOrderTitle && (
                    <div className="bg-gray-50 rounded-lg px-4 py-2 mb-4">
                        <p className="text-sm text-gray-600">
                            <span className="font-medium">Custom Order:</span>{" "}
                            <span className="text-gray-800">{review.customOrderTitle}</span>
                        </p>
                    </div>
                )}

                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-3">
                        <Avatar>
                            <AvatarImage src={customer?.profile?.avatar?.url} />
                            <AvatarFallback>
                                {customer?.firstName?.[0] || "C"}
                                {customer?.lastName?.[0] || ""}
                            </AvatarFallback>
                        </Avatar>

                        <div>
                            <div className="font-medium text-gray-900">{customerName}</div>
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex">
                                    {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                            key={star}
                                            className={`w-4 h-4 ${star <= review.rating
                                                    ? "fill-yellow-400 text-yellow-400"
                                                    : "text-gray-300"
                                                }`}
                                        />
                                    ))}
                                </div>
                                <span className="text-sm text-gray-500">
                                    {format(new Date(review.createdAt), "MMM d, yyyy")}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="mb-4">
                    {reviewTitle && (
                        <h4 className="font-semibold text-gray-900 mb-2">{reviewTitle}</h4>
                    )}
                    <p className="text-gray-700 whitespace-pre-line">{reviewText}</p>
                </div>

                {/* Photos */}
                {review.photos && review.photos.length > 0 && (
                    <div className="mb-4">
                        <div className="flex items-center gap-1 text-sm text-gray-500 mb-2">
                            <Camera className="h-4 w-4" />
                            <span>Customer Photos</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {review.photos.map((photo, index) => (
                                <button
                                    key={index}
                                    onClick={() => setSelectedPhoto(photo.url)}
                                    className="relative w-20 h-20 rounded-lg overflow-hidden border hover:ring-2 hover:ring-emerald-500 transition-all"
                                >
                                    <Image
                                        src={photo.url}
                                        alt={`Review photo ${index + 1}`}
                                        fill
                                        className="object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Artisan Response */}
                {review.response && (
                    <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mt-4">
                        <div className="flex items-center gap-2 mb-2">
                            <MessageSquare className="w-4 h-4 text-blue-600" />
                            <span className="font-medium text-blue-900">Artisan Response</span>
                            <span className="text-sm text-blue-600">
                                {format(new Date(review.response.respondedAt), "MMM d, yyyy")}
                            </span>
                        </div>
                        <p className="text-blue-900">{review.response.text}</p>
                    </div>
                )}
            </div>

            {/* Photo Lightbox */}
            {selectedPhoto && (
                <div
                    className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                    onClick={() => setSelectedPhoto(null)}
                >
                    <div className="relative max-w-4xl max-h-[90vh] w-full h-full">
                        <Image
                            src={selectedPhoto}
                            alt="Review photo"
                            fill
                            className="object-contain"
                        />
                        <button
                            onClick={() => setSelectedPhoto(null)}
                            className="absolute top-4 right-4 bg-white/20 hover:bg-white/40 text-white rounded-full p-2 transition-colors"
                        >
                            ✕
                        </button>
                    </div>
                </div>
            )}
        </>
    );
}
