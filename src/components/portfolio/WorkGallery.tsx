// components/portfolio/WorkGallery.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { Filter, SortAsc } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import CustomLightbox from "./CustomLightbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import EditWorkForm from "@/components/artisan/EditWorkForm";
import { Edit as EditIcon } from "lucide-react";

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

interface WorkGalleryProps {
    portfolioSlug: string;
    initialWorks: any[];
    lang: "en" | "bn";
    isOwner?: boolean;
}

export default function WorkGallery({
    portfolioSlug,
    initialWorks,
    lang,
    isOwner = false,
}: WorkGalleryProps) {
    const [works, setWorks] = useState(initialWorks);
    const [loading, setLoading] = useState(false);
    const [category, setCategory] = useState<string>("all");
    const [sort, setSort] = useState<string>("displayOrder");
    const [page, setPage] = useState(1);
    const [hasMore, setHasMore] = useState(true);
    const [lightboxOpen, setLightboxOpen] = useState(false);
    const [lightboxIndex, setLightboxIndex] = useState(0);
    const [currentLang, setCurrentLang] = useState(lang);
    const [editingWork, setEditingWork] = useState<any>(null);
    const [showEditForm, setShowEditForm] = useState(false);

    // Extract unique categories
    const categories = Array.from(
        new Set(
            works
                .map((work) => work.category)
                .filter((cat): cat is string => !!cat)
        )
    );

    const fetchWorks = useCallback(async (reset = false) => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: reset ? "1" : String(page),
                limit: "12",
                sort,
            });

            if (category !== "all") {
                params.set("category", category);
            }

            const res = await fetch(
                `/api/portfolio/${portfolioSlug}/works?${params}`
            );
            const data = await res.json();

            if (data.success) {
                if (reset) {
                    setWorks(data.data.items);
                    setPage(1);
                } else {
                    setWorks((prev) => [...prev, ...data.data.items]);
                }
                setHasMore(data.data.pagination.hasMore);
            }
        } catch (error) {
            console.error("Failed to fetch works:", error);
        } finally {
            setLoading(false);
        }
    }, [page, sort, category, portfolioSlug]);

    useEffect(() => {
        if (page > 1) {
            fetchWorks();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page]);

    useEffect(() => {
        fetchWorks(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [category, sort]);

    const openLightbox = (workIndex: number, imageIndex: number) => {
        // Calculate the absolute image index across all works
        let absoluteIndex = 0;
        for (let i = 0; i < workIndex; i++) {
            absoluteIndex += works[i].images.length;
        }
        absoluteIndex += imageIndex;

        setLightboxIndex(absoluteIndex);
        setLightboxOpen(true);
    };

    const handleEdit = (work: any) => {
        setEditingWork(work);
        setShowEditForm(true);
    };

    const handleWorkEdited = () => {
        setShowEditForm(false);
        setEditingWork(null);
        fetchWorks(true);
    };

    // Prepare lightbox slides from all work images
    const lightboxSlides = works.flatMap((work) =>
        work.images.map((img: any) => ({
            src: getCleanImageUrl(img),
            alt: img.alt || work.title?.[currentLang] || work.title?.en,
            width: img.width,
            height: img.height,
            title: work.title?.[currentLang] || work.title?.en,
            description: work.description?.[currentLang] || work.description?.en,
        }))
    );

    return (
        <div>
            {/* Filters */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-foreground mb-2">Works</h2>
                    <p className="text-muted-foreground">{works.length} items</p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {/* Language Toggle */}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentLang(currentLang === "en" ? "bn" : "en")}
                    >
                        {currentLang === "en" ? "বাংলা" : "English"}
                    </Button>

                    {/* Category Filter */}
                    {categories.length > 0 && (
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger className="w-[180px]">
                                <Filter className="w-4 h-4 mr-2" />
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                {categories.map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                        {cat}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    )}

                    {/* Sort */}
                    <Select value={sort} onValueChange={setSort}>
                        <SelectTrigger className="w-[180px]">
                            <SortAsc className="w-4 h-4 mr-2" />
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="displayOrder">Custom Order</SelectItem>
                            <SelectItem value="newest">Newest First</SelectItem>
                            <SelectItem value="oldest">Oldest First</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Gallery Grid */}
            {works.length === 0 ? (
                <div className="text-center py-16">
                    <p className="text-muted-foreground text-lg">No works to display</p>
                </div>
            ) : (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {works.map((work, workIndex) => (
                            <div
                                key={work._id}
                                className="group bg-card rounded-lg border border-border overflow-hidden shadow-xs hover:shadow-md transition-shadow relative"
                            >
                                {/* Edit Button - Only for owner */}
                                {isOwner && (
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleEdit(work);
                                        }}
                                        className="absolute top-2 left-2 z-10 bg-background/90 hover:bg-background p-2 rounded-full shadow-sm transition-colors"
                                        title="Edit work"
                                    >
                                        <EditIcon className="w-4 h-4 text-foreground" />
                                    </button>
                                )}

                                {/* Primary Image */}
                                <div
                                    className="relative aspect-square cursor-pointer overflow-hidden"
                                    onClick={() => openLightbox(workIndex, 0)}
                                >
                                    <Image
                                        src={getCleanImageUrl(work.images[0])}
                                        alt={work.images[0]?.alt || work.title?.[currentLang] || work.title?.en}
                                        fill
                                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                                        unoptimized
                                    />
                                    {work.images.length > 1 && (
                                        <div className="absolute top-2 right-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                                            +{work.images.length - 1}
                                        </div>
                                    )}
                                </div>

                                {/* Work Info */}
                                <div className="p-4">
                                    <h3 className="font-semibold text-foreground mb-1 line-clamp-2 transition-colors group-hover:text-primary">
                                        {work.title?.[currentLang] || work.title?.en}
                                    </h3>
                                    {work.description?.[currentLang] || work.description?.en ? (
                                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                                            {work.description?.[currentLang] || work.description?.en}
                                        </p>
                                    ) : null}
                                    {work.category && (
                                        <span className="inline-block text-xs text-primary bg-primary/10 px-2 py-1 rounded border border-primary/20">
                                            {work.category}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Load More */}
                    {hasMore && (
                        <div className="text-center mt-8">
                            <Button
                                onClick={() => setPage((p) => p + 1)}
                                disabled={loading}
                                size="lg"
                            >
                                {loading ? "Loading..." : "Load More"}
                            </Button>
                        </div>
                    )}
                </>
            )}

            {/* Lightbox */}
            <CustomLightbox
                open={lightboxOpen}
                slides={lightboxSlides}
                index={lightboxIndex}
                onClose={() => setLightboxOpen(false)}
                onIndexChange={setLightboxIndex}
            />

            {/* Edit Work Dialog - Only for owner */}
            {isOwner && (
                <Dialog open={showEditForm} onOpenChange={setShowEditForm}>
                    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>Edit Work</DialogTitle>
                        </DialogHeader>
                        {editingWork && (
                            <EditWorkForm
                                work={editingWork}
                                onSuccess={handleWorkEdited}
                                onCancel={() => {
                                    setShowEditForm(false);
                                    setEditingWork(null);
                                }}
                            />
                        )}
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
