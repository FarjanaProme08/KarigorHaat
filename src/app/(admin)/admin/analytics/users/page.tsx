"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card";
import {
    Users,
    UserPlus,
    ShieldCheck,
    Smartphone,
    Mail,
    Loader2,
    Activity,
    ArrowRight,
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
    AreaChart,
    Area,
} from "recharts";

// ============================================================================
// Types
// ============================================================================

interface AnalyticsData {
    totalUsers: number;
    newSignups: number;
    statusDistribution: { status: string; count: number }[];
    roleDistribution: { role: string; count: number }[];
    kycDistribution: { kycStatus: string; count: number }[];
    registrationTrend: { date: string; count: number }[];
    verificationStats: { emailVerified: number; mobileVerified: number };
}

// ============================================================================
// Constants
// ============================================================================

const ROLE_COLORS: Record<string, string> = {
    BUYER: "#818cf8",
    ARTISAN: "#f59e0b",
    ADMIN: "#a78bfa",
    COURIER_PARTNER: "#fb923c",
    SUPPORT_AGENT: "#f472b6",
};

const STATUS_COLORS: Record<string, string> = {
    ACTIVE: "#34d399",
    PENDING_VERIFICATION: "#fbbf24",
    SUSPENDED: "#f87171",
};

const KYC_COLORS: Record<string, string> = {
    VERIFIED: "#34d399",
    PENDING: "#fbbf24",
    REJECTED: "#f87171",
    NONE: "#64748b",
};

const PIE_FALLBACK_COLORS = [
    "#818cf8",
    "#34d399",
    "#f59e0b",
    "#f87171",
    "#38bdf8",
    "#a78bfa",
    "#fb923c",
];

// ============================================================================
// Custom Tooltip
// ============================================================================

function CustomTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null;
    return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 shadow-xl">
            {label && (
                <p className="text-xs text-slate-400 mb-1">{label}</p>
            )}
            {payload.map((entry: any, i: number) => (
                <p key={i} className="text-sm font-medium text-white">
                    {entry.name}: <span style={{ color: entry.color }}>{entry.value}</span>
                </p>
            ))}
        </div>
    );
}

// ============================================================================
// Custom Pie Label
// ============================================================================

function renderPieLabel({ name, percent }: any) {
    if ((percent || 0) < 0.04) return null;
    return `${name} ${((percent || 0) * 100).toFixed(0)}%`;
}

// ============================================================================
// Main Component
// ============================================================================

const RANGE_OPTIONS = [
    { value: "7d", label: "7 Days" },
    { value: "30d", label: "30 Days" },
    { value: "all", label: "All Time" },
] as const;

export default function UserAnalyticsPage() {
    const [data, setData] = useState<AnalyticsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [range, setRange] = useState("30d");

    useEffect(() => {
        async function fetchAnalytics() {
            setLoading(true);
            try {
                const res = await fetch(`/api/admin/analytics/users?range=${range}`);
                const json = await res.json();
                if (json.success) {
                    setData(json.data);
                }
            } catch (error) {
                console.error("Failed to fetch user analytics:", error);
            } finally {
                setLoading(false);
            }
        }
        fetchAnalytics();
    }, [range]);

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[400px]">
                <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!data) {
        return (
            <div className="p-8 text-center text-slate-400">
                Failed to load user analytics data.
            </div>
        );
    }

    const activeUsers =
        data.statusDistribution.find((s) => s.status === "ACTIVE")?.count || 0;

    const rangeLabel = RANGE_OPTIONS.find((r) => r.value === range)?.label || "30 Days";

    return (
        <div className="space-y-8">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">User Analytics</h1>
                    <p className="text-slate-400 mt-1">
                        User demographics, growth, and verification metrics ({rangeLabel})
                    </p>
                </div>
                <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1 border border-slate-700">
                    {RANGE_OPTIONS.map((opt) => (
                        <button
                            key={opt.value}
                            onClick={() => setRange(opt.value)}
                            className={`px-3 py-1.5 rounded-md text-sm font-medium transition-all ${range === opt.value
                                ? "bg-purple-500/20 text-purple-400 shadow-sm"
                                : "text-slate-400 hover:text-white"
                                }`}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Product Analytics Banner */}
            <Link
                href="/admin/analytics/tracking"
                className="flex items-center justify-between px-5 py-4 rounded-xl bg-purple-500/10 border border-purple-500/20 hover:bg-purple-500/20 transition-colors group"
            >
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                        <Activity className="h-5 w-5 text-purple-400" />
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-white">Product &amp; Behavior Analytics</p>
                        <p className="text-xs text-slate-400">Most viewed products, top searches, purchase trends &amp; more</p>
                    </div>
                </div>
                <ArrowRight className="h-4 w-4 text-purple-400 group-hover:translate-x-1 transition-transform" />
            </Link>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                    label="Total Users"
                    value={data.totalUsers}
                    icon={Users}
                    iconColor="text-purple-400"
                    bgColor="bg-purple-500/10"
                />
                <KpiCard
                    label="Active Users"
                    value={activeUsers}
                    icon={ShieldCheck}
                    iconColor="text-emerald-400"
                    bgColor="bg-emerald-500/10"
                />
                <KpiCard
                    label={`New Signups (${rangeLabel})`}
                    value={data.newSignups}
                    icon={UserPlus}
                    iconColor="text-sky-400"
                    bgColor="bg-sky-500/10"
                />
                <KpiCard
                    label="Email Verified"
                    value={data.verificationStats.emailVerified}
                    icon={Mail}
                    iconColor="text-amber-400"
                    bgColor="bg-amber-500/10"
                    subtitle={`${data.totalUsers > 0 ? ((data.verificationStats.emailVerified / data.totalUsers) * 100).toFixed(1) : 0}%`}
                />
            </div>

            {/* Registration Trend */}
            <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                    <CardTitle className="text-white">Registration Trend</CardTitle>
                    <CardDescription className="text-slate-400">
                        Daily new user registrations ({rangeLabel})
                    </CardDescription>
                </CardHeader>
                <CardContent className="h-[300px]">
                    {data.registrationTrend.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart
                                data={data.registrationTrend}
                                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                            >
                                <defs>
                                    <linearGradient
                                        id="colorSignups"
                                        x1="0"
                                        y1="0"
                                        x2="0"
                                        y2="1"
                                    >
                                        <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid
                                    strokeDasharray="3 3"
                                    stroke="#334155"
                                    vertical={false}
                                />
                                <XAxis
                                    dataKey="date"
                                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                                    tickFormatter={(value) => {
                                        const d = new Date(value);
                                        return `${d.getDate()}/${d.getMonth() + 1}`;
                                    }}
                                    stroke="#475569"
                                />
                                <YAxis
                                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                                    allowDecimals={false}
                                    stroke="#475569"
                                />
                                <RechartsTooltip content={<CustomTooltip />} />
                                <Area
                                    type="monotone"
                                    dataKey="count"
                                    name="Signups"
                                    stroke="#818cf8"
                                    strokeWidth={2}
                                    fill="url(#colorSignups)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <EmptyState />
                    )}
                </CardContent>
            </Card>

            {/* Distribution Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Role Distribution */}
                <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                        <CardTitle className="text-white">Role Distribution</CardTitle>
                        <CardDescription className="text-slate-400">
                            Breakdown of users by assigned role
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="h-[320px]">
                        {data.roleDistribution.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data.roleDistribution}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        innerRadius={50}
                                        dataKey="count"
                                        nameKey="role"
                                        label={renderPieLabel}
                                        labelLine={false}
                                    >
                                        {data.roleDistribution.map((entry, index) => (
                                            <Cell
                                                key={`role-${index}`}
                                                fill={
                                                    ROLE_COLORS[entry.role] ||
                                                    PIE_FALLBACK_COLORS[index % PIE_FALLBACK_COLORS.length]
                                                }
                                            />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip content={<CustomTooltip />} />
                                    <Legend
                                        wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyState />
                        )}
                    </CardContent>
                </Card>

                {/* Status Distribution */}
                <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                        <CardTitle className="text-white">Account Status</CardTitle>
                        <CardDescription className="text-slate-400">
                            Users by account status
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="h-[320px]">
                        {data.statusDistribution.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={data.statusDistribution}
                                    margin={{ top: 5, right: 20, left: 0, bottom: 5 }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        stroke="#334155"
                                        vertical={false}
                                    />
                                    <XAxis
                                        dataKey="status"
                                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                                        tickFormatter={(value) =>
                                            value.replace(/_/g, " ").replace(/\b\w/g, (c: string) => c)
                                        }
                                        stroke="#475569"
                                    />
                                    <YAxis
                                        tick={{ fontSize: 11, fill: "#94a3b8" }}
                                        allowDecimals={false}
                                        stroke="#475569"
                                    />
                                    <RechartsTooltip content={<CustomTooltip />} />
                                    <Bar dataKey="count" name="Users" radius={[6, 6, 0, 0]} barSize={48}>
                                        {data.statusDistribution.map((entry, index) => (
                                            <Cell
                                                key={`status-${index}`}
                                                fill={
                                                    STATUS_COLORS[entry.status] ||
                                                    PIE_FALLBACK_COLORS[index % PIE_FALLBACK_COLORS.length]
                                                }
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyState />
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* KYC & Verification Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* KYC Distribution */}
                <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                        <CardTitle className="text-white">KYC Verification</CardTitle>
                        <CardDescription className="text-slate-400">
                            Users by KYC verification status
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="h-[320px]">
                        {data.kycDistribution.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={data.kycDistribution}
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={100}
                                        innerRadius={50}
                                        dataKey="count"
                                        nameKey="kycStatus"
                                        label={renderPieLabel}
                                        labelLine={false}
                                    >
                                        {data.kycDistribution.map((entry, index) => (
                                            <Cell
                                                key={`kyc-${index}`}
                                                fill={
                                                    KYC_COLORS[entry.kycStatus] ||
                                                    PIE_FALLBACK_COLORS[index % PIE_FALLBACK_COLORS.length]
                                                }
                                            />
                                        ))}
                                    </Pie>
                                    <RechartsTooltip content={<CustomTooltip />} />
                                    <Legend
                                        wrapperStyle={{ fontSize: "12px", color: "#94a3b8" }}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyState />
                        )}
                    </CardContent>
                </Card>

                {/* Verification Stats Card */}
                <Card className="bg-slate-800/50 border-slate-700">
                    <CardHeader>
                        <CardTitle className="text-white">Verification Overview</CardTitle>
                        <CardDescription className="text-slate-400">
                            Email and mobile verification rates
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 pt-2">
                        <VerificationBar
                            label="Email Verified"
                            icon={Mail}
                            verified={data.verificationStats.emailVerified}
                            total={data.totalUsers}
                            color="bg-purple-500"
                            trackColor="bg-purple-500/20"
                        />
                        <VerificationBar
                            label="Mobile Verified"
                            icon={Smartphone}
                            verified={data.verificationStats.mobileVerified}
                            total={data.totalUsers}
                            color="bg-sky-500"
                            trackColor="bg-sky-500/20"
                        />

                        {/* Summary stats */}
                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-700">
                            <div className="text-center">
                                <p className="text-2xl font-bold text-white">
                                    {data.totalUsers > 0
                                        ? (
                                            (data.verificationStats.emailVerified /
                                                data.totalUsers) *
                                            100
                                        ).toFixed(1)
                                        : 0}
                                    %
                                </p>
                                <p className="text-xs text-slate-400 mt-1">Email Rate</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-white">
                                    {data.totalUsers > 0
                                        ? (
                                            (data.verificationStats.mobileVerified /
                                                data.totalUsers) *
                                            100
                                        ).toFixed(1)
                                        : 0}
                                    %
                                </p>
                                <p className="text-xs text-slate-400 mt-1">Mobile Rate</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// ============================================================================
// Sub-components
// ============================================================================

function KpiCard({
    label,
    value,
    icon: Icon,
    iconColor,
    bgColor,
    subtitle,
}: {
    label: string;
    value: number;
    icon: any;
    iconColor: string;
    bgColor: string;
    subtitle?: string;
}) {
    return (
        <Card className="bg-slate-800/50 border-slate-700">
            <CardContent className="p-5">
                <div className="flex items-center justify-between">
                    <div>
                        <p className="text-sm text-slate-400">{label}</p>
                        <p className="text-2xl font-bold text-white mt-1">
                            {value.toLocaleString()}
                        </p>
                        {subtitle && (
                            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                        )}
                    </div>
                    <div className={`h-12 w-12 rounded-xl ${bgColor} flex items-center justify-center`}>
                        <Icon className={`h-6 w-6 ${iconColor}`} />
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}

function VerificationBar({
    label,
    icon: Icon,
    verified,
    total,
    color,
    trackColor,
}: {
    label: string;
    icon: any;
    verified: number;
    total: number;
    color: string;
    trackColor: string;
}) {
    const pct = total > 0 ? (verified / total) * 100 : 0;
    return (
        <div className="space-y-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-slate-400" />
                    <span className="text-sm text-slate-300">{label}</span>
                </div>
                <span className="text-sm font-medium text-white">
                    {verified.toLocaleString()} / {total.toLocaleString()}
                </span>
            </div>
            <div className={`h-2.5 rounded-full ${trackColor} overflow-hidden`}>
                <div
                    className={`h-full rounded-full ${color} transition-all duration-700 ease-out`}
                    style={{ width: `${pct}%` }}
                />
            </div>
        </div>
    );
}

function EmptyState() {
    return (
        <div className="h-full flex items-center justify-center text-slate-500">
            Not enough data
        </div>
    );
}
