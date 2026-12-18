"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Shield,
  ShieldCheck,
  ShieldX,
  User,
  Mail,
  Phone,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Check,
  X,
  ExternalLink,
  FileText,
  Plus,
  Search,
  Loader2,
  Fingerprint,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface KycUser {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  mobile?: string;
  avatar?: { url: string };
  nidInfo: {
    nidNumber: string;
    frontImage?: { url: string };
    backImage?: { url: string };
    verificationStatus: string;
    verifiedAt?: string;
  };
  createdAt: string;
}

interface KycData {
  users: KycUser[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  counts: Record<string, number>;
}

interface UserSearchResult {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  mobile?: string;
  kycStatus: string;
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CONFIG: Record<
  string,
  { color: string; icon: any; label: string }
> = {
  PENDING: {
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
    icon: Shield,
    label: "Pending",
  },
  VERIFIED: {
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
    icon: ShieldCheck,
    label: "Verified",
  },
  REJECTED: {
    color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
    icon: ShieldX,
    label: "Rejected",
  },
};

// ============================================================================
// Main Component
// ============================================================================

function KycVerificationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<KycData | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [previewUser, setPreviewUser] = useState<KycUser | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  // Manual KYC Entry Dialog
  const [showManualDialog, setShowManualDialog] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userSearchResults, setUserSearchResults] = useState<UserSearchResult[]>([]);
  const [userSearchLoading, setUserSearchLoading] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserSearchResult | null>(null);
  const [manualKycForm, setManualKycForm] = useState({
    nidNumber: "",
    verificationStatus: "VERIFIED",
  });

  const currentStatus = searchParams.get("status") || "PENDING";

  // Fetch KYC data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/admin/kyc?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to fetch data");
      }
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Search users for manual KYC
  useEffect(() => {
    if (!userSearch.trim() || userSearch.length < 2) {
      setUserSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setUserSearchLoading(true);
      try {
        const res = await fetch(`/api/admin/users?search=${encodeURIComponent(userSearch)}&limit=8`);
        const json = await res.json();
        if (json.success) {
          setUserSearchResults(json.data.users || []);
        }
      } catch (error) {
        // silent
      } finally {
        setUserSearchLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [userSearch]);

  // Update status filter
  const setStatusFilter = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === "all") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    params.delete("page");
    router.push(`/admin/kyc-verification?${params.toString()}`);
  };

  // Handle verify/reject
  const handleAction = async (userId: string, action: "verify" | "reject") => {
    setActionLoading(userId);
    try {
      const res = await fetch("/api/admin/kyc", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          action,
          ...(action === "reject" && rejectionReason ? { rejectionReason } : {}),
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message);
        fetchData();
        setPreviewUser(null);
        setRejectionReason("");
      } else {
        toast.error(json.error);
      }
    } catch (error) {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Manual KYC submission
  const handleManualKycSubmit = async () => {
    if (!selectedUser) {
      toast.error("Please select a user");
      return;
    }
    if (!manualKycForm.nidNumber.trim()) {
      toast.error("NID number is required");
      return;
    }
    setActionLoading("manual");
    try {
      const res = await fetch("/api/admin/kyc", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: selectedUser._id,
          nidNumber: manualKycForm.nidNumber,
          verificationStatus: manualKycForm.verificationStatus,
        }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message);
        setShowManualDialog(false);
        setSelectedUser(null);
        setUserSearch("");
        setManualKycForm({ nidNumber: "", verificationStatus: "VERIFIED" });
        fetchData();
      } else {
        toast.error(json.error);
      }
    } catch (error) {
      toast.error("Failed to add KYC data");
    } finally {
      setActionLoading(null);
    }
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/kyc-verification?${params.toString()}`);
  };

  // Render pagination info
  const renderPaginationInfo = () => {
    if (!data || data.pagination.total === 0) return null;
    const { page, limit, total } = data.pagination;
    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    return (
      <span className="text-sm text-muted-foreground">
        Showing <span className="text-foreground font-medium">{start}–{end}</span> of{" "}
        <span className="text-foreground font-medium">{total}</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">KYC Verification</h1>
          <p className="text-muted-foreground mt-1">
            Review and verify user identity documents
          </p>
        </div>
        <Button
          onClick={() => setShowManualDialog(true)}
          className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
        >
          <Plus className="h-4 w-4 mr-2" />
          Manual KYC Entry
        </Button>
      </div>

      {/* Status Tabs + Counts */}
      <div className="flex flex-wrap gap-2">
        {[
          { value: "PENDING", label: "Pending", count: data?.counts.PENDING },
          { value: "VERIFIED", label: "Verified", count: data?.counts.VERIFIED },
          { value: "REJECTED", label: "Rejected", count: data?.counts.REJECTED },
          { value: "all", label: "All" },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusFilter(tab.value)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all border ${
              currentStatus === tab.value ||
              (tab.value === "PENDING" && !searchParams.get("status"))
                ? "bg-primary text-primary-foreground border-primary shadow-md"
                : "bg-muted text-muted-foreground border-border hover:bg-muted/80"
            }`}
          >
            {tab.label}
            {tab.count !== undefined && (
              <span
                className={`px-1.5 py-0.5 rounded text-xs ${
                  currentStatus === tab.value ? "bg-primary-foreground/20" : "bg-background/50"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Results Count */}
      {data && data.pagination.total > 0 && (
        <div className="text-sm text-muted-foreground">
          {renderPaginationInfo()}
        </div>
      )}

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-8 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : data?.users.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">No KYC submissions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    User
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    NID Number
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Submitted
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.users.map((user) => {
                  const statusConfig =
                    STATUS_CONFIG[user.nidInfo.verificationStatus] ||
                    STATUS_CONFIG.PENDING;
                  const StatusIcon = statusConfig.icon;

                  return (
                    <tr
                      key={user._id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-foreground font-medium border border-border">
                            {user.avatar?.url ? (
                              <img
                                src={user.avatar.url}
                                alt=""
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              (user.firstName?.[0] || "") + (user.lastName?.[0] || "")
                            )}
                          </div>
                          <div>
                            <p className="text-foreground font-medium">
                              {user.firstName} {user.lastName}
                            </p>
                            <p className="text-xs text-muted-foreground font-mono">
                              ID: {user._id?.slice(-8)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-foreground font-mono text-sm font-medium">
                          {user.nidInfo.nidNumber}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1 text-sm">
                          {user.email && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <Mail className="h-3.5 w-3.5 text-muted-foreground/50" />
                              {user.email}
                            </div>
                          )}
                          {user.mobile && (
                            <div className="flex items-center gap-1.5 text-muted-foreground">
                              <Phone className="h-3.5 w-3.5 text-muted-foreground/50" />
                              {user.mobile}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-[10px] font-bold ${statusConfig.color} border px-2 py-0.5`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusConfig.label.toUpperCase()}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setPreviewUser(user)}
                            className="text-muted-foreground hover:text-foreground hover:bg-muted"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {user.nidInfo.verificationStatus === "PENDING" && (
                            <>
                              <Button
                                size="sm"
                                onClick={() => handleAction(user._id, "verify")}
                                disabled={actionLoading === user._id}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleAction(user._id, "reject")}
                                disabled={actionLoading === user._id}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {data && data.pagination.totalPages > 1 && (
          <div className="px-4 py-3 border-t border-border flex items-center justify-between bg-muted/20">
            <p className="text-sm text-muted-foreground">
              Page <span className="text-foreground font-medium">{data.pagination.page}</span> of <span className="text-foreground font-medium">{data.pagination.totalPages}</span>
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(1)}
                disabled={data.pagination.page === 1}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                First
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page - 1)}
                disabled={data.pagination.page === 1}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              {/* Page numbers */}
              {Array.from({ length: Math.min(5, data.pagination.totalPages) }, (_, i) => {
                const startPage = Math.max(1, Math.min(data.pagination.page - 2, data.pagination.totalPages - 4));
                const pageNum = startPage + i;
                if (pageNum > data.pagination.totalPages) return null;
                return (
                  <Button
                    key={pageNum}
                    variant="ghost"
                    size="sm"
                    onClick={() => goToPage(pageNum)}
                    className={`min-w-[32px] h-8 rounded-md ${
                      pageNum === data.pagination.page
                        ? "bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm"
                        : "text-muted-foreground hover:text-foreground hover:bg-muted"
                    }`}
                  >
                    {pageNum}
                  </Button>
                );
              })}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.totalPages)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                Last
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* ====== Preview Dialog ====== */}
      <Dialog open={!!previewUser} onOpenChange={() => { setPreviewUser(null); setRejectionReason(""); }}>
        <DialogContent className="bg-card border-border max-w-2xl text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground">KYC Documents</DialogTitle>
          </DialogHeader>
          {previewUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-muted/50 rounded-lg border border-border">
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-lg border border-primary/20">
                  {previewUser.firstName?.[0]}
                  {previewUser.lastName?.[0]}
                </div>
                <div>
                  <p className="text-foreground font-medium">
                    {previewUser.firstName} {previewUser.lastName}
                  </p>
                  <p className="text-muted-foreground text-sm font-mono">
                    NID: {previewUser.nidInfo.nidNumber}
                  </p>
                </div>
                <Badge className={`ml-auto text-[10px] font-bold border ${STATUS_CONFIG[previewUser.nidInfo.verificationStatus]?.color || ""}`}>
                  {previewUser.nidInfo.verificationStatus}
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <p className="text-muted-foreground font-medium uppercase tracking-wider text-xs">
                    Front Image
                  </p>
                  {previewUser.nidInfo.frontImage?.url ? (
                    <a
                      href={previewUser.nidInfo.frontImage.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative group"
                    >
                      <img
                        src={previewUser.nidInfo.frontImage.url}
                        alt="NID Front"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <ExternalLink className="h-6 w-6 text-white" />
                      </div>
                    </a>
                  ) : (
                    <div className="h-48 bg-slate-900 rounded-lg flex items-center justify-center">
                      <p className="text-slate-500">No image</p>
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  <p className="text-muted-foreground font-medium uppercase tracking-wider text-xs">
                    Back Image
                  </p>
                  {previewUser.nidInfo.backImage?.url ? (
                    <a
                      href={previewUser.nidInfo.backImage.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block relative group"
                    >
                      <img
                        src={previewUser.nidInfo.backImage.url}
                        alt="NID Back"
                        className="w-full h-48 object-cover rounded-lg"
                      />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
                        <ExternalLink className="h-6 w-6 text-white" />
                      </div>
                    </a>
                  ) : (
                    <div className="h-48 bg-slate-900 rounded-lg flex items-center justify-center">
                      <p className="text-slate-500">No image</p>
                    </div>
                  )}
                </div>
              </div>

              {previewUser.nidInfo.verificationStatus === "PENDING" && (
                <div className="space-y-4 pt-4 border-t border-border">
                  <div className="space-y-2">
                    <Label className="text-foreground">Rejection Reason (Optional)</Label>
                    <Textarea
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="bg-background border-border text-foreground"
                      placeholder="Provide a reason if rejecting..."
                      rows={2}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="destructive"
                      onClick={() => handleAction(previewUser._id, "reject")}
                      disabled={actionLoading === previewUser._id}
                    >
                      {actionLoading === previewUser._id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <X className="h-4 w-4 mr-2" />}
                      Reject
                    </Button>
                    <Button
                      onClick={() => handleAction(previewUser._id, "verify")}
                      disabled={actionLoading === previewUser._id}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      {actionLoading === previewUser._id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                      Verify
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ====== Manual KYC Entry Dialog ====== */}
      <Dialog open={showManualDialog} onOpenChange={(open) => {
        setShowManualDialog(open);
        if (!open) {
          setSelectedUser(null);
          setUserSearch("");
          setUserSearchResults([]);
          setManualKycForm({ nidNumber: "", verificationStatus: "VERIFIED" });
        }
      }}>
        <DialogContent className="bg-card border-border max-w-lg text-foreground">
          <DialogHeader>
            <DialogTitle className="text-foreground flex items-center gap-2">
              <Fingerprint className="h-5 w-5 text-primary" />
              Manual KYC Entry
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Search for a user and manually add their KYC data.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* User Search */}
            <div className="space-y-2">
              <Label className="text-foreground">Search User</Label>
              {selectedUser ? (
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg border border-primary/30">
                  <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-medium text-sm">
                    {selectedUser.firstName?.[0]}{selectedUser.lastName?.[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-foreground text-sm font-medium">
                      {selectedUser.firstName} {selectedUser.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedUser.email || selectedUser.mobile || selectedUser._id}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => { setSelectedUser(null); setUserSearch(""); }}
                    className="text-muted-foreground hover:text-foreground h-6 w-6 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="bg-background border-border text-foreground pl-10"
                    placeholder="Search by name, email, or phone..."
                  />
                  {userSearchLoading && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground animate-spin" />
                  )}
                </div>
              )}

              {/* Search Results */}
              {!selectedUser && userSearchResults.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-card divide-y divide-border shadow-lg">
                  {userSearchResults.map((u) => (
                    <button
                      key={u._id}
                      onClick={() => { setSelectedUser(u); setUserSearchResults([]); }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-muted transition-colors text-left"
                    >
                      <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-foreground font-medium text-sm">
                        {u.firstName?.[0]}{u.lastName?.[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-foreground text-sm font-medium truncate">
                          {u.firstName} {u.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {u.email || u.mobile}
                        </p>
                      </div>
                      <Badge className={`text-xs shrink-0 ${
                        u.kycStatus === "VERIFIED" ? "bg-emerald-500/10 text-emerald-400" :
                        u.kycStatus === "PENDING" ? "bg-amber-500/10 text-amber-400" :
                        u.kycStatus === "REJECTED" ? "bg-red-500/10 text-red-400" :
                        "bg-slate-500/10 text-slate-400"
                      }`}>
                        {u.kycStatus || "NONE"}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* NID Number */}
            <div className="space-y-2">
              <Label className="text-foreground">NID Number</Label>
              <Input
                value={manualKycForm.nidNumber}
                onChange={(e) => setManualKycForm(p => ({ ...p, nidNumber: e.target.value }))}
                className="bg-background border-border text-foreground font-mono"
                placeholder="Enter NID number..."
              />
            </div>

            {/* Verification Status */}
            <div className="space-y-2">
              <Label className="text-foreground">Verification Status</Label>
              <Select
                value={manualKycForm.verificationStatus}
                onValueChange={(v) => setManualKycForm(p => ({ ...p, verificationStatus: v }))}
              >
                <SelectTrigger className="bg-background border-border text-foreground">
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
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setShowManualDialog(false)}
              className="text-slate-400 hover:text-white"
            >
              Cancel
            </Button>
            <Button
              onClick={handleManualKycSubmit}
              disabled={actionLoading === "manual" || !selectedUser || !manualKycForm.nidNumber.trim()}
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              {actionLoading === "manual" ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <UserPlus className="h-4 w-4 mr-2" />}
              Add KYC
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function KycVerificationPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <div className="animate-spin h-8 w-8 border-4 border-purple-500 border-t-transparent rounded-full" />
        </div>
      }
    >
      <KycVerificationPage />
    </Suspense>
  );
}
