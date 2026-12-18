"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import ProductBrowseCard from "@/components/products/ProductBrowseCard";
import ArtisanCard from "@/components/artisans/ArtisanCard";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import type { IContentBlock } from "@/model/ContentBlock";

interface ContentSectionProps {
  block: IContentBlock & { data?: any[] };
}

export default function ContentSection({ block }: ContentSectionProps) {
  const { title, subtitle, type, config, data } = block;

  if (!data || data.length === 0) return null;

  const isProduct = type === "SECTION_PRODUCTS";
  const viewType = config?.viewType || "GRID";

  return (
    <section className="py-16 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-end justify-between mb-8">
          <div>
            {subtitle && (
              <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-2 uppercase tracking-wide">
                {subtitle}
              </p>
            )}
            <h2 className="text-3xl md:text-4xl font-bold text-foreground leading-tight">
              {title}
            </h2>
          </div>
          <Link
            href={isProduct ? "/products" : "/artisans"}
            className="hidden md:flex items-center gap-2 text-indigo-600 font-medium hover:text-indigo-700 transition"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Content */}
        {viewType === "CAROUSEL" ? (
          <Carousel
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full relative group"
          >
            <CarouselContent className="-ml-4">
              {data.map((item: any, idx) => (
                <CarouselItem
                  key={item._id || idx}
                  className="pl-4 md:basis-1/2 lg:basis-1/3 xl:basis-1/4"
                >
                  <div className="p-1">
                    {isProduct ? (
                      <ProductBrowseCard product={item} />
                    ) : (
                      <ArtisanCard artisan={item} />
                    )}
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="left-0 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0" />
            <CarouselNext className="right-0 opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-0" />
          </Carousel>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {data.map((item: any) => (
              <div key={item._id}>
                {isProduct ? (
                  <ProductBrowseCard product={item} />
                ) : (
                  <ArtisanCard artisan={item} />
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-8 text-center md:hidden">
          <Link
            href={isProduct ? "/products" : "/artisans"}
            className="inline-flex items-center gap-2 text-indigo-600 font-medium hover:text-indigo-700 transition"
          >
            View All <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
