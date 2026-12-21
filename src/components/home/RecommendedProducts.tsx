"use client";

import { useState, useEffect } from "react";
import ProductBrowseCard from "@/components/products/ProductBrowseCard";
import { Loader2, Sparkles } from "lucide-react";

export default function RecommendedProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRecommendations() {
      try {
        const res = await fetch("/api/recommendations");
        if (!res.ok) return;
        const data = await res.json();

        if (data.success && data.data.length > 0) {
          setProducts(data.data);
        }
      } catch (error) {
        console.error("Failed to load recommendations:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchRecommendations();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <div className="py-12 border-t border-border mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 mb-8">
          <div className="bg-amber-500/10 p-2 rounded-full">
            <Sparkles className="h-6 w-6 text-amber-500" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-foreground tracking-tight">
              Recommended for You
            </h2>
            <p className="text-muted-foreground mt-1">
              Inspired by your recent activity on KarigorHaat
            </p>
          </div>
        </div>

        {/* Horizontal scroll on mobile, grid on desktop */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {products.map((product) => (
            <div key={product._id} className="h-full">
              <ProductBrowseCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
