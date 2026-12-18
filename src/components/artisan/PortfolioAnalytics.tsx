"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, MousePointerClick, Star, MessageSquare } from "lucide-react";

interface PortfolioAnalyticsProps {
  portfolio: any;
}

export default function PortfolioAnalytics({
  portfolio,
}: PortfolioAnalyticsProps) {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch("/api/portfolio/analytics");
      const data = await res.json();

      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch analytics:", error);
    } finally {
      setLoading(false);
    }
  };

  const portfolioUrl = `${window.location.origin}/${portfolio.slug}`;

  return (
    <div className="space-y-6">
      {/* Portfolio Link */}
      <Card>
        <CardHeader>
          <CardTitle>Public Portfolio</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="grow">
              <p className="text-sm text-muted-foreground mb-2">
                Your portfolio is {portfolio.isPublic ? "public" : "private"}
              </p>
              <a
                href={portfolioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-600 dark:text-amber-400 hover:underline font-medium break-all"
              >
                {portfolioUrl}
              </a>
            </div>
            <button
              onClick={() => navigator.clipboard.writeText(portfolioUrl)}
              className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg shadow-sm transition-colors whitespace-nowrap"
            >
              Copy Link
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <StatCard
            title="Total Views"
            value={stats.totalViews}
            icon={Eye}
            color="blue"
          />
          <StatCard
            title="Total Clicks"
            value={stats.totalClicks}
            icon={MousePointerClick}
            color="green"
          />
          <StatCard
            title="Average Rating"
            value={stats.averageRating.toFixed(1)}
            icon={Star}
            color="yellow"
          />
          <StatCard
            title="Total Reviews"
            value={stats.totalReviews}
            icon={MessageSquare}
            color="purple"
          />
        </div>
      )}

      {/* Works Summary */}
      {stats && (
        <Card>
          <CardHeader>
            <CardTitle>Works Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground font-medium">Total Works</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.totalWorks}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground font-medium">Published Works</p>
                <p className="text-3xl font-bold text-foreground mt-1">
                  {stats.publishedWorks}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

interface StatCardProps {
  title: string;
  value: number | string;
  icon: any;
  color: "blue" | "green" | "yellow" | "purple";
}

function StatCard({ title, value, icon: Icon, color }: StatCardProps) {
  const colorClasses = {
    blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    yellow: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground font-medium mb-1">{title}</p>
            <p className="text-2xl font-bold text-foreground">{value}</p>
          </div>
          <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
