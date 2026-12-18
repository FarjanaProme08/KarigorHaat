"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Search,
  Filter,
  MoreVertical,
  Edit,
  Trash2,
  Shield,
  ShieldCheck,
  ShieldX,
  UserCheck,
  UserX,
  ChevronLeft,
  ChevronRight,
  User,
  Mail,
  Phone,
  Calendar,
  X,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface UserItem {
  _id: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  email?: string;
  mobile?: string;
  roles: string[];
  status: string;
  isEmailVerified: boolean;
  isMobileVerified: boolean;
  kycStatus: string;
  avatar?: { url: string };
  createdAt: string;
}

interface UsersData {
  users: UserItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    roles: Record<string, number>;
    statuses: Record<string, number>;
  };
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_COLORS: Record<string, string> = {
  ACTIVE:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400",
  PENDING_VERIFICATION:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  SUSPENDED: "bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400",
  DELETED: "bg-gray-100 text-gray-500 dark:bg-gray-500/10 dark:text-gray-400",
};

const ROLE_COLORS: Record<string, string> = {
  ADMIN:
    "bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400",
  ARTISAN:
    "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  BUYER: "bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
  COURIER_PARTNER:
    "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-400",
  SUPPORT_AGENT:
    "bg-pink-100 text-pink-700 dark:bg-pink-500/10 dark:text-pink-400",
};

const KYC_CONFIG: Record<string, { color: string; icon: any }> = {
  VERIFIED: { color: "text-emerald-500", icon: ShieldCheck },
  PENDING: { color: "text-amber-500", icon: Shield },
  REJECTED: { color: "text-red-500", icon: ShieldX },
  NONE: { color: "text-gray-400", icon: Shield },
};

// ============================================================================
// Main Component
// ============================================================================

function AdminUsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<UsersData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to fetch users");
      }
    } catch (error) {
      toast.error("Failed to fetch users");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (search) {
        params.set("search", search);
      } else {
        params.delete("search");
      }
      params.delete("page");
      router.push(`/admin/users?${params.toString()}`);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Update filter
  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/admin/users?${params.toString()}`);
  };

  // Handle user action
  const handleAction = async (
    userId: string,
    action: string,
    value?: string,
  ) => {
    setActionLoading(userId);
    try {
      const res = await fetch("/api/admin/users", {
        method: action === "delete" ? "DELETE" : "PATCH",
        headers: { "Content-Type": "application/json" },
        body:
          action === "delete"
            ? undefined
            : JSON.stringify({ userId, action, value }),
      });

      if (action === "delete") {
        const deleteRes = await fetch(`/api/admin/users?userId=${userId}`, {
          method: "DELETE",
        });
        const json = await deleteRes.json();
        if (json.success) {
          toast.success("User deleted");
          fetchUsers();
        } else {
          toast.error(json.error);
        }
      } else {
        const json = await res.json();
        if (json.success) {
          toast.success(json.message);
          fetchUsers();
        } else {
          toast.error(json.error);
        }
      }
    } catch (error) {
      toast.error("Action failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/users?${params.toString()}`);
  };

  const clearFilters = () => {
    setSearch("");
    router.push("/admin/users");
  };

  const hasFilters =
    searchParams.get("search") ||
    searchParams.get("role") ||
    searchParams.get("status") ||
    searchParams.get("kycStatus");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Users</h1>
        <p className="text-muted-foreground mt-1">
          Manage all users in the system
        </p>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by name, email, phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Role Filter */}
          <Select
            value={searchParams.get("role") || "all"}
            onValueChange={(v) => updateFilter("role", v)}
          >
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="BUYER">Buyers</SelectItem>
              <SelectItem value="ARTISAN">Artisans</SelectItem>
              <SelectItem value="ADMIN">Admins</SelectItem>
              <SelectItem value="SUPPORT_AGENT">Support Agents</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={searchParams.get("status") || "all"}
            onValueChange={(v) => updateFilter("status", v)}
          >
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="ACTIVE">Active</SelectItem>
              <SelectItem value="PENDING_VERIFICATION">Pending</SelectItem>
              <SelectItem value="SUSPENDED">Suspended</SelectItem>
            </SelectContent>
          </Select>

          {/* KYC Filter */}
          <Select
            value={searchParams.get("kycStatus") || "all"}
            onValueChange={(v) => updateFilter("kycStatus", v)}
          >
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground">
              <SelectValue placeholder="KYC Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All KYC</SelectItem>
              <SelectItem value="VERIFIED">Verified</SelectItem>
              <SelectItem value="PENDING">Pending</SelectItem>
              <SelectItem value="REJECTED">Rejected</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Results count */}
        {data && (
          <p className="mt-4 text-sm text-muted-foreground">
            Showing{" "}
            <span className="text-foreground font-medium">
              {data.users.length}
            </span>{" "}
            of{" "}
            <span className="text-foreground font-medium">
              {data.pagination.total}
            </span>{" "}
            users
          </p>
        )}
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : data?.users.length === 0 ? (
          <div className="p-8 text-center">
            <User className="h-12 w-12 mx-auto text-muted/30 mb-4" />
            <p className="text-muted-foreground">No users found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    User
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    Contact
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    Roles
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    Status
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    KYC
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    Joined
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.users.map((user) => {
                  const kycConfig =
                    KYC_CONFIG[user.kycStatus] || KYC_CONFIG.NONE;
                  const KycIcon = kycConfig.icon;

                  return (
                    <tr
                      key={user._id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-foreground font-medium">
                            {user.avatar?.url ? (
                              <img
                                src={user.avatar.url}
                                alt=""
                                className="h-10 w-10 rounded-full object-cover"
                              />
                            ) : (
                              (user.firstName?.[0] || "") +
                                (user.lastName?.[0] || "") || "?"
                            )}
                          </div>
                          <div>
                            <p className="text-foreground font-medium">
                              {user.displayName ||
                                `${user.firstName || ""} ${
                                  user.lastName || ""
                                }`.trim() ||
                                "Unknown"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              ID: {user._id?.slice(-8) || "N/A"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="space-y-1 text-sm">
                          {user.email && (
                            <div className="flex items-center gap-1.5 text-foreground/80">
                              <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                              {user.email}
                              {user.isEmailVerified && (
                                <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </div>
                          )}
                          {user.mobile && (
                            <div className="flex items-center gap-1.5 text-foreground/80">
                              <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                              {user.mobile}
                              {user.isMobileVerified && (
                                <UserCheck className="h-3.5 w-3.5 text-emerald-500" />
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(user.roles || []).map((role) => (
                            <Badge
                              key={role}
                              className={`text-xs ${
                                ROLE_COLORS[role] || "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {role}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          className={`text-xs ${
                            STATUS_COLORS[user.status] || "bg-gray-100"
                          }`}
                        >
                          {user.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div
                          className={`flex items-center gap-1.5 text-sm ${kycConfig.color}`}
                        >
                          <KycIcon className="h-4 w-4" />
                          {user.kycStatus}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(user.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-muted-foreground hover:text-foreground"
                              disabled={actionLoading === user._id}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent
                            align="end"
                            className="bg-card border-border"
                          >
                            <DropdownMenuItem
                              className="text-foreground hover:bg-muted"
                              onClick={() =>
                                router.push(`/admin/users/${user._id}`)
                              }
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit User
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-border" />
                            {user.status === "ACTIVE" ? (
                              <DropdownMenuItem
                                className="text-amber-600 dark:text-amber-400 hover:bg-muted"
                                onClick={() =>
                                  handleAction(
                                    user._id,
                                    "updateStatus",
                                    "SUSPENDED",
                                  )
                                }
                              >
                                <UserX className="h-4 w-4 mr-2" />
                                Suspend User
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                className="text-emerald-600 dark:text-emerald-400 hover:bg-muted"
                                onClick={() =>
                                  handleAction(
                                    user._id,
                                    "updateStatus",
                                    "ACTIVE",
                                  )
                                }
                              >
                                <UserCheck className="h-4 w-4 mr-2" />
                                Activate User
                              </DropdownMenuItem>
                            )}
                            {user.kycStatus === "PENDING" && (
                              <>
                                <DropdownMenuItem
                                  className="text-emerald-400 hover:bg-slate-700"
                                  onClick={() =>
                                    handleAction(user._id, "verifyKyc")
                                  }
                                >
                                  <ShieldCheck className="h-4 w-4 mr-2" />
                                  Verify KYC
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  className="text-red-600 dark:text-red-400 hover:bg-muted"
                                  onClick={() =>
                                    handleAction(user._id, "rejectKyc")
                                  }
                                >
                                  <ShieldX className="h-4 w-4 mr-2" />
                                  Reject KYC
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuSeparator className="bg-border" />
                            <DropdownMenuItem
                              className="text-red-600 dark:text-red-400 hover:bg-muted"
                              onClick={() => handleAction(user._id, "delete")}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete User
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
          <div className="px-4 py-3 border-t border-border flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Page {data.pagination.page} of {data.pagination.totalPages}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page - 1)}
                disabled={data.pagination.page === 1}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function AdminUsersPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <AdminUsersPage />
    </Suspense>
  );
}
