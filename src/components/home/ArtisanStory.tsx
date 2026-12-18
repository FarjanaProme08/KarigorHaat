"use client";

import Image from "next/image";
import Link from "next/link";
import { Quote } from "lucide-react";
import type { IContentBlock } from "@/model/ContentBlock";

interface ArtisanStoryProps {
  block: IContentBlock & { data?: any };
}

export default function ArtisanStory({ block }: ArtisanStoryProps) {
  const config = block.config || {};
  const storyData = block.data;

  if (!storyData) return null;

  const artisan = storyData.artisan;
  const portfolio = storyData.portfolio;

  const displayName =
    artisan?.artisanMetadata?.displayName ||
    `${artisan?.firstName || ""} ${artisan?.lastName || ""}`.trim();

  const headline = artisan?.artisanMetadata?.headline || "";
  const avatar = artisan?.profile?.avatar;
  const heroImage = portfolio?.heroImage || config.storyImage;

  return (
    <section className="py-20 px-6 bg-linear-to-br from-amber-500/5 via-orange-500/5 to-yellow-500/5 dark:from-amber-900/10 dark:via-orange-900/10 dark:to-yellow-900/10">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          {block.subtitle && (
            <p className="text-amber-600 font-medium mb-2 uppercase tracking-wide">
              {block.subtitle}
            </p>
          )}
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            {block.title}
          </h2>
        </div>

        {/* Story Content */}
        <div className="grid md:grid-cols-2 gap-12 items-center">
          {/* Image Side */}
          <div className="relative">
            <div className="relative h-[450px] rounded-3xl overflow-hidden shadow-2xl">
              {heroImage?.url ? (
                <Image
                  src={heroImage.url}
                  alt={displayName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-amber-200 to-orange-300 flex items-center justify-center">
                  <span className="text-6xl">🎨</span>
                </div>
              )}
            </div>
            {/* Floating avatar */}
            <div className="absolute -bottom-6 left-8 flex items-center gap-3 bg-card rounded-2xl shadow-lg p-3 pr-6 border border-border">
              <div className="w-14 h-14 rounded-full overflow-hidden bg-muted flex-shrink-0">
                {avatar?.url ? (
                  <Image
                    src={avatar.url}
                    alt={displayName}
                    width={56}
                    height={56}
                    className="object-cover w-full h-full"
                    unoptimized
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white text-lg font-bold">
                    {artisan?.firstName?.[0]}
                    {artisan?.lastName?.[0]}
                  </div>
                )}
              </div>
              <div>
                <p className="font-semibold text-foreground">{displayName}</p>
                {headline && (
                  <p className="text-sm text-muted-foreground">{headline}</p>
                )}
              </div>
            </div>
          </div>

          {/* Story Side */}
          <div className="space-y-6">
            {config.quote && (
              <div className="relative">
                <Quote className="h-10 w-10 text-amber-300 mb-2" />
                <blockquote className="text-2xl font-medium text-foreground leading-relaxed italic opacity-90">
                  &ldquo;{config.quote}&rdquo;
                </blockquote>
              </div>
            )}

            {config.storyText && (
              <p className="text-muted-foreground text-lg leading-relaxed">
                {config.storyText}
              </p>
            )}

            {artisan?.artisanMetadata?.craftsmanshipCategories?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {artisan.artisanMetadata.craftsmanshipCategories.map(
                  (cat: string, idx: number) => (
                    <span
                      key={idx}
                      className="px-3 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-full text-sm font-medium border border-amber-500/20"
                    >
                      {cat}
                    </span>
                  ),
                )}
              </div>
            )}

            {portfolio?.slug && (
              <Link
                href={`/${portfolio.slug}`}
                className="inline-flex items-center gap-2 bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-full font-medium transition-colors shadow-lg hover:shadow-amber-600/25"
              >
                View Portfolio →
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
