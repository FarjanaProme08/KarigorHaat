"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Star, Clock, Sparkles, MessageSquare, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useSession } from "next-auth/react";
import { ARTISAN_COVER_LIST, resolveArtisanCover } from "@/lib/media";

interface ArtisanCardProps {
  index?: number;
  artisan: {
    _id: string;
    slug: string;
    displayName: string;
    firstName: string;
    lastName: string;
    headline?: string;
    avatar?: { url: string; alt?: string };
    categories: string[];
    yearsOfExperience?: number;
    isCustomOrderAvailable: boolean;
    averageRating: number;
    reviewCount: number;
    heroImage?: { url: string; alt?: string };
    artisanUserId?: string;
  };
}

export default function ArtisanCard({ artisan, index = 0 }: ArtisanCardProps) {
  const initials = `${artisan.firstName?.[0] || "A"}${artisan.lastName?.[0] || ""}`;
  const cardHref = artisan.slug
    ? `/${artisan.slug}`
    : `/products?artisanId=${artisan.artisanUserId || artisan._id}`;
  const resolvedCover = resolveArtisanCover(
    artisan.heroImage?.url,
    artisan.categories?.[0],
    `${artisan.firstName || ""} ${artisan.lastName || ""} ${artisan.displayName || ""} ${artisan.headline || ""}`,
    index,
  );
  const [coverSrc, setCoverSrc] = useState(resolvedCover);

  return (
    <Link
      href={cardHref}
      className="group block bg-card rounded-xl border border-border overflow-hidden shadow-sm hover:shadow-lg hover:border-indigo-500/50 dark:hover:border-indigo-400/50 transition-all duration-300"
    >
      {/* Hero Image */}
      <div className="relative h-32 bg-linear-to-br from-indigo-500/20 to-orange-500/20 overflow-hidden">
        <Image
          src={coverSrc}
          alt={artisan.heroImage?.alt || `${artisan.displayName}'s shop cover`}
          fill
          onError={() =>
            setCoverSrc(ARTISAN_COVER_LIST[index % ARTISAN_COVER_LIST.length])
          }
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          unoptimized
        />

        {/* Custom Order Badge */}
        {artisan.isCustomOrderAvailable && (
          <div className="absolute top-3 right-3">
            <Badge className="bg-amber-500 dark:bg-amber-600 hover:bg-amber-600 dark:hover:bg-amber-500 text-white shadow-md border-none">
              <Sparkles className="h-3 w-3 mr-1" />
              Custom Orders
            </Badge>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Avatar + Name */}
        <div className="flex items-start gap-3 -mt-10 relative">
          <div className="flex-shrink-0 w-16 h-16 rounded-full border-4 border-background shadow-md overflow-hidden bg-background">
            {artisan.avatar?.url ? (
              <Image
                src={artisan.avatar.url}
                alt={artisan.displayName}
                width={64}
                height={64}
                className="object-cover w-full h-full"
                unoptimized
              />
            ) : (
              <div className="w-full h-full bg-linear-to-br from-indigo-600 to-orange-700 flex items-center justify-center text-white text-lg font-bold">
                {initials}
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="mt-3">
          <h3 className="font-semibold text-foreground text-lg group-hover:text-indigo-600 dark:group-hover:text-indigo-500 transition-colors">
            {artisan.displayName}
          </h3>

          {artisan.headline && (
            <p className="text-sm text-muted-foreground mt-0.5 line-clamp-1">
              {artisan.headline}
            </p>
          )}

          {/* Rating & Experience */}
          <div className="flex items-center gap-4 mt-3 text-sm">
            {artisan.reviewCount > 0 ? (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span className="font-medium text-foreground">
                  {artisan.averageRating.toFixed(1)}
                </span>
                <span className="text-muted-foreground">({artisan.reviewCount})</span>
              </div>
            ) : (
              <span className="text-muted-foreground/50 text-xs">No reviews yet</span>
            )}

            {artisan.yearsOfExperience != null &&
              artisan.yearsOfExperience > 0 && (
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3.5 w-3.5" />
                  <span>{artisan.yearsOfExperience}+ yrs</span>
                </div>
              )}
          </div>

          {/* Categories */}
          {artisan.categories.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {artisan.categories.slice(0, 3).map((cat, idx) => (
                <Badge
                  key={idx}
                  variant="secondary"
                  className="text-xs bg-muted text-muted-foreground hover:bg-muted"
                >
                  {cat}
                </Badge>
              ))}
              {artisan.categories.length > 3 && (
                <Badge
                  variant="secondary"
                  className="text-xs bg-muted text-muted-foreground/70"
                >
                  +{artisan.categories.length - 3}
                </Badge>
              )}
            </div>
          )}
        </div>

        {/* Send Custom Order Button - Show for buyers only */}
        {artisan.isCustomOrderAvailable && (
          <div className="relative z-10 mt-3">
            <SendCustomOrderButton artisanId={artisan._id} />
          </div>
        )}

        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between group/link">
          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-500 group-hover/link:underline transition-all">
            View Artisan Profile & Products
          </span>
          <ArrowRight className="w-4 h-4 text-indigo-600 dark:text-indigo-500 group-hover/link:translate-x-1 transition-transform" />
        </div>
      </div>
    </Link>
  );
}

// Separate client component for the button
function SendCustomOrderButton({ artisanId }: { artisanId: string }) {
  const { data: session } = useSession();

  // Only show for logged-in buyers
  if (!session || session.user?.role !== "BUYER") {
    return null;
  }

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent link navigation
    window.location.href = `/buyer/custom-orders/create?artisanId=${artisanId}`;
  };

  return (
    <button
      onClick={handleClick}
      className="w-full px-4 py-2 bg-linear-to-r from-indigo-600 to-orange-600 dark:from-indigo-500 dark:to-orange-500 hover:from-indigo-700 hover:to-orange-700 dark:hover:from-indigo-600 dark:hover:to-orange-600 text-white font-medium rounded-lg transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
    >
      <MessageSquare className="h-4 w-4" />
      Send Custom Order
    </button>
  );
}
