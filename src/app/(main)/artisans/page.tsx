import { Metadata } from "next";
import { Suspense } from "react";
import ArtisanCard from "@/components/artisans/ArtisanCard";
import ArtisanFilters from "@/components/artisans/ArtisanFilters";
import { ChevronLeft, ChevronRight, Users } from "lucide-react";
import Link from "next/link";
import { dbConnect } from "@/lib/db";
import { PortfolioModel } from "@/model/Portfolio";
import { UserModel } from "@/model/User";
import { resolveArtisanCover } from "@/lib/media";
import PageContentBlocks from "@/components/home/PageContentBlocks";

export const metadata: Metadata = {
  title: "Discover Artisans | KarigorHaat",
  description:
    "Explore talented artisans on KarigorHaat showcasing traditional craftsmanship. Find the perfect artisan for your custom orders.",
};

// Force dynamic rendering to ensure fresh data
export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    search?: string;
    category?: string;
    subcategory?: string;
    division?: string;
    district?: string;
    customOrderOnly?: string;
    sort?: string;
    page?: string;
  }>;
}

async function getArtisans(searchParams: Record<string, string | undefined>) {
  try {
    // Direct database call - fixes Vercel SSR issue where self-referencing fetch fails
    await dbConnect();

    const search = searchParams.search?.trim() || "";
    const category = searchParams.category?.trim() || "";
    const subcategory = searchParams.subcategory?.trim() || "";
    const division = searchParams.division?.trim() || "";
    const district = searchParams.district?.trim() || "";
    const customOrderOnly = searchParams.customOrderOnly === "true";
    const sort = searchParams.sort || "rating";
    const page = Math.max(1, parseInt(searchParams.page || "1", 10) || 1);
    const limit = 12;
    const skip = (page - 1) * limit;

    const pipeline: any[] = [
      { $match: { isPublic: true } },
      {
        $lookup: {
          from: "users",
          localField: "artisan",
          foreignField: "_id",
          as: "artisanData",
        },
      },
      { $unwind: "$artisanData" },
      {
        $match: {
          "artisanData.status": "ACTIVE",
          "artisanData.roles": { $in: ["ARTISAN"] },
        },
      },
    ];

    if (search) {
      const searchRegex = new RegExp(search, "i");
      pipeline.push({
        $match: {
          $or: [
            { "artisanData.firstName": searchRegex },
            { "artisanData.lastName": searchRegex },
            { "artisanData.artisanMetadata.displayName": searchRegex },
            { "artisanData.artisanMetadata.headline": searchRegex },
            { skills: searchRegex },
          ],
        },
      });
    }

    if (category) {
      pipeline.push({
        $match: {
          "artisanData.artisanMetadata.craftsmanshipCategories": category,
        },
      });
    }

    if (subcategory) {
      pipeline.push({
        $match: {
          "artisanData.artisanMetadata.craftsmanshipSubCategories": subcategory,
        },
      });
    }

    // BD Geo: filter by district (primary address)
    if (district) {
      pipeline.push({
        $match: { "artisanData.profile.primaryAddress.district": district },
      });
    } else if (division) {
      // If only division provided, filter by districts in that division
      // We do a regex match on division name stored in the address
      pipeline.push({
        $match: {
          "artisanData.profile.primaryAddress.division": new RegExp(division, "i"),
        },
      });
    }

    if (customOrderOnly) {
      pipeline.push({
        $match: { "artisanData.artisanMetadata.isCustomOrderAvailable": true },
      });
    }

    const countResult = await PortfolioModel.aggregate([
      ...pipeline,
      { $count: "total" },
    ]);
    const total = countResult[0]?.total || 0;

    const sortStage: any =
      sort === "reviews"
        ? { reviewCount: -1 }
        : sort === "experience"
          ? { "artisanData.artisanMetadata.yearsOfExperience": -1 }
          : sort === "newest"
            ? { createdAt: -1 }
            : { averageRating: -1, reviewCount: -1 };

    pipeline.push(
      { $sort: sortStage },
      {
        $project: {
          _id: 1,
          artisanId: "$artisanData._id",
          slug: 1,
          heroImage: 1,
          averageRating: 1,
          reviewCount: 1,
          skills: 1,
          displayName: {
            $ifNull: [
              "$artisanData.artisanMetadata.displayName",
              {
                $concat: [
                  "$artisanData.firstName",
                  " ",
                  "$artisanData.lastName",
                ],
              },
            ],
          },
          firstName: "$artisanData.firstName",
          lastName: "$artisanData.lastName",
          headline: "$artisanData.artisanMetadata.headline",
          avatar: "$artisanData.profile.avatar",
          categories: {
            $ifNull: [
              "$artisanData.artisanMetadata.craftsmanshipCategories",
              [],
            ],
          },
          yearsOfExperience: "$artisanData.artisanMetadata.yearsOfExperience",
          isCustomOrderAvailable: {
            $ifNull: [
              "$artisanData.artisanMetadata.isCustomOrderAvailable",
              false,
            ],
          },
        },
      },
    );

    const portfolioArtisans = await PortfolioModel.aggregate(pipeline);
    const seenArtisanIds = new Set(
      portfolioArtisans.map((a) => a.artisanId?.toString()).filter(Boolean),
    );

    // Also include active ARTISAN users that don't yet have a Portfolio document
    const userFilter: any = {
      roles: { $in: ["ARTISAN"] },
      status: "ACTIVE",
      _id: { $nin: Array.from(seenArtisanIds) },
    };
    if (search) {
      const searchRegex = new RegExp(search, "i");
      userFilter.$or = [
        { firstName: searchRegex },
        { lastName: searchRegex },
        { "artisanMetadata.displayName": searchRegex },
        { "artisanMetadata.headline": searchRegex },
        { "artisanMetadata.craftsmanshipCategories": searchRegex },
      ];
    }
    if (category) {
      userFilter["artisanMetadata.craftsmanshipCategories"] = category;
    }
    if (district) {
      userFilter["profile.primaryAddress.district"] = district;
    }
    if (customOrderOnly) {
      userFilter["artisanMetadata.isCustomOrderAvailable"] = true;
    }

    const extraUsers = await UserModel.find(userFilter)
      .select("firstName lastName artisanMetadata profile.avatar")
      .lean();

    const mappedExtra = extraUsers.map((u: any, idx: number) => {
      const cats: string[] = u.artisanMetadata?.craftsmanshipCategories || [];
      return {
        _id: u._id.toString(),
        artisanUserId: u._id.toString(),
        slug: "",
        displayName:
          u.artisanMetadata?.displayName ||
          `${u.firstName || ""} ${u.lastName || ""}`.trim(),
        firstName: u.firstName || "",
        lastName: u.lastName || "",
        headline: u.artisanMetadata?.headline || cats[0] || "Bangladeshi Artisan",
        avatar: u.profile?.avatar,
        categories: cats,
        yearsOfExperience: u.artisanMetadata?.yearsOfExperience,
        isCustomOrderAvailable: Boolean(u.artisanMetadata?.isCustomOrderAvailable),
        averageRating: u.artisanMetadata?.averageRating || 0,
        reviewCount: u.artisanMetadata?.reviewCount || 0,
        heroImage: {
          url: resolveArtisanCover(
            null,
            cats[0],
            `${u.firstName} ${u.lastName} ${u.artisanMetadata?.displayName || ""}`,
            portfolioArtisans.length + idx,
          ),
          alt: `${u.firstName} ${u.lastName}`,
        },
      };
    });

    const mergedAll = [
      ...portfolioArtisans.map((a, idx) => ({
        _id: a._id.toString(),
        artisanUserId: a.artisanId?.toString(),
        slug: a.slug,
        displayName: a.displayName,
        firstName: a.firstName,
        lastName: a.lastName,
        headline: a.headline,
        avatar: a.avatar,
        categories: a.categories,
        yearsOfExperience: a.yearsOfExperience,
        isCustomOrderAvailable: a.isCustomOrderAvailable,
        averageRating: a.averageRating || 0,
        reviewCount: a.reviewCount || 0,
        heroImage: {
          url: resolveArtisanCover(
            a.heroImage?.url,
            a.categories?.[0],
            `${a.firstName} ${a.lastName} ${a.displayName}`,
            idx,
          ),
          alt: a.heroImage?.alt || a.displayName,
        },
      })),
      ...mappedExtra,
    ];

    const mergedTotal = mergedAll.length;
    const pagedArtisans = mergedAll.slice(skip, skip + limit);

    const categoriesResult = await UserModel.aggregate([
      { $match: { roles: { $in: ["ARTISAN"] }, status: "ACTIVE" } },
      { $unwind: "$artisanMetadata.craftsmanshipCategories" },
      { $group: { _id: "$artisanMetadata.craftsmanshipCategories" } },
      { $sort: { _id: 1 } },
    ]);

    return {
      artisans: pagedArtisans,
      pagination: {
        page,
        limit,
        total: mergedTotal,
        totalPages: Math.ceil(mergedTotal / limit),
      },
      filters: {
        categories: categoriesResult.map((c) => c._id).filter(Boolean),
      },
    };
  } catch (error) {
    console.error("Error fetching artisans:", error);
    return {
      artisans: [],
      pagination: { page: 1, limit: 12, total: 0, totalPages: 0 },
      filters: { categories: [] },
    };
  }
}

function Pagination({
  currentPage,
  totalPages,
  searchParams,
}: {
  currentPage: number;
  totalPages: number;
  searchParams: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  const createPageUrl = (page: number) => {
    const params = new URLSearchParams();
    Object.entries(searchParams).forEach(([key, value]) => {
      if (value && key !== "page") params.set(key, value);
    });
    params.set("page", page.toString());
    return `/artisans?${params.toString()}`;
  };

  const pages: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    if (currentPage <= 3) {
      pages.push(1, 2, 3, 4, "...", totalPages);
    } else if (currentPage >= totalPages - 2) {
      pages.push(
        1,
        "...",
        totalPages - 3,
        totalPages - 2,
        totalPages - 1,
        totalPages,
      );
    } else {
      pages.push(
        1,
        "...",
        currentPage - 1,
        currentPage,
        currentPage + 1,
        "...",
        totalPages,
      );
    }
  }

  return (
    <nav
      className="flex items-center justify-center gap-1 mt-10"
      aria-label="Pagination"
    >
      {currentPage > 1 && (
        <Link
          href={createPageUrl(currentPage - 1)}
          className="p-2.5 rounded-xl text-muted-foreground hover:bg-card hover:shadow-xs transition-all border border-transparent hover:border-border"
          aria-label="Previous page"
        >
          <ChevronLeft className="h-5 w-5" />
        </Link>
      )}

      {pages.map((page, idx) =>
        page === "..." ? (
          <span key={`ellipsis-${idx}`} className="px-3 py-2 text-muted-foreground/50">
            ...
          </span>
        ) : (
          <Link
            key={page}
            href={createPageUrl(page)}
            className={`w-10 h-10 flex items-center justify-center rounded-xl font-medium transition-all ${
              page === currentPage
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                : "text-muted-foreground hover:bg-muted hover:shadow-xs border border-transparent hover:border-border"
            }`}
            aria-current={page === currentPage ? "page" : undefined}
          >
            {page}
          </Link>
        ),
      )}

      {currentPage < totalPages && (
        <Link
          href={createPageUrl(currentPage + 1)}
          className="p-2.5 rounded-xl text-muted-foreground hover:bg-card hover:shadow-xs transition-all border border-transparent hover:border-border"
          aria-label="Next page"
        >
          <ChevronRight className="h-5 w-5" />
        </Link>
      )}
    </nav>
  );
}

// Skeleton for artisan cards
function ArtisanSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="bg-card rounded-2xl overflow-hidden shadow-sm border border-border animate-pulse"
        >
          <div className="aspect-[4/3] bg-muted/50" />
          <div className="p-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-muted/50" />
              <div className="space-y-1.5 flex-1">
                <div className="h-4 bg-muted/50 rounded w-2/3" />
                <div className="h-3 bg-muted/30 rounded w-1/2" />
              </div>
            </div>
            <div className="flex gap-1">
              <div className="h-5 w-16 bg-muted/50 rounded-full" />
              <div className="h-5 w-20 bg-muted/30 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function ArtisansGrid({ artisans }: { artisans: any[] }) {
  if (artisans.length === 0) {
    return (
      <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-xs">
        <Users className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">
          No artisans found
        </h3>
        <p className="text-muted-foreground">
          Try adjusting your search or filters to find what you&apos;re looking
          for.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {artisans.map((artisan, idx) => (
        <ArtisanCard key={artisan._id} artisan={artisan} index={idx} />
      ))}
    </div>
  );
}

export default async function ArtisansPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const data = await getArtisans(params);

  return (
    <div className="min-h-screen bg-background">
      {/* Dynamic Content Blocks from Admin */}
      <PageContentBlocks page="artisans-page" />

      {/* Filters & Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <Suspense
          fallback={
            <div className="h-14 bg-muted animate-pulse rounded-xl border border-border" />
          }
        >
          <ArtisanFilters
            categories={data.filters.categories}
            totalResults={data.pagination.total}
          />
        </Suspense>

        {/* Active filter chips */}
        {(params.category || params.customOrderOnly || params.search) && (
          <div className="flex flex-wrap gap-2 mt-4">
            {params.search && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-full text-sm font-medium border border-indigo-500/20">
                Search: &quot;{params.search}&quot;
              </span>
            )}
            {params.category && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-full text-sm font-medium border border-purple-500/20">
                {params.category}
              </span>
            )}
            {params.customOrderOnly === "true" && (
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-full text-sm font-medium border border-orange-500/20">
                Custom Orders
              </span>
            )}
          </div>
        )}

        <div className="mt-6">
          <ArtisansGrid artisans={data.artisans} />
        </div>

        <Pagination
          currentPage={data.pagination.page}
          totalPages={data.pagination.totalPages}
          searchParams={params}
        />
      </section>
    </div>
  );
}
