"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MapPin, Package, Star, ArrowLeft, ShoppingCart, MessageSquare, Ticket, Copy } from "lucide-react";
import { useSession } from "next-auth/react";
import ProductImageGallery from "@/components/products/ProductImageGallery";
import ProductBrowseCard from "@/components/products/ProductBrowseCard";
import ProductReviews from "@/components/products/ProductReviews";

import { useCartStore } from "@/lib/store";
import { useTracking } from "@/hooks/useTracking";
import { toast } from "sonner";
import { Info } from "lucide-react";

export default function ProductDetailPage() {
  const { data: session } = useSession();
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<any>(null);
  const [liveCoupons, setLiveCoupons] = useState<any[]>([]);
  const [relatedProducts, setRelatedProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const addItem = useCartStore((state) => state.addItem);
  const { trackEvent } = useTracking();

  useEffect(() => {
    const fetchProductData = async () => {
      try {
        if (!params.productId) return;

        setLoading(true);
        // Fetch product details
        const res = await fetch(`/api/products/${params.productId}`);
        const data = await res.json();

        if (data.success) {
          setProduct(data.data);
          setLiveCoupons(data.data.activeCoupons || []);

          // Live coupon sync for artisan/product
          const artisanId = data.data.artisan?._id;
          if (artisanId) {
            fetch(
              `/api/coupons/public?artisanId=${artisanId}&productId=${data.data._id}&category=${encodeURIComponent(data.data.category || "")}`,
              { cache: "no-store" },
            )
              .then((r) => r.json())
              .then((cJson) => {
                if (cJson.success && Array.isArray(cJson.data?.coupons)) {
                  setLiveCoupons(cJson.data.coupons);
                }
              })
              .catch(() => {});
          }

          // Track the product view
          trackEvent({
            actionType: "VIEW_PRODUCT",
            targetId: data.data._id,
            metadata: {
              category: data.data.category,
              productTitle: data.data.title,
            },
          });

          // Track the category view as well
          if (data.data.category) {
            trackEvent({
              actionType: "VIEW_CATEGORY",
              metadata: {
                category: data.data.category,
              },
            });
          }

          // Fetch related products based on category
          if (data.data.category) {
            const relatedRes = await fetch(
              `/api/products?category=${data.data.category}&limit=5`,
            );
            const relatedData = await relatedRes.json();

            if (relatedData.success) {
              // Filter out current product and take top 4
              const filtered = relatedData.data.products
                .filter((p: any) => p._id !== data.data._id)
                .slice(0, 4);
              setRelatedProducts(filtered);
            }
          }
        } else {
          toast.error("Failed to load product details");
          router.push("/products");
        }
      } catch (error) {
        console.error("Error fetching product:", error);
        toast.error("Something went wrong");
      } finally {
        setLoading(false);
      }
    };

    fetchProductData();
  }, [params.productId, router]);

  // Refresh active coupons when returning to tab so artisan edits appear live
  useEffect(() => {
    if (!product?._id || !product?.artisan?._id) return;
    const refreshCoupons = () => {
      fetch(
        `/api/coupons/public?artisanId=${product.artisan._id}&productId=${product._id}&category=${encodeURIComponent(product.category || "")}`,
        { cache: "no-store" },
      )
        .then((r) => r.json())
        .then((cJson) => {
          if (cJson.success && Array.isArray(cJson.data?.coupons)) {
            setLiveCoupons(cJson.data.coupons);
          }
        })
        .catch(() => {});
    };
    window.addEventListener("focus", refreshCoupons);
    return () => window.removeEventListener("focus", refreshCoupons);
  }, [product?._id, product?.artisan?._id, product?.category]);

  const handleAddToCart = () => {
    if (!product) return;

    const coverImage = product.images?.[0];
    const artisanName =
      product.artisan?.artisanMetadata?.displayName ||
      `${product.artisan?.firstName} ${product.artisan?.lastName}`;

    addItem({
      id: product._id,
      productId: product._id,
      title: product.title,
      price: product.price.amount,
      currency: product.price.currency,
      image: coverImage?.thumbnailUrl || coverImage?.url || "",
      quantity: 1,
      maxQuantity: product.stockQuantity,
      artisanId: product.artisan._id,
      artisanName: artisanName,
    });

    toast.success("Added to cart");
  };

  const handleBuyNow = () => {
    handleAddToCart();
    router.push("/cart");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-muted-foreground">Loading product...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-background p-8">
        <div className="max-w-7xl mx-auto">
          <p className="text-muted-foreground">Product not found.</p>
          <Button variant="outline" onClick={() => router.push("/products")} className="mt-4">
            Back to Products
          </Button>
        </div>
      </div>
    );
  }

  const artisanName =
    product.artisan?.artisanMetadata?.displayName ||
    `${product.artisan?.firstName} ${product.artisan?.lastName}`;
  const artisanRating = product.artisan?.artisanMetadata?.averageRating || 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Back Button */}
      <div className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="rounded-lg border-border"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Products
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Image Gallery */}
          <div>
            <ProductImageGallery
              images={product.images}
              title={product.title}
            />
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              <span className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-sm font-medium px-3 py-1 rounded-md border border-indigo-500/20">
                {product.category}
              </span>
              {product.isCustomOrderEnabled && (
                <span className="bg-blue-500/10 text-blue-600 dark:text-blue-400 text-sm font-medium px-3 py-1 rounded-md flex items-center gap-1 border border-blue-500/20">
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M11 4a2 2 0 114 0v1a1 1 0 001 1h3a1 1 0 011 1v3a1 1 0 01-1 1h-1a2 2 0 100 4h1a1 1 0 011 1v3a1 1 0 01-1 1h-3a1 1 0 01-1-1v-1a2 2 0 10-4 0v1a1 1 0 01-1 1H7a1 1 0 01-1-1v-3a1 1 0 00-1-1H4a2 2 0 110-4h1a1 1 0 001-1V7a1 1 0 011-1h3a1 1 0 001-1V4z"
                    />
                  </svg>
                  Custom Orders Available
                </span>
              )}
            </div>

            {/* Title */}
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              {product.title}
            </h1>

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <p className="text-4xl font-bold text-indigo-600 dark:text-indigo-500">
                {product.price.currency === "BDT" ? "৳" : "$"}
                {product.price.amount.toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">{product.price.currency}</p>
            </div>

            {/* Active Artisan Coupons */}
            {liveCoupons.length > 0 && (
              <div className="rounded-xl border border-orange-200 dark:border-orange-500/30 bg-orange-50/70 dark:bg-orange-950/20 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-orange-800 dark:text-orange-300">
                  <Ticket className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                  Available Artisan Coupons ({liveCoupons.length})
                </div>
                <div className="space-y-2">
                  {liveCoupons.map((coupon) => (
                    <div
                      key={coupon._id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg bg-white dark:bg-card border border-orange-200/80 dark:border-border px-3 py-2.5"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-bold text-sm text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-700">
                            {coupon.code}
                          </span>
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {coupon.type === "PERCENTAGE"
                              ? `${coupon.value}% OFF`
                              : `৳${coupon.value} OFF`}
                            {coupon.maxDiscount ? ` (up to ৳${coupon.maxDiscount.toLocaleString()})` : ""}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-600 dark:text-muted-foreground">
                          <span>
                            {coupon.minOrderAmount
                              ? `Min spend ৳${coupon.minOrderAmount.toLocaleString()}`
                              : "No min spend"}
                          </span>
                          <span>
                            Expires {new Date(coupon.validUntil).toLocaleDateString()}
                          </span>
                          <span>
                            {coupon.remainingUses !== null
                              ? `${coupon.remainingUses} uses left`
                              : "Unlimited uses"}
                          </span>
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="shrink-0 text-xs border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                        onClick={() => {
                          navigator.clipboard.writeText(coupon.code);
                          toast.success(`Copied coupon ${coupon.code}`);
                        }}
                      >
                        <Copy className="w-3.5 h-3.5 mr-1" />
                        Copy
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stock Status */}
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-muted-foreground/50" />
              <span
                className={`text-sm font-medium ${
                  product.stockQuantity > 0
                    ? "text-indigo-600 dark:text-indigo-500"
                    : "text-red-600 dark:text-red-500"
                }`}
              >
                {product.stockQuantity > 0
                  ? `${product.stockQuantity} in stock`
                  : "Out of stock"}
              </span>
            </div>

            {/* Location - Show artisan's location */}
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="w-5 h-5" />
              <span>
                {product.artisan?.address?.city && `${product.artisan.address.city}, `}
                {product.artisan?.address?.district || product.location?.district}
                {product.artisan?.address?.division && `, ${product.artisan.address.division}`}
              </span>
            </div>

            {/* Description */}
            <div className="border-t border-border pt-6">
              <h2 className="text-lg font-semibold text-foreground mb-3">
                Description
              </h2>
              {product.description && product.description.startsWith("<") ? (
                <>
                  <div
                    className="product-description text-muted-foreground leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: product.description }}
                  />
                  <style jsx global>{`
                    .product-description {
                      line-height: 1.7;
                    }
                    .product-description h1 {
                      font-size: 1.75rem;
                      font-weight: 700;
                      color: hsl(var(--foreground));
                      margin: 1rem 0 0.5rem;
                      line-height: 1.3;
                    }
                    .product-description h2 {
                      font-size: 1.35rem;
                      font-weight: 600;
                      color: hsl(var(--foreground));
                      margin: 0.85rem 0 0.4rem;
                      line-height: 1.35;
                    }
                    .product-description h3 {
                      font-size: 1.15rem;
                      font-weight: 600;
                      color: hsl(var(--foreground));
                      margin: 0.75rem 0 0.3rem;
                      line-height: 1.4;
                    }
                    .product-description p {
                      margin: 0.35rem 0;
                    }
                    .product-description strong {
                      font-weight: 700;
                      color: hsl(var(--foreground));
                    }
                    .product-description em {
                      font-style: italic;
                    }
                    .product-description u {
                      text-decoration: underline;
                    }
                    .product-description s {
                      text-decoration: line-through;
                    }
                    .product-description a {
                      color: #10b981;
                      text-decoration: underline;
                      cursor: pointer;
                    }
                    .product-description a:hover {
                      color: #059669;
                    }
                    .product-description ul {
                      list-style-type: disc;
                      padding-left: 1.75rem;
                      margin: 0.5rem 0;
                    }
                    .product-description ol {
                      list-style-type: decimal;
                      padding-left: 1.75rem;
                      margin: 0.5rem 0;
                    }
                    .product-description li {
                      margin: 0.15rem 0;
                    }
                    .product-description li p {
                      margin: 0;
                    }
                    .product-description blockquote {
                      border-left: 3px solid hsl(var(--border));
                      padding-left: 1rem;
                      margin: 0.75rem 0;
                      color: hsl(var(--muted-foreground));
                      font-style: italic;
                    }
                    .product-description hr {
                      border: none;
                      border-top: 1px solid hsl(var(--border));
                      margin: 1rem 0;
                    }
                    .product-description mark {
                      border-radius: 0.15rem;
                      padding: 0.1rem 0.25rem;
                    }
                    .product-description img {
                      max-width: 100%;
                      border-radius: 0.5rem;
                      margin: 0.5rem 0;
                    }
                  `}</style>
                </>
              ) : (
                <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                  {product.description}
                </p>
              )}
            </div>

            {/* Tags */}
            {product.tags && product.tags.length > 0 && (
              <div className="border-t border-border pt-6">
                <h3 className="text-sm font-semibold text-foreground mb-2">
                  Tags
                </h3>
                <div className="flex flex-wrap gap-2">
                  {product.tags.map((tag: string, index: number) => (
                    <span
                      key={index}
                      className="bg-muted text-muted-foreground text-xs px-2 py-1 rounded-md border border-border"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {session?.user?.role?.toUpperCase() !== "ARTISAN" ? (
              <div className="flex gap-3 pt-6">
                <Button
                  onClick={handleAddToCart}
                  variant="outline"
                  className="flex-1 rounded-lg"
                  disabled={product.stockQuantity === 0}
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Add to Cart
                </Button>
                <Button
                  onClick={handleBuyNow}
                  className="flex-1 bg-indigo-500 hover:bg-indigo-600 rounded-lg"
                  disabled={product.stockQuantity === 0}
                >
                  Buy Now
                </Button>
              </div>
            ) : null}

            {session?.user?.role?.toUpperCase() !== "ARTISAN" && (
              <div className="pt-2">
                <Button
                  variant="outline"
                  className="w-full rounded-lg border-indigo-500/30 text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-500/10"
                  onClick={() => {
                    if (!session) {
                      toast.error("Please login to request a custom order");
                      router.push("/login?callbackUrl=" + window.location.pathname);
                      return;
                    }
                    router.push(`/buyer/custom-orders/create?artisanId=${product.artisan._id}&productId=${product._id}`);
                  }}
                >
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Request Custom Order
                </Button>
              </div>
            )}

            {session?.user?.role?.toUpperCase() === "ARTISAN" && (
              <div className="mt-8 p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-xl flex items-start gap-3">
                <Info className="w-5 h-5 text-indigo-600 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-indigo-800 dark:text-indigo-400">
                    Artisan Preview Mode
                  </p>
                  <p className="text-xs text-indigo-700 dark:text-indigo-500 mt-1 leading-relaxed">
                    You are viewing this product in Artisan mode. To purchase products, please log out and sign in with a Buyer account.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Artisan Info Card */}
        <Card className="mb-16 bg-card border-border">
          <CardHeader>
            <CardTitle className="text-foreground">About the Artisan</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-start gap-4">
              <div className="w-16 h-16 bg-indigo-500/10 rounded-full flex items-center justify-center text-2xl font-bold text-indigo-600">
                {artisanName.charAt(0)}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground text-lg">
                  {artisanName}
                </h3>
                {artisanRating > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                    <span className="text-sm text-muted-foreground">
                      {artisanRating.toFixed(1)} rating
                    </span>
                  </div>
                )}
                <div className="mt-4">
                  <Button variant="outline" asChild className="rounded-lg border-border">
                    <Link
                      href={
                        product.artisan.portfolioSlug
                          ? `/${product.artisan.portfolioSlug}?tab=portfolio`
                          : "#"
                      }
                    >
                      Visit Portfolio
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Product Reviews */}
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-foreground mb-6">
            Customer Reviews
          </h2>
          <ProductReviews productId={product._id} />
        </div>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-6">
              Related Products
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((relatedProduct) => (
                <ProductBrowseCard
                  key={relatedProduct._id}
                  product={relatedProduct}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
