"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Star,
    Search,
    ChevronLeft,
    ChevronRight,
    EyeOff,
    User,
    Package,
    X,
    Image as ImageIcon,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Image from "next/image";

// ============================================================================
// Types
// ============================================================================

interface Review {
    _id: string;
    reviewerId: { firstName: string; lastName: string; email: string };
    subjectType: "PRODUCT" | "ARTISAN" | "CUSTOM_ORDER";
    subjectId: { title?: string; name?: string }; // Product or User(Artisan)
    rating: number;
    title?: string | { en: string; bn?: string };
    comment?: string | { en: string; bn?: string };
    photos: { url: string }[];
    isCustomOrderReview: boolean;
    isPublic: boolean;
    createdAt: string;
}

interface ReviewsData {
    reviews: Review[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// ============================================================================
// Helpers
// ============================================================================

const getLocalizedContent = (content: string | { en: string; bn?: string } | undefined) => {
    if (!content) return "";
    if (typeof content === "string") return content;
    return content.en || content.bn || "";
};

// ============================================================================
// Main Component
// ============================================================================

function ReviewsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [data, setData] = useState<ReviewsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Fetch reviews
    const fetchReviews = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(searchParams.toString());
            const res = await fetch(`/api/admin/reviews?${params.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error || "Failed to fetch reviews");
            }
        } catch (error) {
            toast.error("Failed to fetch reviews");
        } finally {
            setLoading(false);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchReviews();
    }, [fetchReviews]);

    // Update filter
    const updateFilter = (key: string, value: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "all") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete("page");
        router.push(`/admin/reviews?${params.toString()}`);
    };

    // Handle Publish/Unpublish
    const handleToggleStatus = async (reviewId: string, currentStatus: boolean) => {
        setActionLoading(reviewId);
        try {
            const res = await fetch(`/api/admin/reviews`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: reviewId, isPublic: !currentStatus }),
            });
            const json = await res.json();
            if (json.success) {
                toast.success(json.message);
                fetchReviews();
            } else {
                toast.error(json.error);
            }
        } catch (error) {
            toast.error("Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Handle delete
    const handleDelete = async (reviewId: string) => {
        if (!confirm("Are you sure you want to PERMANENTLY delete this review? This action cannot be undone.")) return;

        setActionLoading(reviewId);
        try {
            const res = await fetch(`/api/admin/reviews?id=${reviewId}`, {
                method: "DELETE",
            });
            const json = await res.json();
            if (json.success) {
                toast.success(json.message);
                fetchReviews();
            } else {
                toast.error(json.error);
            }
        } catch (error) {
            toast.error("Delete failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Pagination
    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        router.push(`/admin/reviews?${params.toString()}`);
    };

    const clearFilters = () => {
        router.push("/admin/reviews");
    };

    const hasFilters = searchParams.get("rating") || searchParams.get("subjectType") || searchParams.get("isPublic");

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Reviews</h1>
                <p className="text-muted-foreground mt-1">
                    Moderate user ratings and feedback
                </p>
            </div>

            {/* Filters */}
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-4">
                    <Select
                        value={searchParams.get("rating") || "all"}
                        onValueChange={(v) => updateFilter("rating", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary shadow-inner">
                            <SelectValue placeholder="All Ratings" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border text-foreground">
                            <SelectItem value="all">All Ratings</SelectItem>
                            <SelectItem value="5">5 Stars</SelectItem>
                            <SelectItem value="4">4 Stars</SelectItem>
                            <SelectItem value="3">3 Stars</SelectItem>
                            <SelectItem value="2">2 Stars</SelectItem>
                            <SelectItem value="1">1 Star</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={searchParams.get("subjectType") || "all"}
                        onValueChange={(v) => updateFilter("subjectType", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary shadow-inner">
                            <SelectValue placeholder="All Types" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border text-foreground">
                            <SelectItem value="all">All Types</SelectItem>
                            <SelectItem value="PRODUCT">Product</SelectItem>
                            <SelectItem value="ARTISAN">Artisan</SelectItem>
                            <SelectItem value="CUSTOM_ORDER">Custom Order</SelectItem>
                        </SelectContent>
                    </Select>

                    <Select
                        value={searchParams.get("isPublic") || "all"}
                        onValueChange={(v) => updateFilter("isPublic", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground focus:ring-primary shadow-inner">
                            <SelectValue placeholder="All Visibility" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border text-foreground">
                            <SelectItem value="all">All Visibility</SelectItem>
                            <SelectItem value="true">Published</SelectItem>
                            <SelectItem value="false">Hidden</SelectItem>
                        </SelectContent>
                    </Select>


                    {hasFilters && (
                        <Button
                            variant="ghost"
                            onClick={clearFilters}
                            className="text-muted-foreground hover:text-foreground hover:bg-muted"
                        >
                            <X className="h-4 w-4 mr-1" />
                            Clear
                        </Button>
                    )}
                </div>

                {data && (
                    <p className="mt-4 text-sm text-muted-foreground font-medium">
                        Showing{" "}
                        <span className="text-foreground font-bold">{data.reviews.length}</span>{" "}
                        of{" "}
                        <span className="text-foreground font-bold">
                            {data.pagination.total}
                        </span>{" "}
                        reviews
                    </p>
                )}
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
                {loading ? (
                    <div className="p-12 flex flex-col items-center justify-center bg-card rounded-xl border border-border shadow-sm">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                        <p className="mt-4 text-sm text-muted-foreground font-medium">Loading reviews...</p>
                    </div>
                ) : data?.reviews.length === 0 ? (
                    <div className="bg-card rounded-xl border border-dashed border-border p-12 text-center shadow-sm">
                        <Star className="h-12 w-12 mx-auto text-muted-foreground/20 mb-4" />
                        <p className="text-muted-foreground font-medium">No reviews found</p>
                    </div>
                ) : (
                    data?.reviews.map((review) => (
                        <div
                            key={review._id}
                            className="bg-card rounded-xl border border-border p-6 transition-all hover:shadow-lg hover:border-primary/20"
                        >
                            <div className="flex justify-between items-start gap-4">
                                {/* User & Rating */}
                                <div className="flex items-start gap-4">
                                    <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black text-lg shadow-sm">
                                        {review.reviewerId.firstName[0]}
                                        {review.reviewerId.lastName[0]}
                                    </div>
                                    <div>
                                        <p className="text-foreground font-bold">
                                            {review.reviewerId.firstName} {review.reviewerId.lastName}
                                        </p>
                                        <div className="flex items-center gap-1 mt-1">
                                            {Array.from({ length: 5 }).map((_, i) => (
                                                <Star
                                                    key={i}
                                                    className={`h-4 w-4 ${i < review.rating
                                                            ? "text-yellow-400 fill-yellow-400"
                                                            : "text-muted"
                                                        }`}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                {/* Subject & Date */}
                                    <div className="flex flex-col items-end gap-2">
                                        <div className="flex items-center gap-2 text-sm">
                                            <span className="text-muted-foreground font-medium">on</span>
                                            {review.subjectType === "PRODUCT" ? (
                                                <Badge variant="secondary" className="bg-primary/5 text-primary border-primary/10 font-bold">
                                                    <Package className="h-3 w-3 mr-1" />
                                                    {review.subjectId?.title || "Product"}
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary" className="bg-blue-500/5 text-blue-600 dark:text-blue-400 border-blue-500/10 font-bold">
                                                    <User className="h-3 w-3 mr-1" />
                                                    {review.subjectType === "ARTISAN" ? (review.subjectId?.name || "Artisan") : "Custom Order"}
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2">
                                            {review.isPublic ? (
                                                <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Published</Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Hidden</Badge>
                                            )}
                                            <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                                                {new Date(review.createdAt).toLocaleDateString()}
                                            </p>
                                        </div>
                                    </div>
                            </div>

                            {/* Content */}
                            <div className="mt-6 pl-16">
                                {/* Title */}
                                {getLocalizedContent(review.title) && (
                                    <h4 className="text-foreground font-black text-lg mb-2">
                                        {getLocalizedContent(review.title)}
                                    </h4>
                                )}
                                <p className="text-muted-foreground font-medium leading-relaxed">
                                    {getLocalizedContent(review.comment)}
                                </p>

                                {/* Photos */}
                                {review.photos && review.photos.length > 0 && (
                                    <div className="flex flex-wrap gap-3 mt-4">
                                        {review.photos.map((photo, idx) => (
                                            <div
                                                key={idx}
                                                className="h-20 w-20 bg-muted rounded-xl overflow-hidden relative border border-border shadow-sm group cursor-zoom-in"
                                            >
                                                <Image
                                                    src={photo.url}
                                                    alt="Review photo"
                                                    fill
                                                    className="object-cover transition-transform group-hover:scale-110"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Actions */}
                             <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className={review.isPublic ? "text-amber-600 hover:bg-amber-50" : "text-green-600 hover:bg-green-50"}
                                    onClick={() => handleToggleStatus(review._id, review.isPublic)}
                                    disabled={actionLoading === review._id}
                                >
                                    {review.isPublic ? (
                                        <><EyeOff className="h-4 w-4 mr-2" /> Unpublish / Hide</>
                                    ) : (
                                        <><ImageIcon className="h-4 w-4 mr-2" /> Publish / Show</>
                                    )}
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                                    onClick={() => handleDelete(review._id)}
                                    disabled={actionLoading === review._id}
                                >
                                    <X className="h-4 w-4 mr-2" />
                                    Delete
                                </Button>
                            </div>
                        </div>
                    ))
                )}

                {/* Pagination */}
                 {data && data.pagination.totalPages > 1 && (
                    <div className="pt-6 flex items-center justify-between border-t border-border mt-8">
                        <p className="text-sm text-muted-foreground font-medium">
                            Page <span className="text-foreground font-bold">{data.pagination.page}</span> of <span className="text-foreground font-bold">{data.pagination.totalPages}</span>
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page - 1)}
                                disabled={data.pagination.page === 1}
                                className="border-border text-foreground hover:bg-muted font-bold shadow-sm"
                            >
                                <ChevronLeft className="h-4 w-4 mr-1" />
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page + 1)}
                                disabled={data.pagination.page >= data.pagination.totalPages}
                                className="border-border text-foreground hover:bg-muted font-bold shadow-sm"
                            >
                                Next
                                <ChevronRight className="h-4 w-4 ml-1" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function ReviewsPageWrapper() {
    return (
         <Suspense
            fallback={
                <div className="flex flex-col items-center justify-center min-h-screen">
                    <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    <p className="mt-4 text-sm text-muted-foreground font-medium">Loading...</p>
                </div>
            }
        >
            <ReviewsPage />
        </Suspense>
    );
}
