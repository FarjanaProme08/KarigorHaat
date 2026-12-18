"use client";

import Link from "next/link";
import Image from "next/image";
import type { IContentBlock } from "@/model/ContentBlock";

interface CategoryGridProps {
  block: IContentBlock & { data?: any };
}

export default function CategoryGrid({ block }: CategoryGridProps) {
  const categories = block.config?.categories || [];
  const columns = block.config?.columns || 4;

  if (categories.length === 0) return null;

  return (
    <section className="py-16 px-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          {block.subtitle && (
            <p className="text-indigo-600 dark:text-indigo-400 font-medium mb-2 uppercase tracking-wide">
              {block.subtitle}
            </p>
          )}
          <h2 className="text-3xl md:text-4xl font-bold text-foreground">
            {block.title}
          </h2>
        </div>

        {/* Grid */}
        <div
          className="grid gap-6"
          style={{
            gridTemplateColumns: `repeat(${Math.min(columns, 6)}, minmax(0, 1fr))`,
          }}
        >
          {categories.map((cat: any, idx: number) => (
            <Link
              key={idx}
              href={`/products?category=${encodeURIComponent(cat.slug || cat.name)}`}
              className="group relative rounded-2xl overflow-hidden aspect-square bg-linear-to-br from-indigo-500/5 to-orange-500/5 dark:from-indigo-500/10 dark:to-orange-500/10 border border-border hover:shadow-xl hover:border-indigo-500/30 transition-all duration-300"
            >
              {cat.image?.url ? (
                <>
                  <Image
                    src={cat.image.url}
                    alt={cat.name}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    unoptimized
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                </>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center">
                  {cat.icon && (
                    <span className="text-5xl group-hover:scale-110 transition-transform duration-300">
                      {cat.icon}
                    </span>
                  )}
                </div>
              )}
              <div
                className={`absolute bottom-0 left-0 right-0 p-4 ${cat.image?.url ? "text-white" : "text-foreground"}`}
              >
                <h3 className="font-bold text-lg">{cat.name}</h3>
                {cat.description && (
                  <p
                    className={`text-sm mt-1 line-clamp-2 ${cat.image?.url ? "text-slate-200" : "text-muted-foreground"}`}
                  >
                    {cat.description}
                  </p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
