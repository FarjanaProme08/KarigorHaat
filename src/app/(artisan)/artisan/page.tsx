"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ArrowRight,
  Briefcase,
  UserCog,
  XCircle,
  Sparkles,
  HeadphonesIcon,
  Package,
  ShoppingCart,
  Wallet,
  Eye,
  Star,
  MessageSquare,
  TrendingUp,
  PackageOpen,
  Loader2,
  LayoutList,
} from "lucide-react";
import {
  ArtisanAnalytics,
  ArtisanChartData,
} from "@/components/artisan/ArtisanAnalytics";

interface DashboardStats {
  products: { total: number; active: number; outOfStock: number };
  orders: {
    total: number;
    pending: number;
    completed: number;
    delivered: number;
  };
  earnings: {
    totalRevenue: { amount: number; currency: string };
    totalPayouts: number;
  };
  profile: {
    portfolioViews: number;
    averageRating: number;
    reviewCount: number;
    portfolioSlug: string | null;
  };
  recentReviews: {
    rating: number;
    comment: string;
    createdAt: string;
  }[];
  analytics: ArtisanChartData[];
}

export default function ArtisanDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [freshKycStatus, setFreshKycStatus] = useState<
    "NONE" | "PENDING" | "VERIFIED" | "REJECTED" | null
  >(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // Fetch fresh KYC status
  useEffect(() => {
    if (session?.user?.role === "ARTISAN") {
      fetch("/api/user/kyc-status")
        .then((res) => res.json())
        .then((data) => {
          if (data.kycStatus) {
            setFreshKycStatus(data.kycStatus);
          }
        })
        .catch((err) => console.error("Failed to fetch KYC status:", err));
    }
  }, [session?.user?.role]);

  // Fetch dashboard stats
  useEffect(() => {
    if (status === "authenticated") {
      fetch("/api/artisan/dashboard")
        .then((res) => res.json())
        .then((data) => {
          setStats(data);
          setStatsLoading(false);
        })
        .catch(() => setStatsLoading(false));
    }
  }, [status]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  const kycStatus = freshKycStatus || session?.user?.kycStatus;
  const isKycVerified = kycStatus === "VERIFIED";

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {session?.user?.name}!
          </h1>
          <p className="text-muted-foreground mt-1">
            Here&apos;s an overview of your artisan business
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {stats?.profile.portfolioSlug && (
            <Button
              variant="outline"
              onClick={() => router.push(`/${stats.profile.portfolioSlug}`)}
              className="border-emerald-500/20 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10"
            >
              <Eye className="mr-2 h-4 w-4" />
              View Portfolio
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => router.push("/artisan/profile/edit")}
          >
            <UserCog className="mr-2 h-4 w-4" />
            Edit Profile
          </Button>
        </div>
      </div>

      {/* KYC Warning Banner */}
      {kycStatus === "PENDING" ? (
        <div className="p-5 bg-blue-500/10 border border-blue-500/20 rounded-xl flex gap-4 items-start">
          <Clock className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
              KYC Verification Pending
            </p>
            <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">
              Your KYC information is submitted and waiting for admin
              verification. You&apos;ll be able to sell once approved.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              router.push(
                `/kyc-verification?userId=${session?.user?.id}&mobile=`,
              )
            }
            className="shrink-0 border-blue-500/20 text-blue-700 dark:text-blue-300 hover:bg-blue-500/10"
          >
            Update Info
          </Button>
        </div>
      ) : kycStatus === "REJECTED" ? (
        <div className="p-5 bg-red-500/10 border border-red-500/20 rounded-xl flex gap-4 items-start">
          <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-red-800 dark:text-red-300">
              KYC Verification Rejected
            </p>
            <p className="text-sm text-red-700 dark:text-red-400 mt-1">
              Your KYC submission was rejected. Please review and resubmit your
              NID information.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() =>
              router.push(
                `/kyc-verification?userId=${session?.user?.id}&mobile=`,
              )
            }
            className="shrink-0 bg-red-600 hover:bg-red-700 text-white"
          >
            Resubmit Now
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ) : !isKycVerified ? (
        <div className="p-5 bg-amber-500/10 border border-amber-500/20 rounded-xl flex gap-4 items-start">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
              KYC Verification Required
            </p>
            <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
              You need to complete KYC verification before you can sell products
              or accept orders on Sampurna.
            </p>
          </div>
          <Button
            size="sm"
            onClick={() =>
              router.push(
                `/kyc-verification?userId=${session?.user?.id}&mobile=`,
              )
            }
            className="shrink-0 bg-amber-600 hover:bg-amber-700 text-white"
          >
            Verify Now
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      ) : null}

      {/* Stats Grid */}
      {statsLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Revenue */}
            <Card className="border-0 shadow-sm bg-linear-to-br from-emerald-500/10 to-transparent dark:from-emerald-950/30 dark:to-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-emerald-500/20 rounded-lg">
                    <Wallet className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Revenue
                  </p>
                </div>
                <p className="text-3xl font-bold text-foreground">
                  ৳{stats.earnings.totalRevenue.amount.toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-2">
                  {stats.earnings.totalPayouts} payouts processed
                </p>
              </CardContent>
            </Card>

            {/* Total Orders */}
            <Card className="border-0 shadow-sm bg-linear-to-br from-blue-500/10 to-transparent dark:from-blue-950/30 dark:to-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-blue-500/20 rounded-lg">
                    <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Total Orders
                  </p>
                </div>
                <p className="text-3xl font-bold text-foreground">
                  {stats.orders.total}
                </p>
                <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-amber-500"></span>
                    {stats.orders.pending} pending
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                    {stats.orders.completed + stats.orders.delivered} completed
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Active Products */}
            <Card className="border-0 shadow-sm bg-linear-to-br from-amber-500/10 to-transparent dark:from-amber-950/30 dark:to-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-amber-500/20 rounded-lg">
                    <Package className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Products</p>
                </div>
                <p className="text-3xl font-bold text-foreground">
                  {stats.products.active}
                </p>
                <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                  <span>{stats.products.total} total</span>
                  {stats.products.outOfStock > 0 && (
                    <span className="text-red-500 dark:text-red-400 font-medium">
                      {stats.products.outOfStock} out of stock
                    </span>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Profile & Rating */}
            <Card className="border-0 shadow-sm bg-linear-to-br from-purple-500/10 to-transparent dark:from-purple-950/30 dark:to-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 bg-purple-500/20 rounded-lg">
                    <Star className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Profile</p>
                </div>
                <div className="flex items-baseline gap-1">
                  <p className="text-3xl font-bold text-foreground">
                    {stats.profile.averageRating > 0
                      ? stats.profile.averageRating.toFixed(1)
                      : "—"}
                  </p>
                  {stats.profile.averageRating > 0 && (
                    <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                  )}
                </div>
                <div className="flex gap-3 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {stats.profile.portfolioViews} views
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageSquare className="h-3 w-3" />
                    {stats.profile.reviewCount} reviews
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Analytics Charts */}
          {stats.analytics && stats.analytics.length > 0 && (
            <ArtisanAnalytics data={stats.analytics} />
          )}

          {/* Account Status */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Account Info */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-foreground">
                  <ShieldCheck className="h-5 w-5 text-amber-600" />
                  Account Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">Email Status</span>
                  <span
                    className={`text-sm font-semibold ${
                      session?.user?.isEmailVerified
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {session?.user?.isEmailVerified ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    ) : (
                      "Unverified"
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">Phone Status</span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        session?.user?.isMobileVerified
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      {session?.user?.isMobileVerified ? (
                        <span className="flex items-center gap-1">
                          <CheckCircle2 className="h-4 w-4" /> Verified
                        </span>
                      ) : (
                        "Unverified"
                      )}
                    </span>
                    {!session?.user?.isMobileVerified && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push("/verify-phone")}
                        className="text-xs"
                      >
                        Verify
                      </Button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                  <span className="text-sm text-muted-foreground">KYC Status</span>
                  <span
                    className={`text-sm font-semibold ${
                      kycStatus === "VERIFIED"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : kycStatus === "PENDING"
                          ? "text-blue-600 dark:text-blue-400"
                          : kycStatus === "REJECTED"
                            ? "text-red-600 dark:text-red-400"
                            : "text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {kycStatus === "VERIFIED" ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    ) : kycStatus === "PENDING" ? (
                      <span className="flex items-center gap-1">
                        <Clock className="h-4 w-4" /> Pending
                      </span>
                    ) : kycStatus === "REJECTED" ? (
                      <span className="flex items-center gap-1">
                        <XCircle className="h-4 w-4" /> Rejected
                      </span>
                    ) : (
                      "Not Submitted"
                    )}
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Recent Reviews */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-foreground">
                  <MessageSquare className="h-5 w-5 text-amber-600" />
                  Recent Reviews
                </CardTitle>
              </CardHeader>
              <CardContent>
                {stats.recentReviews && stats.recentReviews.length > 0 ? (
                  <div className="space-y-3">
                    {stats.recentReviews.map((review, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-muted/50 border border-border"
                      >
                        <div className="flex items-center gap-1 mb-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < review.rating
                                  ? "text-amber-500 fill-amber-500"
                                  : "text-muted/30"
                              }`}
                            />
                          ))}
                          <span className="text-xs text-muted-foreground ml-2">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {review.comment}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-30" />
                    <p className="text-sm">No reviews yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      ) : null}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link href="/artisan/products">
          <Card className="hover:shadow-lg transition-all cursor-pointer group h-full border-0 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-emerald-500/10 rounded-lg group-hover:bg-emerald-500/20 transition-colors">
                  <LayoutList className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Products</h3>
                  <p className="text-xs text-muted-foreground">Manage your listings</p>
                </div>
              </div>
              <div className="flex items-center text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform text-sm font-medium">
                Manage <ArrowRight className="h-4 w-4 ml-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/artisan/orders">
          <Card className="hover:shadow-lg transition-all cursor-pointer group h-full border-0 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors">
                  <ShoppingCart className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Orders</h3>
                  <p className="text-xs text-muted-foreground">
                    Track & fulfill orders
                  </p>
                </div>
              </div>
              <div className="flex items-center text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform text-sm font-medium">
                View Orders <ArrowRight className="h-4 w-4 ml-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/artisan/custom-orders">
          <Card className="hover:shadow-lg transition-all cursor-pointer group h-full border-0 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-amber-500/10 rounded-lg group-hover:bg-amber-500/20 transition-colors">
                  <Sparkles className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Custom Orders</h3>
                  <p className="text-xs text-muted-foreground">
                    Browse custom requests
                  </p>
                </div>
              </div>
              <div className="flex items-center text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform text-sm font-medium">
                Browse <ArrowRight className="h-4 w-4 ml-1" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/artisan/support">
          <Card className="hover:shadow-lg transition-all cursor-pointer group h-full border-0 shadow-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-purple-500/10 rounded-lg group-hover:bg-purple-500/20 transition-colors">
                  <HeadphonesIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Support</h3>
                  <p className="text-xs text-muted-foreground">Get help with issues</p>
                </div>
              </div>
              <div className="flex items-center text-purple-600 dark:text-purple-400 group-hover:translate-x-1 transition-transform text-sm font-medium">
                Contact <ArrowRight className="h-4 w-4 ml-1" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
