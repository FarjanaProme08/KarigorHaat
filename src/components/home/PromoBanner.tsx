"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { IContentBlock } from "@/model/ContentBlock";

interface PromoBannerProps {
  block: IContentBlock;
}

export default function PromoBanner({ block }: PromoBannerProps) {
  const config = block.config || {};
  const slides = config.slides || [];
  const slide = slides[0]; // Banners typically use the first slide

  if (!slide) return null;

  const bgColor = config.backgroundColor || "#059669";
  const textColor = config.textColor || "#ffffff";
  const layout = config.layoutVariant || "contained";

  const isFullWidth = layout === "full-width";
  const isSplit = layout === "split";

  return (
    <section className={isFullWidth ? "" : "py-8 px-6"}>
      <div
        className={`${isFullWidth ? "w-full" : "max-w-7xl mx-auto rounded-2xl overflow-hidden"} relative`}
        style={{ backgroundColor: bgColor }}
      >
        {isSplit ? (
          <div className="grid md:grid-cols-2">
            {/* Text Side */}
            <div className="p-8 md:p-12 flex flex-col justify-center">
              {slide.title && (
                <h2
                  className="text-3xl md:text-4xl font-bold mb-4"
                  style={{ color: textColor }}
                >
                  {slide.title}
                </h2>
              )}
              {slide.subtitle && (
                <p
                  className="text-lg mb-6 opacity-90"
                  style={{ color: textColor }}
                >
                  {slide.subtitle}
                </p>
              )}
              {slide.link && (
                <Link
                  href={slide.link}
                  className="inline-flex items-center gap-2 bg-white/20 hover:bg-white/30 backdrop-blur-sm px-6 py-3 rounded-full font-medium transition-all w-fit"
                  style={{ color: textColor }}
                >
                  {slide.buttonText || "Learn More"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            {/* Image Side */}
            {slide.image?.url && (
              <div className="relative h-64 md:h-auto">
                <Image
                  src={slide.image.url}
                  alt={slide.title || "Promotion"}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
            )}
          </div>
        ) : (
          <div className="relative">
            {slide.image?.url && (
              <>
                <Image
                  src={slide.image.url}
                  alt={slide.title || "Promotion"}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute inset-0 bg-black/30" />
              </>
            )}
            <div
              className={`relative z-10 py-12 px-8 md:px-16 text-center ${
                isFullWidth ? "" : ""
              }`}
            >
              {slide.title && (
                <h2
                  className="text-2xl md:text-4xl font-bold mb-3"
                  style={{ color: slide.image?.url ? "#ffffff" : textColor }}
                >
                  {slide.title}
                </h2>
              )}
              {slide.subtitle && (
                <p
                  className="text-lg mb-6 opacity-90 max-w-2xl mx-auto"
                  style={{ color: slide.image?.url ? "#ffffff" : textColor }}
                >
                  {slide.subtitle}
                </p>
              )}
              {slide.link && (
                <Link
                  href={slide.link}
                  className="inline-flex items-center gap-2 bg-background text-foreground hover:bg-muted px-6 py-3 rounded-full font-semibold transition-all shadow-lg border border-border"
                >
                  {slide.buttonText || "Learn More"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
