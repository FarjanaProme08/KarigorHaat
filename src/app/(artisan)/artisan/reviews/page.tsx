"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  User,
  Package,
  X,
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
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import Image from "next/image";

interface Review {
  _id: string;
  reviewerId: { firstName: string; lastName: string; email: string };
  subjectType: string;
  subjectId: { title?: string; name?: string };
  rating: number;
  title?: string | { en: string; bn?: string };
  comment?: string | { en: string; bn?: string };
  photos: { url: string }[];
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

const getLocalizedContent = (
  content: string | { en: string; bn?: string } | undefined,
) => {
  if (!content) return "";
  if (typeof content === "string") return content;
  return content.en || content.bn || "";
};

function ArtisanReviewsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status } = useSession();

  const [data, setData] = useState<ReviewsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/artisan/reviews?${params.toString()}`);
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
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated") {
      fetchReviews();
    }
  }, [status, fetchReviews, router]);

  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/artisan/reviews?${params.toString()}`);
  };

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/artisan/reviews?${params.toString()}`);
  };

  const clearFilters = () => {
    router.push("/artisan/reviews");
  };

  const hasFilters =
    searchParams.get("rating") || searchParams.get("subjectType");

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-8">
        <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Reviews & Ratings
          </h1>
          <p className="text-muted-foreground mt-1">
            View feedback from buyers on your products and profile
          </p>
        </div>

        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col lg:flex-row gap-4">
              <Select
                value={searchParams.get("rating") || "all"}
                onValueChange={(v) => updateFilter("rating", v)}
              >
                <SelectTrigger className="w-[180px] bg-background border-border">
                  <SelectValue placeholder="All Ratings" />
                </SelectTrigger>
                <SelectContent>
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
                <SelectTrigger className="w-[180px] bg-background border-border">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="PRODUCT">Products</SelectItem>
                  <SelectItem value="ARTISAN">My Profile</SelectItem>
                </SelectContent>
              </Select>

              {hasFilters && (
                <Button
                  variant="ghost"
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>

            {data && (
              <p className="mt-4 text-sm text-muted-foreground">
                Showing{" "}
                <span className="font-medium text-foreground">
                  {data.reviews.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground">
                  {data.pagination.total}
                </span>{" "}
                reviews
              </p>
            )}
          </CardContent>
        </Card>

        <div className="space-y-4">
          {loading ? (
            <div className="py-12 flex justify-center">
              <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
            </div>
          ) : data?.reviews.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <Star className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-foreground text-lg font-medium">
                  No reviews found
                </p>
                <p className="text-sm text-muted-foreground">
                  Try adjusting your filters or wait for buyers to review.
                </p>
              </CardContent>
            </Card>
          ) : (
            data?.reviews.map((review) => (
              <Card key={review._id} className="overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row justify-between items-start gap-4">
                    <div className="flex flex-col space-y-4 w-full">
                      {/* Header */}
                      <div className="flex justify-between items-start w-full gap-4">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 font-bold">
                            {review.reviewerId.firstName[0]}
                            {review.reviewerId.lastName[0]}
                          </div>
                          <div>
                            <p className="text-foreground font-medium text-sm">
                              {review.reviewerId.firstName}{" "}
                              {review.reviewerId.lastName}
                            </p>
                            <div className="flex items-center gap-1 mt-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-3.5 w-3.5 ${
                                    i < review.rating
                                      ? "text-yellow-400 fill-yellow-400"
                                      : "text-muted-foreground/20"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        </div>

                        <div className="text-right flex flex-col items-end">
                          <div className="flex items-center gap-2 text-sm">
                            {review.subjectType === "PRODUCT" ? (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground border-border"
                              >
                                <Package className="h-3 w-3 mr-1" />
                                Product
                              </Badge>
                            ) : (
                              <Badge
                                variant="outline"
                                className="text-muted-foreground border-border"
                              >
                                <User className="h-3 w-3 mr-1" />
                                Profile
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {/* Content */}
                      <div className="mt-2 pl-0 md:pl-13">
                        {(getLocalizedContent(review.title) ||
                          getLocalizedContent(review.comment)) && (
                          <div className="bg-muted/30 rounded-lg p-4 border border-border text-sm text-foreground">
                            {getLocalizedContent(review.title) && (
                              <h4 className="font-semibold text-foreground mb-1">
                                {getLocalizedContent(review.title)}
                              </h4>
                            )}
                            {getLocalizedContent(review.comment) && (
                              <p className="text-muted-foreground">{getLocalizedContent(review.comment)}</p>
                            )}
                          </div>
                        )}

                        {/* Photos */}
                        {review.photos && review.photos.length > 0 && (
                          <div className="flex gap-2 mt-4">
                            {review.photos.map((photo, idx) => (
                              <div
                                key={idx}
                                className="h-20 w-20 bg-muted rounded-lg overflow-hidden relative border border-border"
                              >
                                <Image
                                  src={photo.url}
                                  alt="Review photo"
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          {/* Pagination */}
          {data && data.pagination.totalPages > 1 && (
            <div className="pt-4 flex items-center justify-between border-t border-border mt-8">
              <p className="text-sm text-muted-foreground">
                Page {data.pagination.page} of {data.pagination.totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(data.pagination.page - 1)}
                  disabled={data.pagination.page === 1}
                  className="text-muted-foreground border-border"
                >
                  <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => goToPage(data.pagination.page + 1)}
                  disabled={data.pagination.page >= data.pagination.totalPages}
                  className="text-muted-foreground border-border"
                >
                  Next <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ArtisanReviewsPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
        </div>
      }
    >
      <ArtisanReviewsPage />
    </Suspense>
  );
}
