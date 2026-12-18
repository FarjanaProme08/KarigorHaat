"use client";

import { useState, useEffect } from "react";
import DynamicHero from "@/components/home/DynamicHero";
import ContentSection from "@/components/home/ContentSection";
import CategoryGrid from "@/components/home/CategoryGrid";
import PromoBanner from "@/components/home/PromoBanner";
import HTMLBlock from "@/components/home/HTMLBlock";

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

interface PageContentBlocksProps {
  page: "homepage" | "artisans-page" | "products-page" | "tshirts-page" | "stores-page";
  /** Only render these block types. If omitted, render all except POPUP */
  onlyTypes?: string[];
}

/**
 * Shared client component that fetches and renders dynamic content blocks
 * for a given page (artisans-page or products-page).
 * Renders hero, featured sections, banners, etc. based on admin config.
 */
export default function PageContentBlocks({
  page,
  onlyTypes,
}: PageContentBlocksProps) {
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);

  useEffect(() => {
    async function fetchBlocks() {
      try {
        const res = await fetch(`/api/content-blocks?page=${page}`);
        const data = await res.json();
        if (data.success && data.data?.blocks?.length > 0) {
          setBlocks(data.data.blocks);
        }
      } catch (error) {
        console.error("Failed to fetch content blocks:", error);
      }
    }
    fetchBlocks();
  }, [page]);

  if (blocks.length === 0) return null;

  const filteredBlocks = onlyTypes
    ? blocks.filter((b) => onlyTypes.includes(b.type))
    : blocks.filter((b) => b.type !== "POPUP");

  return (
    <>
      {filteredBlocks.map((block) => {
        switch (block.type) {
          case "HERO_CAROUSEL":
            return <DynamicHero key={block._id} block={block as any} />;
          case "SECTION_PRODUCTS":
          case "SECTION_ARTISANS":
            return <ContentSection key={block._id} block={block as any} />;
          case "CATEGORY_GRID":
            return <CategoryGrid key={block._id} block={block as any} />;
          case "BANNER":
            return <PromoBanner key={block._id} block={block as any} />;
          case "HTML_BLOCK":
            return <HTMLBlock key={block._id} block={block as any} />;
          default:
            return null;
        }
      })}
    </>
  );
}
