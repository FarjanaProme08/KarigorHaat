"use client";

import { useState, useEffect } from "react";
import { Star, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ProductReviewsProps {
  productId: string;
}

export default function ProductReviews({ productId }: ProductReviewsProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/reviews?subjectId=${productId}&subjectType=PRODUCT&page=${page}&limit=5`,
        );
        const data = await res.json();

        if (data.success) {
          setReviews(data.data.reviews);
          setTotalPages(data.data.pagination.totalPages);
        }
      } catch (error) {
        console.error("Failed to fetch product reviews:", error);
      } finally {
        setLoading(false);
      }
    };

    if (productId) {
      fetchReviews();
    }
  }, [productId, page]);

  if (loading && reviews.length === 0) {
    return (
      <div className="py-8 flex justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="py-8 text-center text-muted-foreground bg-muted/30 rounded-lg border border-border">
        <Star className="h-8 w-8 mx-auto text-muted-foreground/30 mb-2" />
        <p>No reviews yet. Be the first to review this product!</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reviews.map((review) => (
          <div
            key={review._id}
            className="bg-card border border-border rounded-xl p-5 shadow-xs"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm">
                  {review.reviewerId.firstName[0]}
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {review.reviewerId.firstName} {review.reviewerId.lastName}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(review.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="flex items-center">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`h-4 w-4 ${
                      i < review.rating
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-300"
                    }`}
                  />
                ))}
              </div>
            </div>

            {review.title && (review.title.en || review.title.bn) && (
              <h4 className="font-medium text-foreground mb-1">
                {review.title.en || review.title.bn}
              </h4>
            )}

            {review.comment && (review.comment.en || review.comment.bn) && (
              <p className="text-muted-foreground text-sm">
                {review.comment.en || review.comment.bn}
              </p>
            )}
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-8 border-t pt-6">
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
