"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store";
import { toast } from "sonner";
import { ShoppingCart } from "lucide-react";
import { MapPin, Star, Ticket } from "lucide-react";
import { useSession } from "next-auth/react";
import { getFallbackProductImage, resolveProductImage } from "@/lib/media";

interface ProductBrowseCardProps {
  product: any;
}

export default function ProductBrowseCard({ product }: ProductBrowseCardProps) {
  const topCoupon = Array.isArray(product.activeCoupons)
    ? product.activeCoupons[0]
    : null;
  const coverImage = product.images?.[0];
  const initialImgSrc = resolveProductImage(
    coverImage?.thumbnailUrl || coverImage?.url,
    product.category,
    product.title,
  );
  const [imgSrc, setImgSrc] = useState(initialImgSrc);
  const artisanName =
    product.artisan?.artisanMetadata?.displayName ||
    `${product.artisan?.firstName} ${product.artisan?.lastName}`;

  return (
    <Link href={`/products/${product._id}`}>
      <Card className="overflow-hidden bg-card border-border hover:shadow-lg transition-all cursor-pointer group">
        {/* Product Image */}
        <div className="relative h-56 bg-muted/30">
          <Image
            src={imgSrc}
            alt={product.title}
            fill
            onError={() =>
              setImgSrc(getFallbackProductImage(product.category, product.title))
            }
            className={`object-cover transition-transform duration-300 ${
              product.stockQuantity === 0
                ? "opacity-60 grayscale"
                : "group-hover:scale-105"
            }`}
            unoptimized
          />

          {/* Out of Stock Overlay */}
          {product.stockQuantity === 0 && (
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
              <span className="bg-red-600 text-white text-sm font-bold px-4 py-2 rounded-md">
                OUT OF STOCK
              </span>
            </div>
          )}

          {/* Stock Status Badge (for in stock items) */}
          {product.stockQuantity > 0 && (
            <div className="absolute top-2 left-2 flex flex-col gap-1 items-start">
              <span
                className={`text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-sm shadow-xs border ${
                  product.stockQuantity <= 10
                    ? "bg-amber-500/10 text-amber-600 border-amber-500/20"
                    : "bg-indigo-500/10 text-indigo-600 border-indigo-500/20"
                }`}
              >
                {product.stockQuantity <= 10 ? "Low Stock" : "In Stock"}
              </span>
              {topCoupon && (
                <span className="inline-flex items-center gap-1 bg-orange-600 text-white text-[10px] uppercase tracking-wider font-bold px-2 py-1 rounded-sm shadow-sm">
                  <Ticket className="w-3 h-3" />
                  {topCoupon.code} •{" "}
                  {topCoupon.type === "PERCENTAGE"
                    ? `${topCoupon.value}% OFF`
                    : `৳${topCoupon.value} OFF`}
                </span>
              )}
            </div>
          )}

          {/* Badge Container (top-right) */}
          <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
            {/* Category Badge */}
            <span className="bg-background/80 backdrop-blur-xs text-foreground text-[10px] uppercase font-bold px-2 py-1 rounded-sm shadow-xs border border-border">
              {product.category}
            </span>
            {/* Custom Orders Badge */}
            {product.isCustomOrderEnabled && (
              <span className="bg-blue-500/10 text-blue-600 text-[10px] uppercase font-bold px-2 py-1 rounded-sm shadow-xs border border-blue-500/20">
                Custom Orders
              </span>
            )}
          </div>
        </div>

        <CardContent className="pt-4">
          {/* Title */}
          <h3 className="font-semibold text-foreground mb-1 line-clamp-2 min-h-[3rem] group-hover:text-indigo-600 dark:group-hover:text-indigo-500 transition-colors">
            {product.title}
          </h3>

          {/* Artisan Info */}
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-muted-foreground truncate mr-2">
              by {artisanName}
            </p>
            {/* Synthetic Star Rating */}
            <div className="flex items-center gap-1 text-amber-500 shrink-0">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="text-xs font-semibold text-foreground">4.8</span>
              <span className="text-xs text-muted-foreground">(42)</span>
            </div>
          </div>

          {/* Price and Stock Info */}
          <div className="flex justify-between items-center mt-2">
            <div className="flex flex-col">
              <p
                className={`text-lg font-bold ${
                  product.stockQuantity === 0
                    ? "text-muted-foreground/50"
                    : "text-indigo-600 dark:text-indigo-500"
                }`}
              >
                {product.price.currency === "BDT" ? "৳" : "$"}
                {product.price.amount.toLocaleString()}
              </p>

              {/* Location */}
              <div className="flex items-center text-xs text-muted-foreground mt-1">
                <MapPin className="w-3 h-3 mr-1" />
                {product.location.district}
              </div>

              {/* Stock Quantity (show when low or out) */}
              {product.stockQuantity <= 10 && product.stockQuantity > 0 && (
                <p className="text-xs text-amber-600 dark:text-amber-500 mt-1">
                  Only {product.stockQuantity} left
                </p>
              )}
            </div>

            <AddButton product={product} />
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

function AddButton({ product }: { product: any }) {
  const { data: session } = useSession();
  const userRole = session?.user?.role?.toLowerCase();

  if (userRole === "artisan") return null;

  const addItem = useCartStore((state) => state.addItem);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent navigation
    e.stopPropagation();

    const topCoupon = Array.isArray(product.activeCoupons)
    ? product.activeCoupons[0]
    : null;
  const coverImage = product.images?.[0];
    const artisanName =
      product.artisan?.artisanMetadata?.displayName ||
      `${product.artisan?.firstName} ${product.artisan?.lastName}`;

    addItem({
      id: product._id,
      productId: product._id,
      title: product.title,
      price: product.price.amount,
      currency: product.price.currency,
      image: coverImage?.thumbnailUrl || coverImage?.url || "",
      quantity: 1,
      maxQuantity: product.stockQuantity,
      artisanId: product.artisan._id,
      artisanName: artisanName,
    });

    toast.success("Added to cart");
  };

  const isOutOfStock = product.stockQuantity === 0;

  return (
    <Button
      onClick={handleAddToCart}
      size="sm"
      className={`rounded-full h-8 w-8 p-0 ${
        isOutOfStock
          ? "bg-muted text-muted-foreground/30 cursor-not-allowed"
          : "bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400"
      }`}
      disabled={isOutOfStock}
      title={isOutOfStock ? "Out of stock" : "Add to cart"}
    >
      <ShoppingCart className="w-4 h-4" />
      <span className="sr-only">Add to Cart</span>
    </Button>
  );
}
