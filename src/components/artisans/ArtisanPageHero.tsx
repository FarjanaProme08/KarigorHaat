"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface HeroSlide {
  title?: string;
  subtitle?: string;
  image?: { url: string; alt?: string };
  link?: string;
  buttonText?: string;
}

interface HeroBlock {
  _id: string;
  type: string;
  config: {
    slides?: HeroSlide[];
  };
}

/**
 * Dynamic hero section for the artisan page.
 * Fetches the HERO_CAROUSEL content block for artisans-page.
 * Falls back to the default static hero if none is configured.
 */
export default function ArtisanPageHero() {
  const [heroBlock, setHeroBlock] = useState<HeroBlock | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    async function fetchHero() {
      try {
        const res = await fetch("/api/content-blocks?page=artisans-page");
        const data = await res.json();
        if (data.success && data.data?.blocks) {
          const hero = data.data.blocks.find(
            (b: any) => b.type === "HERO_CAROUSEL",
          );
          if (hero) setHeroBlock(hero);
        }
      } catch (e) {
        console.error("Failed to fetch artisan hero:", e);
      } finally {
        setLoaded(true);
      }
    }
    fetchHero();
  }, []);

  // Dynamic hero from admin
  if (heroBlock) {
    const slide = heroBlock.config?.slides?.[0];
    if (slide) {
      return (
        <section className="relative overflow-hidden bg-linear-to-br from-emerald-700 via-emerald-600 to-teal-500 text-white">
          {slide.image?.url && (
            <>
              <Image
                src={slide.image.url}
                alt={slide.image.alt || slide.title || ""}
                fill
                className="object-cover opacity-30"
                unoptimized
                priority
              />
              <div className="absolute inset-0 bg-linear-to-r from-emerald-900/80 to-emerald-700/60" />
            </>
          )}
          <div className="relative container mx-auto px-4 py-14 md:py-20">
            <h1 className="text-3xl md:text-5xl font-bold mb-4 leading-tight">
              {slide.title || "Discover Talented Artisans"}
            </h1>
            <p className="text-emerald-100 text-lg max-w-2xl mb-6">
              {slide.subtitle ||
                "Connect with skilled craftspeople and explore their unique portfolios."}
            </p>
            {slide.link && (
              <Link
                href={slide.link}
                className="inline-flex items-center gap-2 bg-white text-emerald-800 px-6 py-3 rounded-full font-medium hover:bg-emerald-50 transition shadow-lg"
              >
                {slide.buttonText || "Explore"}{" "}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </section>
      );
    }
  }

  // Default static hero (shown while loading or if no block exists)
  return (
    <section className="bg-linear-to-br from-emerald-600 via-emerald-500 to-teal-500 text-white">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <h1 className="text-3xl md:text-4xl font-bold mb-3">
          Discover Talented Artisans
        </h1>
        <p className="text-emerald-100 text-lg max-w-2xl">
          Connect with skilled craftspeople and explore their unique portfolios.
          Commission custom pieces that celebrate traditional artistry.
        </p>
      </div>
    </section>
  );
}
