"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  ShoppingCart,
  CreditCard,
  HeadphonesIcon,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Palette,
  FileText,
  User,
  Calendar,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface StatsData {
  stats: {
    users: { total: number; change: number };
    orders: { total: number; change: number };
    revenue: { total: number; change: number };
    tickets: { open: number; urgent: number };
  };
  charts?: {
    revenue: { date: string; amount: number }[];
    users: { date: string; count: number }[];
  };
  pending: {
    kyc: number;
    fraudAlerts: number;
    customOrders: number;
  };
  overview: {
    portfolios: { total: number; public: number };
  };
  recentActivity: {
    users: { _id: string; name: string; roles: string[]; createdAt: string }[];
    orders: {
      _id: string;
      orderNumber: string;
      status: string;
      // Use unknown or specific structure instead of any if possible, 
      // or at least a specific object type to satisfy lint
      total: { grandTotal: { amount: number } } | number;
      createdAt: string;
    }[];
  };
}

// ============================================================================
// Components
// ============================================================================

function StatCard({
  label,
  value,
  change,
  icon: Icon,
  href,
  color,
  loading,
}: {
  label: string;
  value: string;
  change?: number;
  icon: LucideIcon;
  href: string;
  color: string;
  loading?: boolean;
}) {
  return (
    <Link
      href={href}
      className="bg-card rounded-xl border border-border p-5 hover:border-accent transition-all group"
    >
      <div className="flex items-start justify-between">
        <div
          className={`h-10 w-10 rounded-lg ${color} flex items-center justify-center`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        {change !== undefined && (
          <span
            className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${change >= 0
              ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
              : "bg-red-500/20 text-red-600 dark:text-red-400"
              }`}
          >
            {change >= 0 ? (
              <TrendingUp className="h-3 w-3" />
            ) : (
              <TrendingDown className="h-3 w-3" />
            )}
            {change >= 0 ? "+" : ""}
            {change}%
          </span>
        )}
      </div>
      {loading ? (
        <div className="mt-4 h-8 w-20 bg-muted rounded animate-pulse" />
      ) : (
        <p className="mt-4 text-2xl font-bold text-foreground">{value}</p>
      )}
      <p className="text-sm text-muted-foreground">{label}</p>
    </Link>
  );
}

function PendingActionCard({
  label,
  count,
  href,
  icon: Icon,
  color,
}: {
  label: string;
  count: number;
  href: string;
  icon: LucideIcon;
  color: string;
}) {
  if (count === 0) return null;

  return (
    <Link
      href={href}
      className={`flex items-center justify-between p-3 rounded-lg ${color}/10 border border-transparent hover:border-${color.replace('bg-', '')}/30 hover:bg-${color.replace('bg-', '')}/5 transition-colors`}
    >
      <div className="flex items-center gap-3">
        <div
          className={`h-8 w-8 rounded-full ${color}/20 flex items-center justify-center`}
        >
          <Icon className={`h-4 w-4 ${color.replace("bg-", "text-")}`} />
        </div>
        <span className="text-sm text-foreground font-medium">{label}</span>
      </div>
      <span
        className={`text-xs font-semibold ${color.replace(
          "bg-",
          "text-"
        )} ${color}/20 px-2 py-1 rounded-full`}
      >
        {count} pending
      </span>
    </Link>
  );
}

// ============================================================================
// Main Component
// ============================================================================

export default function AdminDashboardPage() {
  const [data, setData] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch("/api/admin/stats");
        const json = await res.json();
        if (json.success) {
          setData(json.data);
        } else {
          toast.error(json.error || "Failed to load dashboard");
        }
      } catch (error) {
        toast.error("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat("en-BD").format(num);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome to the admin panel</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Users"
          value={formatNumber(data?.stats.users.total || 0)}
          change={data?.stats.users.change}
          icon={Users}
          href="/admin/users"
          color="bg-blue-500"
          loading={loading}
        />
        <StatCard
          label="Orders"
          value={formatNumber(data?.stats.orders.total || 0)}
          change={data?.stats.orders.change}
          icon={ShoppingCart}
          href="/admin/orders"
          color="bg-emerald-500"
          loading={loading}
        />
        <StatCard
          label="Revenue"
          value={formatCurrency(data?.stats.revenue.total || 0)}
          change={data?.stats.revenue.change}
          icon={CreditCard}
          href="/admin/payments"
          color="bg-purple-500"
          loading={loading}
        />
        <StatCard
          label="Open Tickets"
          value={formatNumber(data?.stats.tickets.open || 0)}
          icon={HeadphonesIcon}
          href="/admin/support-tickets"
          color="bg-amber-500"
          loading={loading}
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "Manage Users", href: "/admin/users", icon: Users },
            { label: "View Orders", href: "/admin/orders", icon: ShoppingCart },
            {
              label: "Support Tickets",
              href: "/admin/support-tickets",
              icon: HeadphonesIcon,
            },
            { label: "Portfolios", href: "/admin/portfolios", icon: Palette },
          ].map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.label}
                href={action.href}
                className="flex items-center gap-3 p-4 rounded-lg bg-muted/30 hover:bg-muted/60 transition-colors group border border-transparent hover:border-border"
              >
                <Icon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground">
                  {action.label}
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground/50 ml-auto group-hover:text-purple-600 dark:group-hover:text-purple-400" />
              </Link>
            );
          })}
        </div>
      </div>
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">Revenue Overview</h2>
          <div className="h-[300px] w-full">
            {loading ? (
              <div className="h-full w-full bg-muted animate-pulse rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data?.charts?.revenue || []}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => {
                      const date = new Date(value);
                      return `${date.getDate()}/${date.getMonth() + 1}`;
                    }}
                  />
                  <YAxis
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `৳${value / 1000}k`}
                  />
                  <Tooltip
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    formatter={(value: number | undefined) => [`৳${(value || 0).toLocaleString()}`, 'Revenue']}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorRevenue)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* User Growth Chart */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">New Users</h2>
          <div className="h-[300px] w-full">
            {loading ? (
              <div className="h-full w-full bg-muted animate-pulse rounded-lg" />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.charts?.users || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="currentColor" className="text-border" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => {
                      const date = new Date(value);
                      return `${date.getDate()}/${date.getMonth() + 1}`;
                    }}
                  />
                  <YAxis
                    stroke="currentColor"
                    className="text-muted-foreground"
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'currentColor', opacity: 0.1 }}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                    itemStyle={{ color: 'hsl(var(--foreground))' }}
                    labelFormatter={(label) => new Date(label).toLocaleDateString()}
                  />
                  <Bar
                    dataKey="count"
                    fill="#3b82f6"
                    radius={[4, 4, 0, 0]}
                    name="New Users"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Actions */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Pending Actions
          </h2>
          <div className="space-y-3">
            {loading ? (
              <>
                <div className="h-14 bg-slate-700/50 rounded-lg animate-pulse" />
                <div className="h-14 bg-slate-700/50 rounded-lg animate-pulse" />
              </>
            ) : (
              <>
                <PendingActionCard
                  label="KYC Verifications Pending"
                  count={data?.pending.kyc || 0}
                  href="/admin/kyc-verification"
                  icon={Users}
                  color="bg-amber-500"
                />
                <PendingActionCard
                  label="Urgent Support Tickets"
                  count={data?.stats.tickets.urgent || 0}
                  href="/admin/support-tickets?priority=URGENT"
                  icon={HeadphonesIcon}
                  color="bg-red-500"
                />
                <PendingActionCard
                  label="Fraud Alerts"
                  count={data?.pending.fraudAlerts || 0}
                  href="/admin/fraud-alerts"
                  icon={AlertTriangle}
                  color="bg-red-500"
                />

                <PendingActionCard
                  label="Active Custom Orders"
                  count={data?.pending.customOrders || 0}
                  href="/admin/custom-orders"
                  icon={FileText}
                  color="bg-purple-500"
                />

                {!data?.pending.kyc &&
                  !data?.pending.fraudAlerts &&
                  !data?.pending.customOrders && (
                    <p className="text-center text-muted-foreground py-4">
                      No pending actions
                    </p>
                  )}
              </>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Recent Users
          </h2>
          <div className="space-y-3">
            {loading ? (
              <>
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-12 bg-slate-700/50 rounded-lg animate-pulse"
                  />
                ))}
              </>
            ) : !data?.recentActivity?.users ||
              data.recentActivity.users.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No recent users</p>
            ) : (
              data.recentActivity.users.map((user) => (
                <div
                  key={user._id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-muted/40 border border-transparent hover:border-border transition-colors shadow-xs"
                >
                  <div className="h-9 w-9 rounded-full bg-muted flex items-center justify-center">
                    <User className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground font-medium truncate">{user.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {user.roles.join(", ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {new Date(user.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
            <Link
              href="/admin/users"
              className="flex items-center justify-center gap-2 text-sm text-purple-600 dark:text-purple-400 hover:underline pt-2"
            >
              View all users <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
