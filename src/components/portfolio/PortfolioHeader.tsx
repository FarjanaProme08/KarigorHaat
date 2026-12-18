// components/portfolio/PortfolioHeader.tsx
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Star,
  Share2,
  Calendar,
  Settings,
  MessageSquarePlus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PortfolioHeaderProps {
  portfolio: any;
  artisan: any;
  lang: "en" | "bn";
  isOwner?: boolean;
}

export default function PortfolioHeader({
  portfolio,
  artisan,
  lang,
  isOwner,
}: PortfolioHeaderProps) {
  const [currentLang, setCurrentLang] = useState<"en" | "bn">(lang);

  const artisanName = `${artisan.firstName} ${artisan.lastName}`;
  const displayName = artisan.artisanMetadata?.displayName || artisanName;
  const bio = portfolio.bio?.[currentLang] || portfolio.bio?.en || "";
  const rating = portfolio.averageRating || 0;
  const reviewCount = portfolio.reviewCount || 0;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${displayName}'s Portfolio`,
          text: bio.substring(0, 100),
          url: window.location.href,
        });
      } catch (err) {
        console.log("Share cancelled");
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert("Link copied to clipboard!");
    }
  };

  return (
    <div className="bg-background border-b border-border">
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row gap-6">
          {/* Avatar */}
          <div className="shrink-0">
            <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden border-4 border-muted">
              {artisan.profile?.avatar?.url ? (
                <Image
                  src={artisan.profile.avatar.url}
                  alt={displayName}
                  width={128}
                  height={128}
                  className="object-cover w-full h-full"
                  unoptimized
                />
              ) : (
                <div className="w-full h-full bg-linear-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold">
                  {artisan.firstName[0]}
                  {artisan.lastName[0]}
                </div>
              )}
            </div>
          </div>

          {/* Info */}
          <div className="grow">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">
                  {displayName}
                </h1>

                {artisan.artisanMetadata?.headline && (
                  <p className="text-lg text-muted-foreground mb-3">
                    {artisan.artisanMetadata.headline}
                  </p>
                )}

                {/* Rating */}
                {reviewCount > 0 && (
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center">
                      <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                      <span className="ml-1 font-semibold text-foreground">
                        {rating.toFixed(1)}
                      </span>
                    </div>
                    <span className="text-muted-foreground">
                      ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                    </span>
                  </div>
                )}

                {/* Categories */}
                {artisan.artisanMetadata?.craftsmanshipCategories && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {artisan.artisanMetadata.craftsmanshipCategories.map(
                      (category: string, index: number) => (
                        <Badge key={index} variant="secondary">
                          {category}
                        </Badge>
                      )
                    )}
                  </div>
                )}

                {/* Experience */}
                {artisan.artisanMetadata?.yearsOfExperience && (
                  <div className="flex items-center gap-2 text-muted-foreground mb-2">
                    <Calendar className="w-4 h-4" />
                    <span>
                      {artisan.artisanMetadata.yearsOfExperience} years of
                      experience
                    </span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2">
                {/* Custom Order CTA - show for all non-owners (buyers) */}
                {!isOwner && (
                  <>
                    <Button
                      asChild
                      className={
                        artisan.artisanMetadata?.isCustomOrderAvailable
                          ? "bg-amber-500 hover:bg-amber-600 text-white"
                          : "bg-emerald-600 hover:bg-emerald-700 text-white"
                      }
                    >
                      <Link
                        href={`/buyer/custom-orders/create?artisanId=${portfolio.artisan}`}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        {artisan.artisanMetadata?.isCustomOrderAvailable
                          ? "Request Custom Order"
                          : "Send Custom Offer"}
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      asChild
                      className="border-emerald-600 text-emerald-600 dark:text-emerald-500 dark:border-emerald-500 hover:bg-emerald-500/10"
                    >
                      <Link
                        href={`/buyer/chat/new?artisan=${portfolio.artisan}`}
                      >
                        <MessageSquarePlus className="w-4 h-4 mr-2" />
                        Chat
                      </Link>
                    </Button>
                  </>
                )}

                {isOwner && (
                  <Button variant="default" size="sm" asChild>
                    <Link href="/portfolio">
                      <Settings className="w-4 h-4 mr-2" />
                      Manage Portfolio
                    </Link>
                  </Button>
                )}


                {/* Share */}
                <Button variant="outline" size="sm" onClick={handleShare}>
                  <Share2 className="w-4 h-4 mr-2" />
                  Share
                </Button>
              </div>
            </div>

            {/* Bio */}
            {bio && (
              <div className="mt-4 prose prose-sm dark:prose-invert max-w-none">
                <p className="text-muted-foreground whitespace-pre-line">{bio}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
