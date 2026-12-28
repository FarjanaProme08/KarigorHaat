"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import Head from "next/head";
import DOMPurify from "dompurify";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Star,
  Clock,
  Check,
  ShoppingCart,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  User,
  HelpCircle,
  Tag,
} from "lucide-react";
import { resolveServiceImage } from "@/lib/media";

export default function GigDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const router = useRouter();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [gig, setGig] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentImage, setCurrentImage] = useState(0);
  const [ordering, setOrdering] = useState(false);

  useEffect(() => {
    if (id) {
      fetchGig();
      fetchReviews();
    }
  }, [id]);

  const fetchGig = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/gigs/${id}`);
      const data = await res.json();
      if (data.gig) {
        setGig(data.gig);
      }
    } catch (error) {
      console.error("Failed to fetch gig:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    try {
      const res = await fetch(`/api/gigs/${id}/reviews?limit=5`);
      const data = await res.json();
      if (data.reviews) setReviews(data.reviews);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOrder = () => {
    if (!session?.user?.id) {
      router.push("/login");
      return;
    }
    router.push(`/buyer/custom-orders/create?gigId=${id}&artisanId=${gig.artisan?._id}`);
  };



  if (loading || !gig) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-2/3" />
            <div className="aspect-video bg-muted rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* SEO Meta Tags */}
      <Head>
        <title>{gig.seoTitle || gig.title} | KarigorHaat</title>
        <meta name="description" content={gig.seoDescription || gig.description?.substring(0, 160)} />
        {gig.seoKeywords?.length > 0 && (
          <meta name="keywords" content={gig.seoKeywords.join(", ")} />
        )}
      </Head>

      <div className="min-h-screen bg-background">
        <div className="max-w-6xl mx-auto p-4 md:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column — Gig Info */}
            <div className="lg:col-span-2 space-y-6">
              {/* Title */}
              <h1 className="text-2xl md:text-3xl font-bold">{gig.title}</h1>

              {/* Artisan Info */}
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-muted overflow-hidden relative">
                  {gig.artisan?.profile?.avatar?.url ? (
                    <Image src={gig.artisan.profile.avatar.url} alt="" fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 font-medium">
                      {gig.artisan?.firstName?.[0]}
                    </div>
                  )}
                </div>
                <div>
                  <p className="font-medium">
                    {gig.artisan?.artisanMetadata?.displayName || `${gig.artisan?.firstName} ${gig.artisan?.lastName}`}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    {gig.averageRating > 0 && (
                      <span className="flex items-center gap-0.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {gig.averageRating} ({gig.reviewCount})
                      </span>
                    )}
                    <span>{gig.completedOrders} orders completed</span>
                  </div>
                </div>
              </div>

              {/* Image Gallery */}
              <div>
                <div className="relative aspect-video rounded-lg overflow-hidden bg-muted">
                  <Image
                    src={resolveServiceImage(
                      gig.images?.[currentImage]?.url,
                      gig.category?.slug,
                      `${gig.category?.name || ""} ${gig.title || ""}`,
                    )}
                    alt={gig.title}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                  {gig.images?.length > 1 && (
                    <>
                      <button
                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-1.5"
                        onClick={() => setCurrentImage((currentImage - 1 + gig.images.length) % gig.images.length)}
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 text-white rounded-full p-1.5"
                        onClick={() => setCurrentImage((currentImage + 1) % gig.images.length)}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
                {gig.images?.length > 1 && (
                  <div className="flex gap-2 mt-3 overflow-x-auto">
                    {gig.images.map((img: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentImage(idx)}
                        className={`w-16 h-12 rounded-md overflow-hidden flex-shrink-0 border-2 transition ${
                          currentImage === idx ? "border-indigo-500" : "border-transparent"
                        }`}
                      >
                        <Image src={img.url} alt="" width={64} height={48} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <h2 className="text-xl font-bold mb-3">About This Gig</h2>
                <div 
                  className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap"
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(gig.description) }}
                />
              </div>

              {/* Tags */}
              {gig.tags?.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {gig.tags.map((tag: string) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      <Tag className="w-3 h-3 mr-1" />{tag}
                    </Badge>
                  ))}
                </div>
              )}

              {/* FAQ */}
              {gig.faqs?.length > 0 && (
                <div>
                  <h2 className="text-xl font-bold mb-3">FAQ</h2>
                  <div className="space-y-3">
                    {gig.faqs.map((faq: any, idx: number) => (
                      <div key={idx} className="border rounded-lg p-4">
                        <p className="font-medium flex items-center gap-2">
                          <HelpCircle className="w-4 h-4 text-indigo-600" />{faq.question}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">{faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews */}
              <div>
                <h2 className="text-xl font-bold mb-3">
                  Reviews
                  {gig.reviewCount > 0 && (
                    <span className="text-muted-foreground font-normal text-base ml-2">({gig.reviewCount})</span>
                  )}
                </h2>
                {reviews.length === 0 ? (
                  <p className="text-muted-foreground">No reviews yet</p>
                ) : (
                  <div className="space-y-4">
                    {reviews.map((review: any) => (
                      <Card key={review._id}>
                        <CardContent className="pt-4">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                              <User className="w-4 h-4" />
                            </div>
                            <div>
                              <p className="font-medium text-sm">{review.reviewerId?.firstName} {review.reviewerId?.lastName}</p>
                              <div className="flex items-center gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star
                                    key={i}
                                    className={`w-3 h-3 ${i < review.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                                  />
                                ))}
                              </div>
                            </div>
                            <span className="text-xs text-muted-foreground ml-auto">
                              {new Date(review.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          {review.comment && (
                            <p className="text-sm text-muted-foreground">
                              {typeof review.comment === "string" ? review.comment : review.comment?.en}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column — Pricing Sidebar */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-4">
                {/* Price Card */}
                <Card>
                  <CardContent className="pt-6 space-y-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Price Range</p>
                      <p className="text-3xl font-bold">
                        ৳{(gig.priceRange?.min?.amount || 0).toLocaleString()}
                        {gig.priceRange?.max?.amount > gig.priceRange?.min?.amount && (
                          <span className="text-lg text-muted-foreground font-normal">
                            {" — "}৳{(gig.priceRange.max.amount).toLocaleString()}
                          </span>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" /> {gig.deliveryDays} day delivery
                      </span>
                    </div>

                    <Button
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
                      onClick={handleOrder}
                      disabled={ordering}
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      {ordering ? "Placing Order..." : "Continue — Request Custom Order"}
                    </Button>
                  </CardContent>
                </Card>



                {/* Subcategories */}
                {gig.subcategories?.length > 0 && (
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-sm font-medium mb-2">Categories</p>
                      <div className="flex flex-wrap gap-1.5">
                        {gig.subcategories.map((sub: any) => (
                          <Badge key={sub._id || sub} variant="secondary" className="text-xs">
                            {sub.name || sub}
                          </Badge>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
