"use client";

import { useState, useEffect } from "react";
import DynamicHero from "@/components/home/DynamicHero";
import ContentSection from "@/components/home/ContentSection";
import CategoryGrid from "@/components/home/CategoryGrid";
import ArtisanStory from "@/components/home/ArtisanStory";
import PromoBanner from "@/components/home/PromoBanner";
import HTMLBlock from "@/components/home/HTMLBlock";
import HomePopup from "@/components/home/HomePopup";
import StaticSections from "@/components/home/StaticSections";
import FairFeeSection from "@/components/home/FairFeeSection";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

interface ContentBlock {
  _id: string;
  identifier: string;
  type: string;
  page: string;
  title: string;
  subtitle?: string;
  isActive: boolean;
  sortOrder: number;
  config: any;
  data?: any;
}

function DefaultHero() {
  return (
    <section className="relative h-screen flex items-center justify-center overflow-hidden mt-0">
      <div className="absolute inset-0 bg-gradient-to-br from-gray-900/70 to-gray-900/50 z-10"></div>
      <img
        src="/cover.jpg"
        alt="Bangladeshi male and female artisans crafting handmade pottery and textiles"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div className="relative z-20 text-center text-white px-6 max-w-4xl">
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight text-white">
          Handcrafted with
          <br />
          heritage, tailored
          <br />
          for you
        </h1>
        <p className="text-lg md:text-xl mb-8 text-slate-200 max-w-2xl mx-auto">
          KarigorHaat connects skilled artisans with buyers for authentic handmade products and custom craft orders
        </p>
        <Link
          href="/products"
          className="bg-linear-to-r from-indigo-600 to-orange-600 px-8 py-3.5 rounded-full text-lg font-medium hover:from-indigo-700 hover:to-orange-700 transition inline-flex items-center gap-2 shadow-lg"
        >
          Explore Marketplace <ArrowRight size={20} />
        </Link>
      </div>
    </section>
  );
}

function BlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case "HERO_CAROUSEL":
      return <DynamicHero block={block as any} />;
    case "SECTION_PRODUCTS":
    case "SECTION_ARTISANS":
      return <ContentSection block={block as any} />;
    case "CATEGORY_GRID":
      return <CategoryGrid block={block as any} />;
    case "ARTISAN_STORY":
      return <ArtisanStory block={block as any} />;
    case "BANNER":
      return <PromoBanner block={block as any} />;
    case "HTML_BLOCK":
      return <HTMLBlock block={block as any} />;
    case "POPUP":
      return <HomePopup block={block as any} />;
    default:
      return null;
  }
}

export default function HomePageClient() {
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBlocks() {
      try {
        const res = await fetch("/api/content-blocks?page=homepage");
        if (!res.ok) return;
        const data = await res.json();
        if (data.success && data.data?.blocks?.length > 0) {
          setBlocks(data.data.blocks);
        }
      } catch (error) {
        console.error("Failed to fetch content blocks:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchBlocks();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        {/* Loading shimmer for below-fold content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-4">
              <div className="h-8 bg-muted rounded-lg w-48 sm:w-64 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
                {[1, 2, 3, 4].map((j) => (
                  <div
                    key={j}
                    className="h-48 md:h-64 bg-muted rounded-xl animate-pulse"
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // If no blocks configured, show the complete static page
  if (blocks.length === 0) {
    return (
    <div className="min-h-screen bg-background text-foreground">
        <DefaultHero />
        <StaticSections />
        <FairFeeSection />
      </div>
    );
  }

  // Separate hero blocks and popup blocks from content blocks
  const heroBlock = blocks.find((b) => b.type === "HERO_CAROUSEL");
  const popupBlock = blocks.find((b) => b.type === "POPUP");
  const contentBlocks = blocks.filter(
    (b) => b.type !== "HERO_CAROUSEL" && b.type !== "POPUP",
  );

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Hero — only show if a HERO_CAROUSEL block exists */}
      {heroBlock && <BlockRenderer block={heroBlock} />}

      {/* Dynamic content blocks */}
      {contentBlocks.map((block) => (
        <BlockRenderer key={block._id} block={block} />
      ))}

      {/* Women's Empowerment & Fair Fee Structure */}
      <FairFeeSection />

      {/* Popup - rendered last */}
      {popupBlock && <BlockRenderer block={popupBlock} />}
    </div>
  );
}
