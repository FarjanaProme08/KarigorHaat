// app/[slug]/portfolio/page.tsx
import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import PortfolioHeader from "@/components/portfolio/PortfolioHeader";
import WorkGallery from "@/components/portfolio/WorkGallery";
import ReviewsSection from "@/components/portfolio/ReviewsSection";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { ProductModel } from "@/model/Product";
import { UserModel } from "@/model/User";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { MapPin, Package, ShoppingBag } from "lucide-react";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

async function getPortfolioData(slug: string) {
  try {
    await dbConnect();

    const portfolio = await Portfolio.findOne({ slug, isPublic: true }).lean();

    if (!portfolio) {
      return null;
    }

    const [artisan, recentWorks, products] = await Promise.all([
      UserModel.findById(portfolio.artisan)
        .select("firstName lastName profile.avatar artisanMetadata")
        .lean(),
      PortfolioWork.find({
        portfolio: portfolio._id,
        isPublished: true,
      })
        .sort({ displayOrder: 1, createdAt: -1 })
        .limit(12)
        .lean(),
      ProductModel.find({
        artisan: portfolio.artisan,
        status: "ACTIVE",
        isDeleted: false,
      })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    return {
      portfolio: JSON.parse(JSON.stringify(portfolio)),
      artisan: JSON.parse(JSON.stringify(artisan)),
      recentWorks: JSON.parse(JSON.stringify(recentWorks)),
      products: JSON.parse(JSON.stringify(products)),
    };
  } catch (error) {
    console.error(`[Portfolio Page] Error fetching portfolio data:`, error);
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPortfolioData(slug);

  if (!data) {
    return {
      title: "Portfolio Not Found",
    };
  }

  const { portfolio, artisan } = data;
  const artisanName = `${artisan.firstName} ${artisan.lastName}`;
  const title = portfolio.metaTitle || `${artisanName} - Artisan Portfolio`;
  const description =
    portfolio.metaDescription ||
    portfolio.bio?.en ||
    `View the portfolio of ${artisanName}, showcasing their craftsmanship and work.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "profile",
      images: portfolio.heroImage?.url
        ? [{ url: portfolio.heroImage.url }]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: portfolio.heroImage?.url ? [portfolio.heroImage.url] : [],
    },
  };
}

export default async function PortfolioPage({
  params,
  searchParams,
}: PageProps) {
  const session = await getServerSession(authOptions);
  const { slug } = await params;
  const { lang: langParam } = await searchParams;

  const data = await getPortfolioData(slug);

  if (!data) {
    notFound();
  }

  const { portfolio, artisan, recentWorks, products } = data;
  const lang = (langParam as "en" | "bn") || "en";

  const isOwner = session?.user?.id === portfolio.artisan;

  return (
    <div className="min-h-screen bg-background">
      {/* Portfolio Header */}
      <PortfolioHeader
        portfolio={portfolio}
        artisan={artisan}
        lang={lang}
        isOwner={isOwner}
      />

      {/* Work Gallery */}
      <section className="py-12">
        <div className="container mx-auto px-4">
          <WorkGallery
            portfolioSlug={slug}
            initialWorks={recentWorks}
            lang={lang}
            isOwner={isOwner}
          />
        </div>
      </section>

      {/* Products Section */}
      {products.length > 0 && (
        <section className="py-12 bg-background border-t border-border">
          <div className="container mx-auto px-4">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2.5 bg-emerald-100 rounded-xl">
                <ShoppingBag className="h-6 w-6 text-emerald-600" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Products</h2>
                <p className="text-sm text-gray-500">
                  Browse{" "}
                  {artisan.artisanMetadata?.displayName ||
                    `${artisan.firstName} ${artisan.lastName}`}
                  &apos;s handcrafted products
                </p>
              </div>
              <span className="ml-auto bg-emerald-50 text-emerald-700 text-sm font-semibold px-3 py-1 rounded-full">
                {products.length} {products.length === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product: any) => {
                const coverImage = product.images?.[0];
                return (
                  <Link
                    key={product._id}
                    href={`/products/${product._id}`}
                    className="group block bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-lg hover:border-emerald-200 transition-all duration-300"
                  >
                    {/* Product Image */}
                    <div className="relative h-56 bg-gray-100 overflow-hidden">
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
                        <div className="w-full h-full flex items-center justify-center text-gray-400">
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
                            <span className="text-xs font-semibold px-2 py-1 rounded-md shadow-sm bg-yellow-100 text-yellow-800">
                              Only {product.stockQuantity} left
                            </span>
                          </div>
                        )}

                      {/* Category Badge */}
                      <div className="absolute top-2 right-2">
                        <span className="bg-white/90 text-gray-700 text-xs font-medium px-2 py-1 rounded-md shadow-sm">
                          {product.category}
                        </span>
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2 min-h-12 group-hover:text-emerald-600 transition-colors">
                        {product.title}
                      </h3>

                      <div className="flex justify-between items-end mt-2">
                        <div>
                          <p
                            className={`text-lg font-bold ${
                              product.stockQuantity === 0
                                ? "text-gray-400"
                                : "text-emerald-600"
                            }`}
                          >
                            {product.price.currency === "BDT" ? "৳" : "$"}
                            {product.price.amount.toLocaleString()}
                          </p>
                          {product.location && (
                            <div className="flex items-center text-xs text-gray-500 mt-1">
                              <MapPin className="w-3 h-3 mr-1" />
                              {product.location.district}
                            </div>
                          )}
                        </div>

                        <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full group-hover:bg-emerald-100 transition-colors">
                          View →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Reviews Section */}
      <section className="py-12 bg-muted/30 border-t border-border">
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

      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: `${artisan.firstName} ${artisan.lastName}`,
            jobTitle: artisan.artisanMetadata?.headline || "Artisan",
            url: `${process.env.NEXT_PUBLIC_SITE_URL}/${slug}/portfolio`,
            image: artisan.profile?.avatar?.url,
            aggregateRating:
              portfolio.reviewCount > 0
                ? {
                    "@type": "AggregateRating",
                    ratingValue: portfolio.averageRating,
                    reviewCount: portfolio.reviewCount,
                  }
                : undefined,
          }),
        }}
      />
    </div>
  );
}
