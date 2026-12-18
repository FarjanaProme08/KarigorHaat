"use client";

import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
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
  Sparkles,
  HeadphonesIcon,
  ShoppingBag,
  ArrowRight,
} from "lucide-react";

export default function BuyerDashboard() {
  const { data: session, status } = useSession();
  const router = useRouter();

  if (status === "loading") {
    return <div className="p-8">Loading...</div>;
  }

  if (status === "unauthenticated") {
    router.push("/login");
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4 md:p-8">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Buyer Dashboard</h1>
            <p className="text-muted-foreground mt-1">Manage your account and track your activity</p>
          </div>
          <Button
            variant="outline"
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="border-destructive/30 hover:bg-destructive/10 text-destructive"
          >
            Sign Out
          </Button>
        </div>

        <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Welcome back, {session?.user?.name}!</CardTitle>
            <CardDescription>Here's an overview of your account status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 transition-colors hover:bg-blue-500/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">Role</p>
                <p className="mt-1 text-lg font-bold">{session?.user?.role}</p>
              </div>
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 transition-colors hover:bg-emerald-500/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">Email Status</p>
                <p className="mt-1 text-lg font-bold">
                  {session?.user?.isEmailVerified ? "Verified" : "Unverified"}
                </p>
              </div>
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 transition-colors hover:bg-amber-500/10">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">Phone Status</p>
                <div className="mt-1 flex items-center justify-between">
                  <p className="text-lg font-bold">
                    {session?.user?.isMobileVerified
                      ? "Verified"
                      : "Unverified"}
                  </p>
                  {!session?.user?.isMobileVerified && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => router.push("/verify-phone")}
                      className="h-7 text-xs border-amber-500/30 hover:bg-amber-500/10"
                    >
                      Verify
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* My Orders */}
          <Link href="/buyer/orders" className="block group">
            <Card className="h-full border-border/50 bg-card/50 transition-all hover:shadow-lg hover:shadow-blue-500/5 hover:-translate-y-1">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-blue-500/10 rounded-xl group-hover:bg-blue-500/20 transition-colors">
                    <ShoppingBag className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">My Orders</CardTitle>
                    <CardDescription>Track your active purchases</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm font-medium text-blue-600 dark:text-blue-400 group-hover:translate-x-1 transition-transform">
                  <span>View History</span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Custom Orders */}
          <Link href="/buyer/custom-orders" className="block group">
            <Card className="h-full border-border/50 bg-card/50 transition-all hover:shadow-lg hover:shadow-emerald-500/5 hover:-translate-y-1">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-emerald-500/10 rounded-xl group-hover:bg-emerald-500/20 transition-colors">
                    <Sparkles className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Custom Orders</CardTitle>
                    <CardDescription>Unique commissioned pieces</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm font-medium text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                  <span>Explore Custom</span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </div>
              </CardContent>
            </Card>
          </Link>

          {/* Customer Support */}
          <Link href="/buyer/support" className="block group">
            <Card className="h-full border-border/50 bg-card/50 transition-all hover:shadow-lg hover:shadow-purple-500/5 hover:-translate-y-1">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="p-3 bg-purple-500/10 rounded-xl group-hover:bg-purple-500/20 transition-colors">
                    <HeadphonesIcon className="h-6 w-6 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">Support</CardTitle>
                    <CardDescription>Help with any active issues</CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center text-sm font-medium text-purple-600 dark:text-purple-400 group-hover:translate-x-1 transition-transform">
                  <span>Contact Team</span>
                  <ArrowRight className="h-4 w-4 ml-1" />
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </div>
  );
}
