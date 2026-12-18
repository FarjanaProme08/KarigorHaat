// components/portfolio/ReviewsSection.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { Star, ThumbsUp, Flag, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useSession } from "next-auth/react";
import { format } from "date-fns";
import ReviewForm from "./ReviewForm";

interface ReviewsSectionProps {
  portfolioSlug: string;
  artisanId: string;
  averageRating?: number;
  reviewCount?: number;
  lang: "en" | "bn";
}

export default function ReviewsSection({
  portfolioSlug,
  artisanId,
  averageRating,
  reviewCount,
  lang,
}: ReviewsSectionProps) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [sort, setSort] = useState("recent");
  const [ratingFilter, setRatingFilter] = useState<string>("all");
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [currentLang, setCurrentLang] = useState(lang);
  const [isEligible, setIsEligible] = useState(false);
  const [checkingEligibility, setCheckingEligibility] = useState(true);

  const fetchReviews = useCallback(
    async (reset = false) => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: reset ? "1" : String(page),
          limit: "10",
          sort,
        });

        if (ratingFilter !== "all") {
          params.set("rating", ratingFilter);
        }

        const res = await fetch(
          `/api/portfolio/${portfolioSlug}/reviews?${params}`
        );
        const data = await res.json();

        if (data.success) {
          if (reset) {
            setReviews(data.data.reviews.items);
            setPage(1);
          } else {
            setReviews((prev) => [...prev, ...data.data.reviews.items]);
          }
          setSummary(data.data.summary);
          setHasMore(data.data.reviews.pagination.hasMore);
        }
      } catch (error) {
        console.error("Failed to fetch reviews:", error);
      } finally {
        setLoading(false);
      }
    },
    [page, sort, ratingFilter, portfolioSlug]
  );

  useEffect(() => {
    fetchReviews(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, ratingFilter]);

  useEffect(() => {
    if (page > 1) {
      fetchReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    async function checkEligibility() {
      if (!session || session.user.id === artisanId) {
        setCheckingEligibility(false);
        return;
      }

      try {
        const res = await fetch(`/api/reviews?action=check-eligibility&subjectId=${artisanId}&subjectType=ARTISAN`);
        const data = await res.json();
        if (data.success) {
          setIsEligible(data.data.eligible);
        }
      } catch (error) {
        console.error("Failed to check review eligibility:", error);
      } finally {
        setCheckingEligibility(false);
      }
    }

    checkEligibility();
  }, [session, artisanId]);

  const handleHelpful = async (reviewId: string, isHelpful: boolean) => {
    if (!session) {
      alert("Please login to vote");
      return;
    }

    try {
      const res = await fetch(`/api/reviews/${reviewId}/helpful`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHelpful }),
      });

      if (res.ok) {
        const data = await res.json();
        setReviews((prev) =>
          prev.map((r) =>
            r._id === reviewId
              ? {
                  ...r,
                  helpfulCount: data.data.helpfulCount,
                  notHelpfulCount: data.data.notHelpfulCount,
                }
              : r
          )
        );
      }
    } catch (error) {
      console.error("Failed to vote:", error);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-foreground">Customer Reviews</h2>

        {!checkingEligibility && isEligible && session?.user.id !== artisanId && (
          <Button onClick={() => setShowReviewForm(!showReviewForm)}>
            Write a Review
          </Button>
        )}
      </div>

      {/* Review Form */}
      {showReviewForm && (
        <div className="mb-8">
          <ReviewForm
            artisanId={artisanId}
            onSuccess={() => {
              setShowReviewForm(false);
              fetchReviews(true);
            }}
            onCancel={() => setShowReviewForm(false)}
          />
        </div>
      )}

      {/* Summary */}
      {summary && (
        <div className="bg-muted/30 rounded-lg p-6 mb-8 border border-border">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Overall Rating */}
            <div className="flex flex-col items-center justify-center">
              <div className="text-5xl font-bold text-foreground mb-2">
                {summary.averageRating.toFixed(1)}
              </div>
              <div className="flex items-center mb-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-6 h-6 ${
                      star <= Math.round(summary.averageRating)
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
              <p className="text-muted-foreground">
                Based on {summary.totalReviews} reviews
              </p>
              {summary.verifiedPurchaseCount > 0 && (
                <p className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                  {summary.verifiedPurchaseCount} verified purchases
                </p>
              )}
            </div>

            {/* Rating Distribution */}
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = summary.ratingDistribution[rating] || 0;
                const percentage =
                  summary.totalReviews > 0
                    ? (count / summary.totalReviews) * 100
                    : 0;

                return (
                  <div
                    key={rating}
                    className="flex items-center gap-3 cursor-pointer hover:bg-muted/50 p-2 rounded transition-colors"
                    onClick={() => setRatingFilter(String(rating))}
                  >
                    <span className="text-sm font-medium text-foreground w-12">
                      {rating} star
                    </span>
                    <Progress value={percentage} className="flex-grow" />
                    <span className="text-sm text-muted-foreground w-12 text-right">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-4 mb-6">
        <Select value={sort} onValueChange={setSort}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="recent">Most Recent</SelectItem>
            <SelectItem value="helpful">Most Helpful</SelectItem>
            <SelectItem value="rating_high">Highest Rating</SelectItem>
            <SelectItem value="rating_low">Lowest Rating</SelectItem>
          </SelectContent>
        </Select>

        {ratingFilter !== "all" && (
          <Button variant="outline" onClick={() => setRatingFilter("all")}>
            Clear Filter: {ratingFilter} stars
          </Button>
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentLang(currentLang === "en" ? "bn" : "en")}
        >
          {currentLang === "en" ? "বাংলা" : "English"}
        </Button>
      </div>

      {/* Reviews List */}
      {reviews.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            No reviews yet. Be the first to review!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {reviews.map((review) => (
            <ReviewCard
              key={review._id}
              review={review}
              currentLang={currentLang}
              onHelpful={handleHelpful}
            />
          ))}

          {/* Load More */}
          {hasMore && (
            <div className="text-center mt-8">
              <Button
                onClick={() => setPage((p) => p + 1)}
                disabled={loading}
                variant="outline"
              >
                {loading ? "Loading..." : "Load More Reviews"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ReviewCard Component
interface ReviewCardProps {
  review: any;
  currentLang: "en" | "bn";
  onHelpful: (reviewId: string, isHelpful: boolean) => void;
}

function ReviewCard({ review, currentLang, onHelpful }: ReviewCardProps) {
  const firstName = review.customer?.firstName || "";
  const lastName = review.customer?.lastName || "";
  const customerName = `${firstName} ${lastName}`.trim() || "Anonymous";

  const getBilingualText = (text: any) => {
    if (!text) return "";
    if (typeof text === "string") return text;
    return text[currentLang] || text.en || "";
  };

  const reviewText = getBilingualText(review.comment);
  const reviewTitle = getBilingualText(review.title);

  return (
    <div className="bg-card border border-border rounded-lg p-6 shadow-xs">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start gap-3">
          <Avatar>
            <AvatarImage src={review.customer?.profile?.avatar?.url} />
            <AvatarFallback>
              {firstName[0] || ""}
              {lastName[0] || ""}
            </AvatarFallback>
          </Avatar>

          <div>
            <div className="font-medium text-foreground">{customerName}</div>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= review.rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted/30"
                    }`}
                  />
                ))}
              </div>
              <span className="text-sm text-muted-foreground">
                {format(new Date(review.createdAt), "MMM d, yyyy")}
              </span>
              {review.isVerifiedPurchase && (
                <Badge variant="secondary" className="text-xs">
                  Verified Purchase
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mb-4">
        {reviewTitle && (
          <h4 className="font-semibold text-foreground mb-2">{reviewTitle}</h4>
        )}
        <p className="text-muted-foreground whitespace-pre-line">{reviewText}</p>
      </div>

      {/* Artisan Response */}
      {review.response && (
        <div className="bg-blue-500/10 border-l-4 border-blue-500 p-4 mb-4">
          <div className="flex items-center gap-2 mb-2">
            <MessageSquare className="w-4 h-4 text-blue-500" />
            <span className="font-medium text-blue-700 dark:text-blue-400">Artisan Response</span>
            <span className="text-sm text-blue-500/50">
              {format(new Date(review.response.respondedAt), "MMM d, yyyy")}
            </span>
          </div>
          <p className="text-blue-800 dark:text-blue-300">{review.response.text}</p>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => onHelpful(review._id, true)}
          className="flex items-center gap-2 text-sm text-muted-foreground hover:text-blue-600 transition-colors"
        >
          <ThumbsUp className="w-4 h-4" />
          Helpful ({review.helpfulCount || 0})
        </button>

        <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-red-600 transition-colors">
          <Flag className="w-4 h-4" />
          Report
        </button>
      </div>
    </div>
  );
}
