"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  Loader2,
  TrendingUp,
  Search,
  Eye,
  ShoppingBag,
  Banknote,
  Receipt,
  ArrowRight,
  UserCheck,
  Store,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const RANGE_OPTIONS = [
  { value: "7d", label: "7 Days" },
  { value: "30d", label: "30 Days" },
  { value: "all", label: "All Time" },
] as const;

function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  return `$${value.toFixed(2)}`;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 shadow-xl">
      {label && <p className="text-xs text-slate-400 mb-1">{label}</p>}
      {payload.map((entry: any, i: number) => {
        // Special case for the Most Purchased Products formatter result
        // Check if value is an array like `["10 units • Category", "Sold"]`
        const isArrayValue = Array.isArray(entry.value);
        const displayValue = isArrayValue ? entry.value[0] : entry.value;
        const displayName = isArrayValue ? entry.value[1] : entry.name;

        return (
          <p key={i} className="text-sm font-medium text-white">
            {displayName}: <span style={{ color: entry.color }}>{displayValue}</span>
          </p>
        );
      })}
    </div>
  );
}

export default function TrackingAnalyticsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState("30d");

  useEffect(() => {
    async function fetchAnalytics() {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/analytics/tracking?range=${range}`);
        const json = await res.json();

        if (json.success) {
          setData(json.data);
        }
      } catch (error) {
        console.error("Failed to fetch tracking analytics:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchAnalytics();
  }, [range]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-8 text-center text-slate-400">
        Failed to load analytics data.
      </div>
    );
  }

  const {
    topSearches,
    topCategories,
    engagementStats,
    topViewedProducts,
    topPurchasedProducts,
    financialStats,
    topViewedArtisans,
    topSellingArtisans,
  } = data;

  const COLORS = ["#10b981", "#059669", "#34d399", "#6ee7b7", "#a7f3d0"];

  // Format engagement stats for Pie Chart
  const pieData = Object.entries(engagementStats || {}).map(
    ([name, value]) => ({
      name,
      value,
    }),
  );

  const rangeLabel = RANGE_OPTIONS.find((r) => r.value === range)?.label || "30 Days";

  // Calculate Search-to-View Ratio
  const totalSearches = engagementStats?.SEARCH || 0;
  const totalViews = engagementStats?.VIEW_PRODUCT || 0;
  const searchToViewRatio = totalSearches > 0
    ? Math.min((totalViews / totalSearches) * 100, 100).toFixed(1)
    : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            User Behavior Analytics
          </h1>
          <p className="text-slate-400 mt-1">
            Insights into how users are interacting with the marketplace ({rangeLabel})
          </p>
        </div>
        <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setRange(opt.value)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${range === opt.value
                ? "bg-emerald-500/20 text-emerald-400 shadow-sm"
                : "text-slate-400 hover:text-white"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Financial KPIs — wider cards so large numbers fit */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Total Revenue ({rangeLabel})
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-green-500/10 flex items-center justify-center flex-shrink-0">
              <Banknote className="h-5 w-5 text-green-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white tabular-nums">
              {formatCurrency(financialStats?.revenue || 0)}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {(financialStats?.revenue || 0).toLocaleString(undefined, { style: "currency", currency: "BDT" })}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Avg Order Value ({rangeLabel})
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center flex-shrink-0">
              <Receipt className="h-5 w-5 text-blue-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-white tabular-nums">
              {formatCurrency(financialStats?.aov || 0)}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {financialStats?.orders || 0} eligible orders
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Engagement KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Total Searches
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center flex-shrink-0">
              <Search className="h-5 w-5 text-emerald-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {engagementStats?.SEARCH || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Product Views
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-sky-500/10 flex items-center justify-center flex-shrink-0">
              <Eye className="h-5 w-5 text-sky-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {engagementStats?.VIEW_PRODUCT || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Category Views
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center flex-shrink-0">
              <TrendingUp className="h-5 w-5 text-amber-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {engagementStats?.VIEW_CATEGORY || 0}
            </div>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">
              Products Sold
            </CardTitle>
            <div className="h-10 w-10 rounded-xl bg-purple-500/10 flex items-center justify-center flex-shrink-0">
              <ShoppingBag className="h-5 w-5 text-purple-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {topPurchasedProducts?.reduce(
                (sum: number, p: any) => sum + (p.totalSold || 0),
                0,
              ) || 0}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">units</p>
          </CardContent>
        </Card>
      </div>


      {/* Charts Row 1: Searches, Events & Flow */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Search to View Flow (Simple Funnel) */}
        <Card className="col-span-1 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Search-to-View Flow</CardTitle>
            <CardDescription className="text-slate-400">Conversion of searches to product views</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-emerald-500/10 flex items-center justify-center">
                  <Search className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Searches</p>
                  <p className="text-xl font-bold text-white">{totalSearches}</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 font-medium bg-slate-800 px-2 py-1 rounded">100%</p>
            </div>

            <div className="flex justify-center -my-2 relative z-10">
              <div className="h-8 w-px bg-slate-700 absolute top-0 -z-10"></div>
              <div className="h-6 w-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mt-1">
                <ArrowRight className="h-3 w-3 text-slate-400 rotate-90" />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-sky-500/10 flex items-center justify-center">
                  <Eye className="h-5 w-5 text-sky-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">Product Views</p>
                  <p className="text-xl font-bold text-white">{totalViews}</p>
                </div>
              </div>
              <p className="text-xs text-sky-400 font-medium bg-sky-500/10 px-2 py-1 rounded shadow-sm border border-sky-500/20">{searchToViewRatio}%</p>
            </div>

            <div className="pt-4 border-t border-slate-700 mt-6">
              <p className="text-xs text-slate-400 leading-relaxed">
                <strong className="text-slate-300 font-semibold">{searchToViewRatio}%</strong> of all searches lead to a product view. A low ratio indicates users might not be finding what they search for.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Top Searches — Ranked List */}
        <Card className="col-span-1 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Top Searched Terms</CardTitle>
            <CardDescription className="text-slate-400">Most frequently searched keywords</CardDescription>
          </CardHeader>
          <CardContent>
            {topSearches?.length > 0 ? (
              <div className="space-y-3">
                {topSearches.map((s: any, i: number) => {
                  const maxCount = topSearches[0]?.count || 1;
                  const pct = Math.round((s.count / maxCount) * 100);
                  return (
                    <div key={i} className="group">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-mono text-slate-500 w-5 text-right">{i + 1}</span>
                          <span className="text-sm font-medium text-white group-hover:text-emerald-300 transition-colors">{s.term}</span>
                        </div>
                        <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">{s.count}</span>
                      </div>
                      <div className="ml-7 h-1.5 rounded-full bg-slate-700/50 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 text-center text-slate-500">
                <Search className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No search data yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Type Distribution */}
        <Card className="col-span-1 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Event Distribution</CardTitle>
            <CardDescription className="text-slate-400">Breakdown of user interactions</CardDescription>
          </CardHeader>
          <CardContent className="h-[380px]">
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="42%"
                    outerRadius={100}
                    innerRadius={52}
                    fill="#8884d8"
                    dataKey="value"
                    labelLine={false}
                  >
                    {pieData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Legend
                    formatter={(value) => (
                      <span style={{ color: "#94a3b8", fontSize: "12px" }}>{value}</span>
                    )}
                    wrapperStyle={{ paddingTop: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">
                Not enough data
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2: Most Viewed Products & Most Purchased Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Viewed Products */}
        <Card className="col-span-1 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Most Viewed Products</CardTitle>
            <CardDescription className="text-slate-400">
              Top products by user views in the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            {topViewedProducts?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topViewedProducts}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                    stroke="#334155"
                  />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} stroke="#475569" allowDecimals={false} />
                  <YAxis
                    dataKey="productTitle"
                    type="category"
                    width={140}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    stroke="#475569"
                    tickFormatter={(value) =>
                      value.length > 20 ? value.slice(0, 20) + "…" : value
                    }
                  />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="views"
                    name="Views"
                    fill="#818cf8"
                    radius={[0, 4, 4, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">
                Not enough data
              </div>
            )}
          </CardContent>
        </Card>

        {/* Most Purchased Products */}
        <Card className="col-span-1 bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Most Purchased Products</CardTitle>
            <CardDescription className="text-slate-400">
              Top products by quantity sold in the last 30 days
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[400px]">
            {topPurchasedProducts?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topPurchasedProducts}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                    stroke="#334155"
                  />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} stroke="#475569" allowDecimals={false} />
                  <YAxis
                    dataKey="productTitle"
                    type="category"
                    width={140}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    stroke="#475569"
                    tickFormatter={(value) =>
                      value.length > 20 ? value.slice(0, 20) + "…" : value
                    }
                  />
                  <RechartsTooltip
                    content={<CustomTooltip />}
                    formatter={(value: any, _name: any, props: any) => {
                      const item = props.payload;
                      return [
                        `${value} units${item.category ? ` • ${item.category}` : ""}`,
                        "Sold",
                      ];
                    }}
                  />
                  <Bar
                    dataKey="totalSold"
                    name="Units Sold"
                    fill="#fbbf24"
                    radius={[0, 4, 4, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-500">
                Not enough data
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Categories — Ranked List */}
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Top Categories Viewed</CardTitle>
          <CardDescription className="text-slate-400">
            Most popular categories by view count
          </CardDescription>
        </CardHeader>
        <CardContent>
          {topCategories?.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3">
              {topCategories.map((cat: any, i: number) => {
                const maxCount = topCategories[0]?.count || 1;
                const pct = Math.round((cat.count / maxCount) * 100);
                return (
                  <div key={i} className="group">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-500 w-5 text-right">{i + 1}</span>
                        <span className="text-sm font-medium text-white group-hover:text-amber-300 transition-colors">{cat.category}</span>
                      </div>
                      <span className="text-xs font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">{cat.count}</span>
                    </div>
                    <div className="ml-7 h-1.5 rounded-full bg-slate-700/50 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-8 text-center text-slate-500">
              <TrendingUp className="h-8 w-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No category data yet</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Artisan Analytics ─────────────────────────────────────────── */}
      <div className="flex items-center gap-3 pt-2">
        <div className="h-8 w-8 rounded-lg bg-violet-500/10 flex items-center justify-center">
          <Store className="h-4 w-4 text-violet-400" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Artisan Analytics</h2>
          <p className="text-xs text-slate-400">How users are discovering and engaging with artisans</p>
        </div>
      </div>

      {/* Artisan KPI summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Artisan Profile Views</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center flex-shrink-0">
              <UserCheck className="h-5 w-5 text-violet-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {engagementStats?.VIEW_ARTISAN || 0}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">total profile view events</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-slate-400">Artisans with Orders</CardTitle>
            <div className="h-10 w-10 rounded-xl bg-orange-500/10 flex items-center justify-center flex-shrink-0">
              <Store className="h-5 w-5 text-orange-400" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-white">
              {topSellingArtisans?.length || 0}
            </div>
            <p className="text-xs text-slate-500 mt-0.5">unique artisans ({rangeLabel})</p>
          </CardContent>
        </Card>
      </div>

      {/* Artisan Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Viewed Artisans */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Most Viewed Artisans</CardTitle>
            <CardDescription className="text-slate-400">
              Top artisan profiles by page visits
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[360px]">
            {topViewedArtisans?.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={topViewedArtisans}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    horizontal={true}
                    vertical={false}
                    stroke="#334155"
                  />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} stroke="#475569" />
                  <YAxis
                    dataKey="artisanName"
                    type="category"
                    width={130}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    stroke="#475569"
                    tickFormatter={(v) => v.length > 18 ? v.slice(0, 18) + "…" : v}
                  />
                  <RechartsTooltip content={<CustomTooltip />} />
                  <Bar
                    dataKey="views"
                    name="Profile Views"
                    fill="#a78bfa"
                    radius={[0, 4, 4, 0]}
                    barSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                <UserCheck className="h-8 w-8 opacity-30" />
                <p className="text-sm">No artisan views tracked yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Selling Artisans */}
        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Top Selling Artisans</CardTitle>
            <CardDescription className="text-slate-400">
              Ranked by units sold ({rangeLabel})
            </CardDescription>
          </CardHeader>
          <CardContent>
            {topSellingArtisans?.length > 0 ? (
              <div className="relative overflow-x-auto rounded-lg border border-slate-700">
                <table className="w-full text-sm text-left text-slate-400">
                  <thead className="text-xs text-slate-300 uppercase bg-slate-900/50">
                    <tr>
                      <th className="px-4 py-3 font-semibold">#</th>
                      <th className="px-4 py-3 font-semibold">Artisan</th>
                      <th className="px-4 py-3 font-semibold text-right">Units</th>
                      <th className="px-4 py-3 font-semibold text-right">Orders</th>
                      <th className="px-4 py-3 font-semibold text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topSellingArtisans.map((a: any, i: number) => (
                      <tr key={i} className="bg-slate-800 border-b border-slate-700 hover:bg-slate-700/50 transition-colors">
                        <td className="px-4 py-3 text-slate-500 font-mono text-xs">{i + 1}</td>
                        <td className="px-4 py-3 font-medium text-white">{a.artisanName}</td>
                        <td className="px-4 py-3 text-right text-violet-300 font-semibold">{a.totalSold}</td>
                        <td className="px-4 py-3 text-right">{a.totalOrders}</td>
                        <td className="px-4 py-3 text-right text-emerald-400 font-semibold">{formatCurrency(a.totalRevenue || 0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-500">
                <Store className="h-8 w-8 opacity-30" />
                <p className="text-sm">No artisan orders in this period</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
