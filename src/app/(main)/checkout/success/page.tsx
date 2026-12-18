"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CheckCircle, Home, ShoppingBag } from "lucide-react";

export default function CheckoutSuccessPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center space-y-8 bg-white p-10 rounded-xl shadow-lg border border-gray-100">
        <div className="mx-auto flex items-center justify-center h-24 w-24 rounded-full bg-emerald-100 mb-6">
          <CheckCircle className="h-12 w-12 text-emerald-600" />
        </div>

        <div>
          <h2 className="text-3xl font-extrabold text-gray-900 mb-2">
            Order Placed Successfully!
          </h2>
          <p className="text-gray-500">
            Thank you for your purchase. Your order has been received and is
            being processed by our artisans.
          </p>
        </div>

        <div className="pt-6 space-y-4">
          <Button
            asChild
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
            size="lg"
          >
            <Link href="/orders">View My Orders</Link>
          </Button>

          <Button asChild variant="outline" className="w-full" size="lg">
            <Link href="/products">
              <ShoppingBag className="mr-2 h-4 w-4" />
              Continue Shopping
            </Link>
          </Button>

          <div className="pt-4">
            <Link
              href="/"
              className="text-sm text-gray-500 hover:text-emerald-600 flex items-center justify-center gap-1"
            >
              <Home className="h-4 w-4" />
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
