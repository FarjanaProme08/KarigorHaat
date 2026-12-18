"use client";

import { useEffect, useState, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { use } from "react";
import {
    ArrowLeft,
    User,
    Mail,
    Phone,
    Calendar,
    Shield,
    ShieldCheck,
    ShieldX,
    ShoppingBag,
    DollarSign,
    Loader2,
    Save,
    MapPin,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Clock,
    Package,
    Key,
    Send,
    Copy,
    FileText,
    Eye,
    EyeOff,
    RefreshCw,
    MessageSquare,
    UserCheck,
    UserX,
    CreditCard,
    Fingerprint,
    X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Separator } from "@/components/ui/separator";

// ============================================================================
// Types
// ============================================================================

interface UserDetails {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    mobile?: string;
    roles: string[];
    status: string;
    isEmailVerified: boolean;
    isMobileVerified: boolean;
    isBlocked: boolean;
    profile?: {
        avatar?: { url: string };
        bio?: string;
    };
    nidInfo?: {
        nidNumber: string;
        frontImage?: { url: string };
        backImage?: { url: string };
        verificationStatus: string;
        verifiedAt?: string;
    };
    artisanMetadata?: {
        displayName?: string;
    };
    address?: {
        street?: string;
        city?: string;
        district?: string;
        country?: string;
    };
    createdAt: string;
    lastLoginAt?: string;
    lastSeen?: string;
    stats: {
        totalOrders: number;
        totalSpend: number;
    };
}

interface Order {
    _id: string;
    code: string;
    status: string;
    paymentStatus: string;
    totals: { grandTotal: { amount: number } };
    createdAt: string;
    items: { productTitle: string }[];
}

// ============================================================================
// Constants
// ============================================================================

const ORDER_STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    PENDING: { color: "bg-amber-500/10 text-amber-500", icon: Clock, label: "Pending" },
    PROCESSING: { color: "bg-blue-500/10 text-blue-500", icon: Clock, label: "Processing" },
    SHIPPED: { color: "bg-purple-500/10 text-purple-500", icon: Package, label: "Shipped" },
    DELIVERED: { color: "bg-emerald-500/10 text-emerald-500", icon: CheckCircle2, label: "Delivered" },
    CANCELED: { color: "bg-red-500/10 text-red-500", icon: XCircle, label: "Canceled" },
};

const KYC_STATUS_CONFIG: Record<string, { color: string; bgColor: string; icon: any; label: string }> = {
    VERIFIED: { color: "text-emerald-400", bgColor: "bg-emerald-500/10 border-emerald-500/30", icon: ShieldCheck, label: "Verified" },
    PENDING: { color: "text-amber-400", bgColor: "bg-amber-500/10 border-amber-500/30", icon: Shield, label: "Pending Review" },
    REJECTED: { color: "text-red-400", bgColor: "bg-red-500/10 border-red-500/30", icon: ShieldX, label: "Rejected" },
    NONE: { color: "text-muted-foreground", bgColor: "bg-muted border-border", icon: Shield, label: "No KYC Data" },
};

const STATUS_COLORS: Record<string, string> = {
    ACTIVE: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    INACTIVE: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20",
    SUSPENDED: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    PENDING_VERIFICATION: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    DELETED: "bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20", // Kept DELETED for consistency
};

const ROLE_COLORS: Record<string, string> = {
    ADMIN: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
    ARTISAN: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
    BUYER: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    COURIER_PARTNER: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
    SUPPORT_AGENT: "bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20",
};

// ============================================================================
// Main Component
// ============================================================================

export default function AdminUserDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { data: session } = useSession();

    const [user, setUser] = useState<UserDetails | null>(null);
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionLoading, setActionLoading] = useState<string | null>(null);

    // Edit Form State
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        mobile: "",
        status: "",
        role: "",
    });

    // KYC Manual Entry State
    const [kycForm, setKycForm] = useState({
        nidNumber: "",
        verificationStatus: "VERIFIED",
    });

    // Password Reset Dialog
    const [showPasswordDialog, setShowPasswordDialog] = useState(false);
    const [tempPassword, setTempPassword] = useState("");
    const [showTempPassword, setShowTempPassword] = useState(false);

    // Custom Email Dialog
    const [showEmailDialog, setShowEmailDialog] = useState(false);
    const [emailForm, setEmailForm] = useState({
        subject: "",
        body: "",
    });

    // New state for the "Edit Account" dialog
    const [editForm, setEditForm] = useState({
        status: "",
        role: "",
    });
    const [isUpdating, setIsUpdating] = useState(false);

    // ========================================================================
    // Data Fetching
    // ========================================================================

    const fetchData = useCallback(async () => {
        try {
            const userRes = await fetch(`/api/admin/users/${id}`);
            const userData = await userRes.json();

            if (userRes.ok) {
                const u = userData.data.user;
                setUser(u);
                setFormData({
                    firstName: u.firstName,
                    lastName: u.lastName,
                    mobile: u.mobile || "",
                    status: u.status || "ACTIVE",
                    role: u.roles[0] || "BUYER",
                });
                setEditForm({
                    status: u.status || "ACTIVE",
                    role: u.roles[0] || "BUYER",
                });
                if (u.nidInfo) {
                    setKycForm({
                        nidNumber: u.nidInfo.nidNumber || "",
                        verificationStatus: u.nidInfo.verificationStatus || "PENDING",
                    });
                }

                // Fetch orders if buyer
                if (u.roles.includes("BUYER")) {
                    const ordersRes = await fetch(`/api/orders?buyerId=${id}&limit=10`);
                    const ordersData = await ordersRes.json();
                    if (ordersRes.ok) {
                        setOrders(ordersData.data?.orders || []);
                    }
                }
            } else {
                toast.error(userData.message || "Failed to load user");
            }
        } catch (error) {
            toast.error("Error loading data");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // ========================================================================
    // Actions
    // ========================================================================

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetch(`/api/admin/users/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    firstName: formData.firstName,
                    lastName: formData.lastName,
                    mobile: formData.mobile,
                    status: formData.status,
                    roles: [formData.role],
                }),
            });

            const data = await res.json();
            if (res.ok) {
                toast.success("User updated successfully");
                setUser(data.data.user);
            } else {
                toast.error(data.message || "Update failed");
            }
        } catch (error) {
            toast.error("Failed to update user");
        } finally {
            setSaving(false);
        }
    };

    const handleUpdateUser = async () => {
        setIsUpdating(true);
        try {
            const res = await fetch(`/api/admin/users/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    status: editForm.status,
                    roles: [editForm.role],
                }),
            });

            const data = await res.json();
            if (res.ok) {
                toast.success("User account updated successfully");
                setUser(data.data.user);
                // Close dialog or refresh data
            } else {
                toast.error(data.message || "Account update failed");
            }
        } catch (error) {
            toast.error("Failed to update user account");
        } finally {
            setIsUpdating(false);
        }
    };

    const handleUserAction = async (action: string, value?: string, extra?: Record<string, string>) => {
        setActionLoading(action);
        try {
            const res = await fetch("/api/admin/users", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: id, action, value, ...extra }),
            });
            const data = await res.json();

            if (data.success) {
                if (action === "resetPassword" && data.data?.temporaryPassword) {
                    setTempPassword(data.data.temporaryPassword);
                    setShowPasswordDialog(true);
                }
                toast.success(data.message);
                fetchData();
            } else {
                toast.error(data.error || "Action failed");
            }
        } catch (error) {
            toast.error("Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    const handleKycSubmit = async () => {
        if (!kycForm.nidNumber.trim()) {
            toast.error("NID number is required");
            return;
        }
        setActionLoading("kyc");
        try {
            const res = await fetch("/api/admin/kyc", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: id,
                    nidNumber: kycForm.nidNumber,
                    verificationStatus: kycForm.verificationStatus,
                }),
            });
            const data = await res.json();
            if (data.success) {
                toast.success(data.message);
                fetchData();
            } else {
                toast.error(data.error || "Failed to update KYC");
            }
        } catch (error) {
            toast.error("Failed to update KYC");
        } finally {
            setActionLoading(null);
        }
    };

    const handleKycAction = async (action: "verify" | "reject") => {
        setActionLoading(action);
        try {
            const res = await fetch("/api/admin/kyc", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userId: id, action }),
            });
            const data = await res.json();
            if (data.success) {
                toast.success(data.message);
                fetchData();
            } else {
                toast.error(data.error || "Action failed");
            }
        } catch (error) {
            toast.error("Action failed");
        } finally {
            setActionLoading(null);
        }
    };

    const handleSendCustomEmail = async () => {
        if (!emailForm.subject.trim() || !emailForm.body.trim()) {
            toast.error("Subject and body are required");
            return;
        }
        setActionLoading("email");
        try {
            const res = await fetch("/api/admin/users", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: id,
                    action: "sendCustomEmail",
                    subject: emailForm.subject,
                    htmlBody: emailForm.body.replace(/\n/g, "<br/>"),
                }),
            });
            const data = await res.json();
            if (data.success) {
                toast.success(data.message);
                setShowEmailDialog(false);
                setEmailForm({ subject: "", body: "" });
            } else {
                toast.error(data.error || "Failed to send email");
            }
        } catch (error) {
            toast.error("Failed to send email");
        } finally {
            setActionLoading(null);
        }
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast.success("Copied to clipboard!");
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(amount);
    };

    // ========================================================================
    // Render
    // ========================================================================

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!user) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <AlertCircle className="h-12 w-12 text-muted-foreground/50" />
                <p className="text-muted-foreground">User not found</p>
                <Button variant="link" onClick={() => router.back()}>Go Back</Button>
            </div>
        );
    }

    const Initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`;
    const kycStatus = user.nidInfo?.verificationStatus || "NONE";
    const kycConfig = KYC_STATUS_CONFIG[kycStatus] || KYC_STATUS_CONFIG.NONE;
    const KycIcon = kycConfig.icon;

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
                <div className="flex items-center gap-4">
                    <Link href="/admin/users">
                        <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                    </Link>
                    <Avatar className="h-16 w-16 border-2 border-border">
                        <AvatarImage src={user.profile?.avatar?.url} />
                        <AvatarFallback className="bg-muted text-muted-foreground text-lg">{Initials}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2 flex-wrap">
                            {user.artisanMetadata?.displayName || `${user.firstName} ${user.lastName}`}
                            <Badge variant="outline" className={`text-xs ${STATUS_COLORS[user.status] || ""}`}>
                                {user.status.replace(/_/g, " ")}
                            </Badge>
                        </h1>
                        <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground flex-wrap">
                            {user.email && (
                                <span className="flex items-center gap-1">
                                    <Mail className="h-3 w-3" /> {user.email}
                                    {user.isEmailVerified && <CheckCircle2 className="h-3 w-3 text-emerald-500" />}
                                </span>
                            )}
                            {user.mobile && (
                                <span className="flex items-center gap-1">
                                    <Phone className="h-3 w-3" /> {user.mobile}
                                </span>
                            )}
                            <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Joined {new Date(user.createdAt).toLocaleDateString()}
                            </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                            {user.roles.map((role) => (
                                <Badge key={role} variant="outline" className={`text-xs ${ROLE_COLORS[role] || ""}`}>
                                    {role}
                                </Badge>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card className="bg-card border-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Orders</CardTitle>
                        <ShoppingBag className="h-4 w-4 text-purple-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">{user.stats?.totalOrders || 0}</div>
                    </CardContent>
                </Card>
                <Card className="bg-card border-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Spent</CardTitle>
                        <DollarSign className="h-4 w-4 text-emerald-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-foreground">
                            ৳{(user.stats?.totalSpend || 0).toLocaleString()}
                        </div>
                    </CardContent>
                </Card>
                <Card className="bg-card border-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">KYC Status</CardTitle>
                        <KycIcon className={`h-4 w-4 ${kycConfig.color}`} />
                    </CardHeader>
                    <CardContent>
                        <div className={`text-lg font-medium ${kycConfig.color}`}>{kycConfig.label}</div>
                    </CardContent>
                </Card>
                <Card className="bg-card border-border">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Last Seen</CardTitle>
                        <Clock className="h-4 w-4 text-blue-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-medium text-foreground">
                            {user.lastSeen ? new Date(user.lastSeen).toLocaleDateString() : "—"}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="profile" className="w-full">
                <TabsList className="bg-muted border border-border w-full justify-start h-12 overflow-x-auto">
                    <TabsTrigger value="profile" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <User className="h-4 w-4 mr-1.5" /> Profile
                    </TabsTrigger>
                    <TabsTrigger value="kyc" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <Fingerprint className="h-4 w-4 mr-1.5" /> KYC
                    </TabsTrigger>
                    <TabsTrigger value="account" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <Key className="h-4 w-4 mr-1.5" /> Account Actions
                    </TabsTrigger>
                    <TabsTrigger value="orders" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                        <ShoppingBag className="h-4 w-4 mr-1.5" /> Orders
                    </TabsTrigger>
                </TabsList>

                {/* ====== Profile Tab ====== */}
                <TabsContent value="profile" className="mt-6 space-y-6">
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground">Personal Information</CardTitle>
                            <CardDescription>Manage user&apos;s personal details and account settings.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">First Name</Label>
                                    <Input
                                        value={formData.firstName}
                                        onChange={(e) => setFormData(p => ({ ...p, firstName: e.target.value }))}
                                        className="bg-background border-border text-foreground"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Last Name</Label>
                                    <Input
                                        value={formData.lastName}
                                        onChange={(e) => setFormData(p => ({ ...p, lastName: e.target.value }))}
                                        className="bg-background border-border text-foreground"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Email (Read-only)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input value={user.email || "N/A"} disabled className="bg-muted/50 border-border text-muted-foreground" />
                                        {user.isEmailVerified ? (
                                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/30 shrink-0">Verified</Badge>
                                        ) : (
                                            <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/30 shrink-0">Unverified</Badge>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Phone</Label>
                                    <Input
                                        value={formData.mobile}
                                        onChange={(e) => setFormData(p => ({ ...p, mobile: e.target.value }))}
                                        className="bg-background border-border text-foreground"
                                        placeholder="+880..."
                                    />
                                </div>
                            </div>

                            <Separator className="bg-border my-4" />

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Account Role</Label>
                                    <Select
                                        value={formData.role}
                                        onValueChange={(v) => setFormData(p => ({ ...p, role: v }))}
                                    >
                                        <SelectTrigger className="bg-background border-border text-foreground">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="BUYER">Buyer</SelectItem>
                                            <SelectItem value="ARTISAN">Artisan</SelectItem>
                                            <SelectItem value="ADMIN">Admin</SelectItem>
                                            <SelectItem value="SUPPORT_AGENT">Support Agent</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-muted-foreground">Status</Label>
                                    <Select
                                        value={formData.status}
                                        onValueChange={(v) => setFormData(p => ({ ...p, status: v }))}
                                    >
                                        <SelectTrigger className="bg-background border-border text-foreground">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="ACTIVE">Active</SelectItem>
                                            <SelectItem value="PENDING_VERIFICATION">Pending Verification</SelectItem>
                                            <SelectItem value="SUSPENDED">Suspended</SelectItem>
                                            <SelectItem value="DELETED">Deleted</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="pt-4 flex justify-end">
                                <Button
                                    onClick={handleSave}
                                    className="bg-primary hover:bg-primary/90 text-primary-foreground"
                                    disabled={saving}
                                >
                                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Changes
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ====== KYC Tab ====== */}
                <TabsContent value="kyc" className="mt-6 space-y-6">
                    {/* Current KYC Status */}
                    <Card className="bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground flex items-center gap-2">
                                <Fingerprint className="h-5 w-5 text-primary" />
                                KYC Verification Status
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className={`p-4 rounded-lg border ${kycConfig.bgColor}`}>
                                <div className="flex items-center gap-3">
                                    <KycIcon className={`h-8 w-8 ${kycConfig.color}`} />
                                    <div>
                                        <p className={`text-lg font-semibold ${kycConfig.color}`}>{kycConfig.label}</p>
                                        {user.nidInfo?.nidNumber && (
                                            <p className="text-sm text-muted-foreground font-mono mt-0.5">
                                                NID: {user.nidInfo.nidNumber}
                                            </p>
                                        )}
                                        {user.nidInfo?.verifiedAt && (
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Verified on {new Date(user.nidInfo.verifiedAt).toLocaleString()}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* NID Images */}
                            {user.nidInfo && (user.nidInfo.frontImage?.url || user.nidInfo.backImage?.url) && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                                    {user.nidInfo.frontImage?.url && (
                                        <div className="space-y-2">
                                            <p className="text-sm text-slate-400 font-medium">NID Front</p>
                                            <a href={user.nidInfo.frontImage.url} target="_blank" rel="noopener noreferrer" className="block group">
                                                <img src={user.nidInfo.frontImage.url} alt="NID Front" className="w-full h-48 object-cover rounded-lg border border-slate-700 group-hover:border-purple-500 transition-colors" />
                                            </a>
                                        </div>
                                    )}
                                    {user.nidInfo.backImage?.url && (
                                        <div className="space-y-2">
                                            <p className="text-sm text-slate-400 font-medium">NID Back</p>
                                            <a href={user.nidInfo.backImage.url} target="_blank" rel="noopener noreferrer" className="block group">
                                                <img src={user.nidInfo.backImage.url} alt="NID Back" className="w-full h-48 object-cover rounded-lg border border-slate-700 group-hover:border-purple-500 transition-colors" />
                                            </a>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Verify / Reject Buttons */}
                            {user.nidInfo && user.nidInfo.verificationStatus === "PENDING" && (
                                <div className="flex gap-2 mt-4 pt-4 border-t border-slate-700">
                                    <Button
                                        onClick={() => handleKycAction("verify")}
                                        disabled={actionLoading === "verify"}
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                        {actionLoading === "verify" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                                        Verify KYC
                                    </Button>
                                    <Button
                                        variant="destructive"
                                        onClick={() => handleKycAction("reject")}
                                        disabled={actionLoading === "reject"}
                                    >
                                        {actionLoading === "reject" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <ShieldX className="h-4 w-4 mr-2" />}
                                        Reject KYC
                                    </Button>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    {/* Manual KYC Entry */}
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <FileText className="h-5 w-5 text-purple-400" />
                                {user.nidInfo ? "Update KYC Data" : "Add KYC Manually"}
                            </CardTitle>
                            <CardDescription>
                                {user.nidInfo
                                    ? "Modify the existing KYC information for this user."
                                    : "Manually add NID information and set verification status."
                                }
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-slate-300">NID Number</Label>
                                    <Input
                                        value={kycForm.nidNumber}
                                        onChange={(e) => setKycForm(p => ({ ...p, nidNumber: e.target.value }))}
                                        className="bg-slate-900 border-slate-600 text-white font-mono"
                                        placeholder="Enter NID number..."
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300">Verification Status</Label>
                                    <Select
                                        value={kycForm.verificationStatus}
                                        onValueChange={(v) => setKycForm(p => ({ ...p, verificationStatus: v }))}
                                    >
                                        <SelectTrigger className="bg-slate-900 border-slate-600 text-white">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="VERIFIED">Verified</SelectItem>
                                            <SelectItem value="PENDING">Pending</SelectItem>
                                            <SelectItem value="REJECTED">Rejected</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="flex justify-end">
                                <Button
                                    onClick={handleKycSubmit}
                                    disabled={actionLoading === "kyc" || !kycForm.nidNumber.trim()}
                                    className="bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                    {actionLoading === "kyc" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                                    {user.nidInfo ? "Update KYC" : "Add KYC"}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ====== Account Actions Tab ====== */}
                <TabsContent value="account" className="mt-6 space-y-6">
                    {/* Password Management */}
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Key className="h-5 w-5 text-purple-400" />
                                Password Management
                            </CardTitle>
                            <CardDescription>
                                Reset the user&apos;s password manually or send them a password reset email.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-700 space-y-3">
                                    <div className="flex items-center gap-2 text-white font-medium">
                                        <RefreshCw className="h-4 w-4 text-amber-400" />
                                        Reset Password
                                    </div>
                                    <p className="text-sm text-slate-400">
                                        Generate a temporary password. You&apos;ll be able to copy and share it with the user.
                                    </p>
                                    <Button
                                        onClick={() => handleUserAction("resetPassword")}
                                        disabled={actionLoading === "resetPassword"}
                                        className="bg-amber-600 hover:bg-amber-700 text-white w-full"
                                    >
                                        {actionLoading === "resetPassword" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Key className="h-4 w-4 mr-2" />}
                                        Generate Temp Password
                                    </Button>
                                </div>

                                <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-700 space-y-3">
                                    <div className="flex items-center gap-2 text-white font-medium">
                                        <Mail className="h-4 w-4 text-blue-400" />
                                        Send Reset Email
                                    </div>
                                    <p className="text-sm text-slate-400">
                                        Send a password reset OTP to the user&apos;s registered email address.
                                    </p>
                                    <Button
                                        onClick={() => handleUserAction("sendResetEmail")}
                                        disabled={actionLoading === "sendResetEmail" || !user.email}
                                        className="bg-blue-600 hover:bg-blue-700 text-white w-full"
                                    >
                                        {actionLoading === "sendResetEmail" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                                        Send Reset Email
                                    </Button>
                                    {!user.email && (
                                        <p className="text-xs text-red-400">User has no email address</p>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Email Communication */}
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <MessageSquare className="h-5 w-5 text-purple-400" />
                                Email Communication
                            </CardTitle>
                            <CardDescription>
                                Send a custom email directly to this user.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="p-4 rounded-lg bg-slate-900/50 border border-slate-700 space-y-3">
                                <p className="text-sm text-slate-400">
                                    Compose and send a custom email to <span className="text-white font-medium">{user.email || "No email"}</span>
                                </p>
                                <Button
                                    onClick={() => setShowEmailDialog(true)}
                                    disabled={!user.email}
                                    className="bg-purple-600 hover:bg-purple-700 text-white"
                                >
                                    <MessageSquare className="h-4 w-4 mr-2" />
                                    Compose Email
                                </Button>
                                {!user.email && (
                                    <p className="text-xs text-red-400">User has no email address</p>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Quick Status Actions */}
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white flex items-center gap-2">
                                <Shield className="h-5 w-5 text-purple-400" />
                                Quick Actions
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-wrap gap-3">
                                {user.status === "ACTIVE" ? (
                                    <Button
                                        variant="outline"
                                        className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10"
                                        onClick={() => handleUserAction("updateStatus", "SUSPENDED")}
                                        disabled={actionLoading === "updateStatus"}
                                    >
                                        <UserX className="h-4 w-4 mr-2" />
                                        Suspend User
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10"
                                        onClick={() => handleUserAction("updateStatus", "ACTIVE")}
                                        disabled={actionLoading === "updateStatus"}
                                    >
                                        <UserCheck className="h-4 w-4 mr-2" />
                                        Activate User
                                    </Button>
                                )}
                                {user.status !== "DELETED" && (
                                    <Button
                                        variant="outline"
                                        className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                                        onClick={() => {
                                            if (confirm("Are you sure you want to delete this user? This action cannot be undone.")) {
                                                handleUserAction("updateStatus", "DELETED");
                                            }
                                        }}
                                        disabled={actionLoading === "updateStatus"}
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Delete User
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ====== Orders Tab ====== */}
                <TabsContent value="orders" className="mt-6">
                    <Card className="bg-slate-800/50 border-slate-700">
                        <CardHeader>
                            <CardTitle className="text-white">Recent Orders</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {orders.length > 0 ? (
                                    orders.map((order) => {
                                        const statusConfig = ORDER_STATUS_CONFIG[order.status] || ORDER_STATUS_CONFIG.PENDING;
                                        const StatusIcon = statusConfig.icon;
                                        return (
                                            <div key={order._id} className="flex flex-col sm:flex-row items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-700 hover:border-slate-500 transition-colors">
                                                <div className="flex items-center gap-4 w-full sm:w-auto">
                                                    <div className="h-10 w-10 bg-slate-800 rounded-full flex items-center justify-center shrink-0">
                                                        <ShoppingBag className="h-5 w-5 text-slate-400" />
                                                    </div>
                                                    <div>
                                                        <Link href={`/admin/orders/${order._id}`} className="font-medium text-white hover:text-purple-400 transition-colors">
                                                            {order.code}
                                                        </Link>
                                                        <p className="text-sm text-slate-400">
                                                            {new Date(order.createdAt).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end mt-4 sm:mt-0">
                                                    <Badge className={`${statusConfig.color} border-0`}>
                                                        <StatusIcon className="h-3 w-3 mr-1" />
                                                        {statusConfig.label}
                                                    </Badge>
                                                    <div className="text-right">
                                                        <p className="font-bold text-white">৳{order.totals?.grandTotal?.amount?.toLocaleString() || "0"}</p>
                                                        <p className="text-xs text-slate-500">{order.paymentStatus}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-center py-12 text-slate-500">
                                        <ShoppingBag className="h-12 w-12 mx-auto mb-4 opacity-20" />
                                        <p>No orders found for this user</p>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* ====== Temp Password Dialog ====== */}
            <Dialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
                <DialogContent className="bg-slate-800 border-slate-700">
                    <DialogHeader>
                        <DialogTitle className="text-white flex items-center gap-2">
                            <Key className="h-5 w-5 text-amber-400" />
                            Temporary Password Generated
                        </DialogTitle>
                        <DialogDescription className="text-slate-400">
                            Share this temporary password with the user. They should change it after logging in.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="p-4 bg-slate-900 rounded-lg border border-slate-700">
                            <div className="flex items-center justify-between">
                                <code className="text-lg font-mono text-amber-400">
                                    {showTempPassword ? tempPassword : "•".repeat(tempPassword.length)}
                                </code>
                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setShowTempPassword(!showTempPassword)}
                                        className="text-slate-400 hover:text-white"
                                    >
                                        {showTempPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => copyToClipboard(tempPassword)}
                                        className="text-slate-400 hover:text-white"
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                            <p className="text-xs text-amber-300">
                                This password will only be shown once. Make sure to copy it before closing.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            onClick={() => {
                                copyToClipboard(tempPassword);
                                setShowPasswordDialog(false);
                                setTempPassword("");
                                setShowTempPassword(false);
                            }}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                            <Copy className="h-4 w-4 mr-2" />
                            Copy & Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ====== Custom Email Dialog ====== */}
            <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
                <DialogContent className="bg-slate-800 border-slate-700 max-w-lg">
                    <DialogHeader>
                        <DialogTitle className="text-white flex items-center gap-2">
                            <MessageSquare className="h-5 w-5 text-purple-400" />
                            Send Custom Email
                        </DialogTitle>
                        <DialogDescription className="text-slate-400">
                            Send an email to <span className="text-white">{user.email}</span>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label className="text-slate-300">Subject</Label>
                            <Input
                                value={emailForm.subject}
                                onChange={(e) => setEmailForm(p => ({ ...p, subject: e.target.value }))}
                                className="bg-slate-900 border-slate-600 text-white"
                                placeholder="Email subject..."
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-slate-300">Message Body</Label>
                            <Textarea
                                value={emailForm.body}
                                onChange={(e) => setEmailForm(p => ({ ...p, body: e.target.value }))}
                                className="bg-slate-900 border-slate-600 text-white min-h-[160px]"
                                placeholder="Write your message here..."
                            />
                            <p className="text-xs text-slate-500">Line breaks will be preserved. The email will be wrapped in the KarigorHaat brand template.</p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="ghost"
                            onClick={() => setShowEmailDialog(false)}
                            className="text-slate-400 hover:text-white"
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleSendCustomEmail}
                            disabled={actionLoading === "email" || !emailForm.subject.trim() || !emailForm.body.trim()}
                            className="bg-purple-600 hover:bg-purple-700 text-white"
                        >
                            {actionLoading === "email" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Send className="h-4 w-4 mr-2" />}
                            Send Email
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
