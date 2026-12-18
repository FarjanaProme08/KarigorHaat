"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, Palette, MapPin, Package } from "lucide-react";
import WorkGallery from "@/components/portfolio/WorkGallery";
import ReviewsSection from "@/components/portfolio/ReviewsSection";

interface ArtisanProfileTabsProps {
  portfolio: any;
  artisan: any;
  recentWorks: any[];
  products: any[];
  slug: string;
  lang: "en" | "bn";
  isOwner: boolean;
}

export default function ArtisanProfileTabs({
  portfolio,
  artisan,
  recentWorks,
  products,
  slug,
  lang,
  isOwner,
}: ArtisanProfileTabsProps) {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "portfolio" ? "portfolio" : "products";
  const [activeTab, setActiveTab] = useState<"products" | "portfolio">(
    initialTab,
  );

  return (
    <div>
      {/* Tab Navigation */}
      <div className="bg-background border-b border-border sticky top-0 z-20">
        <div className="container mx-auto px-4">
          <div className="flex gap-1">
            <button
              onClick={() => setActiveTab("products")}
              className={`relative flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-colors ${
                activeTab === "products"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              Products
              {products.length > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === "products"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {products.length}
                </span>
              )}
              {activeTab === "products" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>

            <button
              onClick={() => setActiveTab("portfolio")}
              className={`relative flex items-center gap-2 px-6 py-4 text-sm font-semibold transition-colors ${
                activeTab === "portfolio"
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Palette className="w-4 h-4" />
              Portfolio
              {recentWorks.length > 0 && (
                <span
                  className={`text-xs px-2 py-0.5 rounded-full ${
                    activeTab === "portfolio"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {recentWorks.length}
                </span>
              )}
              {activeTab === "portfolio" && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div className="min-h-[60vh]">
        {/* Products Tab */}
        {activeTab === "products" && (
          <section className="py-10">
            <div className="container mx-auto px-4">
              {products.length === 0 ? (
                <div className="text-center py-20">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    No products yet
                  </h3>
                  <p className="text-muted-foreground">
                    This artisan hasn&apos;t listed any products.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {products.map((product: any) => {
                    const coverImage = product.images?.[0];
                    return (
                      <Link
                        key={product._id}
                        href={`/products/${product._id}`}
                        className="group block bg-card rounded-xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:border-emerald-200 dark:hover:border-emerald-900 transition-all duration-300"
                      >
                        {/* Product Image */}
                        <div className="relative h-56 bg-muted overflow-hidden">
                          {coverImage ? (
                            <Image
                              src={coverImage.thumbnailUrl || coverImage.url}
                              alt={product.title}
                              fill
                              className={`object-cover transition-transform duration-300 ${
                                product.stockQuantity === 0
                                  ? "opacity-60 grayscale"
                                  : "group-hover:scale-105"
                              }`}
                              unoptimized
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-muted-foreground/30">
                              <Package className="w-10 h-10" />
                            </div>
                          )}

                          {/* Out of Stock Overlay */}
                          {product.stockQuantity === 0 && (
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                              <span className="bg-red-600 text-white text-sm font-bold px-4 py-2 rounded-md">
                                OUT OF STOCK
                              </span>
                            </div>
                          )}

                          {/* Stock Badge (low stock) */}
                          {product.stockQuantity > 0 &&
                            product.stockQuantity <= 10 && (
                              <div className="absolute top-2 left-2">
                                <span className="text-xs font-semibold px-2 py-1 rounded-md shadow-sm bg-yellow-500/10 text-yellow-600 border border-yellow-500/20">
                                  Only {product.stockQuantity} left
                                </span>
                              </div>
                            )}

                          {/* Category Badge */}
                          <div className="absolute top-2 right-2">
                            <span className="bg-background/90 text-foreground text-xs font-medium px-2 py-1 rounded-md shadow-sm border border-border">
                              {product.category}
                            </span>
                          </div>
                        </div>

                        {/* Product Info */}
                        <div className="p-4">
                          <h3 className="font-semibold text-foreground mb-2 line-clamp-2 min-h-12 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                            {product.title}
                          </h3>

                          <div className="flex justify-between items-end mt-2">
                            <div>
                              <p
                                className={`text-lg font-bold ${
                                  product.stockQuantity === 0
                                    ? "text-muted-foreground/50"
                                    : "text-emerald-600 dark:text-emerald-400"
                                }`}
                              >
                                {product.price.currency === "BDT" ? "৳" : "$"}
                                {product.price.amount.toLocaleString()}
                              </p>
                              {product.location && (
                                <div className="flex items-center text-xs text-muted-foreground mt-1">
                                  <MapPin className="w-3 h-3 mr-1" />
                                  {product.location.district}
                                </div>
                              )}
                            </div>

                            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full group-hover:bg-emerald-500/20 transition-colors">
                              View →
                            </span>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Portfolio Tab */}
        {activeTab === "portfolio" && (
          <>
            {/* Work Gallery */}
            <section className="py-10">
              <div className="container mx-auto px-4">
                <WorkGallery
                  portfolioSlug={slug}
                  initialWorks={recentWorks}
                  lang={lang}
                  isOwner={isOwner}
                />
              </div>
            </section>

            {/* Reviews Section */}
            <section className="py-10 bg-background border-t border-border">
              <div className="container mx-auto px-4">
                <ReviewsSection
                  portfolioSlug={slug}
                  artisanId={portfolio.artisan}
                  averageRating={portfolio.averageRating ?? 0}
                  reviewCount={portfolio.reviewCount ?? 0}
                  lang={lang}
                />
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
