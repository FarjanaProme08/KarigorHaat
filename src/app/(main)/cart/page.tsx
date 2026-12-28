"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCartStore } from "@/lib/store";
import { resolveProductImage } from "@/lib/media";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Trash2,
  Plus,
  Minus,
  ArrowLeft,
  ShoppingBag,
  Ticket,
  Loader2,
  X,
  AlertTriangle,
} from "lucide-react";

export default function CartPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const { items, removeItem, updateQuantity, isStale } = useCartStore();
  const [mounted, setMounted] = useState(false);

  // Coupon preview state
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<any[]>([]);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState("");

  const applyCoupon = async (overrideCode?: string) => {
    const codeToUse = (overrideCode ?? couponCode).trim();
    if (!codeToUse) return;
    if (overrideCode) setCouponCode(overrideCode);
    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: codeToUse,
          items: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCouponError(data.error || "Invalid coupon");
        setAppliedCoupon(null);
        return;
      }
      setAppliedCoupon({
        code: data.data.code,
        discount: data.data.discount.amount,
        message: data.data.message,
      });
    } catch {
      setCouponError("Failed to validate coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const total = items.reduce(
    (acc, item) => acc + item.price * item.quantity,
    0,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!items.length) {
      setAvailableCoupons([]);
      return;
    }
    const artisanIds = Array.from(
      new Set(items.map((i) => i.artisanId).filter(Boolean)),
    );
    if (!artisanIds.length) return;
    fetch(`/api/coupons/public?artisanIds=${artisanIds.join(",")}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data?.coupons)) {
          setAvailableCoupons(data.data.coupons);
        }
      })
      .catch(() => {});
  }, [items]);

  if (!mounted) {
    return (
      <div className="min-h-screen bg-white p-8 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-white pt-20 pb-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="bg-gray-100 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBag className="h-12 w-12 text-gray-400" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">
            Your cart is empty
          </h2>
          <p className="text-gray-500 mb-8 max-w-md mx-auto">
            Looks like you haven't added anything to your cart yet. Browse our
            handcrafted collection to find something unique.
          </p>
          <Button
            onClick={() => router.push("/products")}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-lg text-lg h-auto"
          >
            Start Shopping
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-12 pb-24 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Shopping Cart</h1>

        {/* Stale cart warning */}
        {isStale() && (
          <div className="mb-6 flex items-start gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-amber-800">
                Your cart hasn&apos;t been updated in a while
              </p>
              <p className="text-xs text-amber-600 mt-1">
                Prices and availability may have changed. Please review your
                items before checkout.
              </p>
            </div>
          </div>
        )}

        <div className="lg:grid lg:grid-cols-12 lg:gap-x-12 lg:items-start">
          {/* Cart Items */}
          <section className="lg:col-span-8">
            <div className="space-y-4">
              {items.map((item) => (
                <Card
                  key={item.id}
                  className="overflow-hidden border-0 shadow-sm"
                >
                  <CardContent className="p-4 sm:p-6">
                    <div className="flex items-start">
                      <div className="relative h-24 w-24 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
                        <Image
                          src={resolveProductImage(item.image, undefined, item.title)}
                          alt={item.title}
                          fill
                          className="object-cover object-center"
                          unoptimized
                        />
                      </div>
                      <div className="ml-4 flex-1 flex flex-col justify-between min-h-24 sm:ml-6">
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="text-lg font-medium text-gray-900 line-clamp-2">
                              <Link
                                href={`/products/${item.id}`}
                                className="hover:text-indigo-600 transition-colors"
                              >
                                {item.title}
                              </Link>
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                              Sold by {item.artisanName}
                            </p>
                          </div>
                          <p className="text-lg font-bold text-indigo-600 whitespace-nowrap ml-4">
                            {item.currency === "BDT" ? "৳" : "$"}
                            {(item.price * item.quantity).toLocaleString()}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between">
                          <div className="flex items-center border border-gray-300 rounded-lg bg-white">
                            <button
                              className="p-2 hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.quantity - 1,
                                )
                              }
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                            </button>
                            <span className="px-3 py-1 text-gray-900 font-medium min-w-10 text-center">
                              {item.quantity}
                            </span>
                            <button
                              className="p-2 hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  item.quantity + 1,
                                )
                              }
                              disabled={
                                item.maxQuantity
                                  ? item.quantity >= item.maxQuantity
                                  : false
                              }
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(item.productId)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            <span className="hidden sm:inline">Remove</span>
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          {/* Order Summary */}
          <section className="lg:col-span-4 mt-8 lg:mt-0">
            <Card className="border-0 shadow-md sticky top-24">
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-6">
                  Order Summary
                </h2>

                <div className="space-y-4 mb-6">
                  <div className="flex items-center justify-between text-gray-600">
                    <p>
                      Subtotal ({items.reduce((acc, i) => acc + i.quantity, 0)}{" "}
                      items)
                    </p>
                    <p className="font-medium text-gray-900">
                      {items[0]?.currency === "BDT" ? "৳" : "$"}
                      {total.toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <p>Shipping</p>
                    <p className="text-sm text-gray-500">
                      Calculated at checkout
                    </p>
                  </div>
                  <div className="border-t border-gray-200 pt-4 mt-4">
                    <div className="flex items-center justify-between text-lg font-bold">
                      <p className="text-gray-900">Total</p>
                      <p className="text-indigo-600">
                        {items[0]?.currency === "BDT" ? "৳" : "$"}
                        {total.toLocaleString()}
                      </p>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 text-right">
                      Includes VAT where applicable
                    </p>
                  </div>
                </div>

                {/* Coupon Code Preview */}
                <div className="border-t border-gray-200 pt-4 mb-4">
                  <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                    <Ticket className="h-4 w-4 text-indigo-600" />
                    Have a coupon?
                  </p>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg p-2.5">
                      <div>
                        <span className="font-mono font-bold text-sm text-green-700">
                          {appliedCoupon.code}
                        </span>
                        <p className="text-xs text-green-600 mt-0.5">
                          {appliedCoupon.message}
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          setAppliedCoupon(null);
                          setCouponCode("");
                        }}
                        className="text-green-600 hover:text-red-500 transition-colors"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Enter code"
                          value={couponCode}
                          onChange={(e) => {
                            setCouponCode(e.target.value.toUpperCase());
                            setCouponError("");
                          }}
                          onKeyDown={(e) =>
                            e.key === "Enter" &&
                            (e.preventDefault(), applyCoupon())
                          }
                          className="font-mono text-sm text-black bg-white placeholder:text-gray-500"
                        />
                        <Button
                          variant="outline"
                          onClick={() => applyCoupon()}
                          disabled={couponLoading || !couponCode.trim()}
                          className="shrink-0"
                        >
                          {couponLoading ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Apply"
                          )}
                        </Button>
                      </div>
                      {couponError && (
                        <p className="text-xs text-red-500">{couponError}</p>
                      )}
                      {availableCoupons.length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <p className="text-xs font-medium text-gray-600">
                            Available coupons for your cart:
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {availableCoupons.map((c) => (
                              <button
                                key={c._id}
                                type="button"
                                onClick={() => applyCoupon(c.code)}
                                className="text-xs px-2 py-1 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-mono transition-colors"
                                title={
                                  c.minOrderAmount
                                    ? `Min order ৳${c.minOrderAmount}`
                                    : undefined
                                }
                              >
                                {c.code} (
                                {c.type === "PERCENTAGE"
                                  ? `${c.value}%`
                                  : `৳${c.value}`}
                                )
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  {appliedCoupon && (
                    <div className="flex items-center justify-between mt-2 text-sm">
                      <span className="text-green-600">Estimated Discount</span>
                      <span className="text-green-600 font-medium">
                        -৳{appliedCoupon.discount.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                {/* Role-based restriction for Artisans */}
                {mounted && (session as any)?.user?.role?.toUpperCase() === "ARTISAN" ? (
                  <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-amber-800">
                        Restricted Access
                      </p>
                      <p className="text-xs text-amber-700 mt-1">
                        Artisans cannot purchase products. Please log in as a Buyer to proceed with checkout.
                      </p>
                    </div>
                  </div>
                ) : (
                  <Button
                    onClick={() => {
                      const params = appliedCoupon
                        ? `?coupon=${encodeURIComponent(appliedCoupon.code)}`
                        : "";
                      router.push(`/checkout${params}`);
                    }}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-6 text-lg shadow-lg hover:shadow-xl transition-all"
                  >
                    Proceed to Checkout
                  </Button>
                )}

                <div className="mt-6 text-center">
                  <Link
                    href="/products"
                    className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Continue Shopping
                  </Link>
                </div>
              </CardContent>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
