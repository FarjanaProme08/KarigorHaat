"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { IContentBlock, CarouselSlide } from "@/model/ContentBlock";
import { cn } from "@/lib/utils";

interface DynamicHeroProps {
  block: IContentBlock;
}

export default function DynamicHero({ block }: DynamicHeroProps) {
  const slides = block.config?.slides || [];
  const [current, setCurrent] = useState(0);

  const next = useCallback(() => {
    setCurrent((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const prev = useCallback(() => {
    setCurrent((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (slides.length <= 1) return;
    const interval = setInterval(next, 5000);
    return () => clearInterval(interval);
  }, [next, slides.length]);

  if (!slides.length) return null;

  return (
    <section className="relative w-full h-[600px] md:h-[calc(100vh-80px)] overflow-hidden bg-gray-900 group">
      {/* Slides */}
      {slides.map((slide, index) => (
        <div
          key={index}
          className={cn(
            "absolute inset-0 transition-opacity duration-1000 ease-in-out",
            index === current ? "opacity-100 z-10" : "opacity-0 z-0",
          )}
        >
          {slide.image?.url && (
            <>
              <Image
                src={slide.image.url}
                alt={slide.title || "Hero Image"}
                fill
                priority={index === 0}
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-black/40" />
            </>
          )}

          <div className="absolute inset-0 flex items-center justify-center text-center px-4">
            <div className="max-w-4xl space-y-6 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-200">
              {slide.title && (
                <h1 className="text-4xl md:text-6xl lg:text-7xl font-bold text-white leading-tight drop-shadow-lg">
                  {slide.title}
                </h1>
              )}
              {slide.subtitle && (
                <p className="text-lg md:text-xl lg:text-2xl text-slate-200 max-w-2xl mx-auto drop-shadow-md">
                  {slide.subtitle}
                </p>
              )}

              {slide.link && (
                <div className="pt-4">
                  <Link href={slide.link}>
                    <Button
                      size="lg"
                      className="bg-emerald-500 hover:bg-emerald-600 text-white rounded-full text-lg px-8 py-6 h-auto shadow-lg hover:shadow-emerald-500/25 transition-all transform hover:scale-105"
                    >
                      {slide.buttonText || "Explore Now"}
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}

      {/* Controls */}
      {slides.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100"
          >
            <ChevronLeft className="h-8 w-8" />
          </button>
          <button
            onClick={next}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white backdrop-blur-sm transition-opacity opacity-0 group-hover:opacity-100"
          >
            <ChevronRight className="h-8 w-8" />
          </button>

          {/* Indicators */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrent(idx)}
                className={cn(
                  "w-2.5 h-2.5 rounded-full transition-all",
                  idx === current
                    ? "bg-white w-8"
                    : "bg-white/50 hover:bg-white/75",
                )}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
