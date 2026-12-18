// app/(main)/[slug]/page.tsx
import { Metadata } from "next";
import { notFound } from "next/navigation";
import PortfolioHeader from "@/components/portfolio/PortfolioHeader";
import ArtisanProfileTabs from "@/components/portfolio/ArtisanProfileTabs";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { ProductModel } from "@/model/Product";
import { UserModel } from "@/model/User";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import ArtisanViewTracker from "@/components/tracking/ArtisanViewTracker";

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
    console.error(`[Artisan Page] Error fetching data:`, error);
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
      title: "Artisan Not Found",
    };
  }

  const { portfolio, artisan } = data;
  const artisanName = `${artisan.firstName} ${artisan.lastName}`;
  const displayName = artisan.artisanMetadata?.displayName || artisanName;
  const title =
    portfolio.metaTitle || `${displayName} - Artisan Portfolio & Products`;
  const description =
    portfolio.metaDescription ||
    portfolio.bio?.en ||
    `Browse products and portfolio of ${displayName}, showcasing their craftsmanship and work.`;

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

export default async function ArtisanPage({ params, searchParams }: PageProps) {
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

  const displayName =
    artisan.artisanMetadata?.displayName ||
    `${artisan.firstName} ${artisan.lastName}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Track VIEW_ARTISAN event */}
      {!isOwner && (
        <ArtisanViewTracker
          artisanId={artisan._id?.toString()}
          artisanName={displayName}
        />
      )}
      {/* Portfolio Header */}
      <PortfolioHeader
        portfolio={portfolio}
        artisan={artisan}
        lang={lang}
        isOwner={isOwner}
      />

      {/* Tabbed Content: Products & Portfolio */}
      <ArtisanProfileTabs
        portfolio={portfolio}
        artisan={artisan}
        recentWorks={recentWorks}
        products={products}
        slug={slug}
        lang={lang}
        isOwner={isOwner}
      />

      {/* Schema.org Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: `${artisan.firstName} ${artisan.lastName}`,
            jobTitle: artisan.artisanMetadata?.headline || "Artisan",
            url: `${process.env.NEXT_PUBLIC_SITE_URL}/${slug}`,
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
