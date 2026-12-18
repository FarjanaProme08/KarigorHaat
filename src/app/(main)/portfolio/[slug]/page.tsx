// app/portfolio/[slug]/page.tsx
import { Metadata } from "next";
import { notFound } from "next/navigation";
import PortfolioHeader from "@/components/portfolio/PortfolioHeader";
import WorkGallery from "@/components/portfolio/WorkGallery";
import ReviewsSection from "@/components/portfolio/ReviewsSection";
import { dbConnect } from "@/lib/db";
import { PortfolioModel as Portfolio } from "@/model/Portfolio";
import { PortfolioWork } from "@/model/PortfolioWork";
import { UserModel } from "@/model/User";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}

async function getPortfolioData(slug: string) {
  console.log(`[Portfolio Page] Fetching portfolio data for slug: "${slug}"`);

  try {
    await dbConnect();
    console.log(`[Portfolio Page] Database connected successfully`);

    const portfolio = await Portfolio.findOne({ slug, isPublic: true }).lean();
    console.log(
      `[Portfolio Page] Portfolio query result:`,
      portfolio ? "Found" : "Not found"
    );

    if (!portfolio) {
      // Check if portfolio exists but is not public
      const privatePortfolio = await Portfolio.findOne({ slug }).lean();
      if (privatePortfolio) {
        console.log(
          `[Portfolio Page] Portfolio exists but isPublic=${privatePortfolio.isPublic}`
        );
      } else {
        console.log(`[Portfolio Page] No portfolio found with slug: "${slug}"`);
      }
      return null;
    }

    console.log(
      `[Portfolio Page] Fetching artisan and works for portfolio ID:`,
      portfolio._id
    );

    const [artisan, recentWorks] = await Promise.all([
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
    ]);

    console.log(`[Portfolio Page] Artisan found:`, artisan ? "Yes" : "No");
    console.log(`[Portfolio Page] Works found:`, recentWorks.length);

    return {
      portfolio: JSON.parse(JSON.stringify(portfolio)),
      artisan: JSON.parse(JSON.stringify(artisan)),
      recentWorks: JSON.parse(JSON.stringify(recentWorks)),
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

  const { portfolio, artisan, recentWorks } = data;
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

      {/* Reviews Section */}
      <section className="py-12 bg-background border-t border-border">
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
            url: `${process.env.NEXT_PUBLIC_SITE_URL}/portfolio/${slug}`,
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
