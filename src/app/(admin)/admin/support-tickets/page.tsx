"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { io, Socket } from "socket.io-client";
import {
  Search,
  Filter,
  MoreVertical,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  MessageSquare,
  User,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  ArrowRight,
  X,
  Paperclip,
  ExternalLink,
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetClose,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

import { ChatWindow } from "@/components/chat/ChatWindow";

// ============================================================================
// Types
// ============================================================================

interface TicketUser {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  profile?: {
    avatar?: {
      url: string;
    };
  };
}

interface SupportTicket {
  _id: string;
  code: string;
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  category: string;
  openedById: TicketUser;
  assignedToId?: TicketUser;
  conversationThreadId?: string;
  createdAt: string;
  attachments?: {
    url: string;
    filename?: string;
    mimeType?: string;
  }[];
}

// ... existing code for TicketsData and constants ...
interface TicketsData {
  tickets: SupportTicket[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CONFIG: Record<string, { color: string; icon: any }> = {
  OPEN: { color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: AlertCircle },
  IN_PROGRESS: { color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400", icon: Clock },
  ON_HOLD: { color: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400", icon: Clock },
  RESOLVED: { color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400", icon: CheckCircle2 },
  CLOSED: { color: "bg-muted text-muted-foreground dark:bg-muted/50 dark:text-muted-foreground", icon: XCircle },
};

const PRIORITY_CONFIG: Record<string, string> = {
  LOW: "bg-muted text-muted-foreground border-border",
  MEDIUM: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  HIGH: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  URGENT: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20",
};

// ============================================================================
// Main Component
// ============================================================================

function SupportTicketsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();

  const [data, setData] = useState<TicketsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(
    null,
  );
  const [adminUsers, setAdminUsers] = useState<TicketUser[]>([]);

  // Date filters state
  const [startDate, setStartDate] = useState(
    searchParams.get("startDate") || "",
  );
  const [endDate, setEndDate] = useState(searchParams.get("endDate") || "");

  // Fetch tickets
  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(
        `/api/admin/support-tickets?${params.toString()}`,
      );
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        toast.error(json.error || "Failed to fetch tickets");
      }
    } catch (error) {
      toast.error("Failed to fetch tickets");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Real-time: listen for new tickets via WebSocket
  useEffect(() => {
    const token = (session as any)?.token || (session as any)?.accessToken;
    if (!token) return;

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:4000";
    const socket = io(wsUrl, {
      auth: { token },
      transports: ["polling", "websocket"],
      reconnection: true,
    });

    const handleNewTicket = (data: { ticket: any }) => {
      toast.info(`New ticket: ${data.ticket?.code || ""}`, {
        description: data.ticket?.subject || "A new support ticket was created",
      });
      fetchTickets();
    };

    socket.on("ticket:new", handleNewTicket);

    return () => {
      socket.off("ticket:new", handleNewTicket);
      socket.disconnect();
    };
  }, [session, fetchTickets]);

  // Fetch admin/support users for assignment dropdown
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/admin/users?role=ADMIN&limit=50");
        const json = await res.json();
        const users = json?.data?.users || json?.users || [];
        // Also fetch support agents
        const res2 = await fetch(
          "/api/admin/users?role=SUPPORT_AGENT&limit=50",
        );
        const json2 = await res2.json();
        const agents = json2?.data?.users || json2?.users || [];
        setAdminUsers(
          [...users, ...agents].map((u: any) => ({
            _id: u._id,
            firstName: u.firstName,
            lastName: u.lastName,
            email: u.email,
            profile: u.profile,
          })),
        );
      } catch {}
    })();
  }, []);

  // Debounced search and Date Pickers
  useEffect(() => {
    const timer = setTimeout(() => {
      const params = new URLSearchParams(searchParams.toString());
      if (search) {
        params.set("search", search);
      } else {
        params.delete("search");
      }

      if (startDate) {
        params.set("startDate", startDate);
      } else {
        params.delete("startDate");
      }

      if (endDate) {
        params.set("endDate", endDate);
      } else {
        params.delete("endDate");
      }

      params.delete("page");
      router.push(`/admin/support-tickets?${params.toString()}`);
    }, 400);
    return () => clearTimeout(timer);
  }, [search, startDate, endDate]);

  // Update filter
  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/admin/support-tickets?${params.toString()}`);
  };

  // Handle ticket update
  const handleUpdate = async (
    ticketId: string,
    action: string,
    value: string,
  ) => {
    setActionLoading(ticketId);
    try {
      const res = await fetch("/api/admin/support-tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, action, value }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(json.message);
        fetchTickets();
        if (selectedTicket?._id === ticketId) {
          setSelectedTicket(json.data.ticket);
        }
      } else {
        toast.error(json.error);
      }
    } catch (error) {
      toast.error("Update failed");
    } finally {
      setActionLoading(null);
    }
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/support-tickets?${params.toString()}`);
  };

  const clearFilters = () => {
    setSearch("");
    setStartDate("");
    setEndDate("");
    router.push("/admin/support-tickets");
  };

  const hasFilters =
    searchParams.get("search") ||
    searchParams.get("status") ||
    searchParams.get("priority") ||
    searchParams.get("startDate") ||
    searchParams.get("endDate");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Support Tickets</h1>
        <p className="text-muted-foreground mt-1">
          Manage and resolve customer support inquiries
        </p>
      </div>

      {/* Filters */}
      <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-4 mb-4">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by code or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary shadow-inner"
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

          {/* Status Filter */}
          <Select
            value={searchParams.get("status") || "all"}
            onValueChange={(v) => updateFilter("status", v)}
          >
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground focus:ring-primary shadow-inner">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-foreground">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="OPEN">Open</SelectItem>
              <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
              <SelectItem value="ON_HOLD">On Hold</SelectItem>
              <SelectItem value="RESOLVED">Resolved</SelectItem>
              <SelectItem value="CLOSED">Closed</SelectItem>
            </SelectContent>
          </Select>

          {/* Priority Filter */}
          <Select
            value={searchParams.get("priority") || "all"}
            onValueChange={(v) => updateFilter("priority", v)}
          >
            <SelectTrigger className="w-[160px] bg-background border-border text-foreground focus:ring-primary shadow-inner">
              <SelectValue placeholder="All Priorities" />
            </SelectTrigger>
            <SelectContent className="bg-card border-border text-foreground">
              <SelectItem value="all">All Priorities</SelectItem>
              <SelectItem value="LOW">Low</SelectItem>
              <SelectItem value="MEDIUM">Medium</SelectItem>
              <SelectItem value="HIGH">High</SelectItem>
              <SelectItem value="URGENT">Urgent</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col lg:flex-row gap-4 items-center">
          {/* Start Date */}
          <div className="flex-1 max-w-[200px]">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary scheme-light dark:scheme-dark shadow-inner"
            />
          </div>
          <span className="text-muted-foreground font-medium">to</span>
          {/* End Date */}
          <div className="flex-1 max-w-[200px]">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate}
              className="w-full px-4 py-2.5 rounded-lg bg-background border border-border text-foreground focus:outline-none focus:ring-2 focus:ring-primary scheme-light dark:scheme-dark shadow-inner"
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground hover:bg-muted lg:ml-auto"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Results count */}
        {data && (
          <p className="mt-4 text-sm text-muted-foreground font-medium">
            Showing{" "}
            <span className="text-foreground font-bold">
              {data.tickets.length}
            </span>{" "}
            of{" "}
            <span className="text-foreground font-bold">
              {data.pagination.total}
            </span>{" "}
            tickets
          </p>
        )}
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 flex flex-col items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <p className="mt-4 text-sm text-muted-foreground font-medium">Loading tickets...</p>
          </div>
        ) : data?.tickets.length === 0 ? (
          <div className="p-12 text-center">
            <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/20 mb-4" />
            <p className="text-muted-foreground font-medium">No support tickets found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Code / Subject
                  </th>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Status
                  </th>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Priority
                  </th>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Opened By
                  </th>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Date
                  </th>
                  <th className="text-left px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Assigned To
                  </th>
                  <th className="text-right px-4 py-4 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.tickets.map((ticket) => {
                  const statusConfig =
                    STATUS_CONFIG[ticket.status] || STATUS_CONFIG.OPEN;
                  const StatusIcon = statusConfig.icon;
                  const priorityColor =
                    PRIORITY_CONFIG[ticket.priority] || "bg-gray-100";

                  return (
                    <tr
                      key={ticket._id}
                      className="hover:bg-muted/50 transition-colors cursor-pointer group"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <td className="px-4 py-3">
                        <div>
                          <p className="text-foreground font-bold group-hover:text-primary transition-colors line-clamp-1">
                            {ticket.subject}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono font-medium">
                            {ticket.code}
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge className={`text-xs border-none font-bold shadow-none ${statusConfig.color}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {ticket.status.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className={`text-[10px] font-black uppercase tracking-wider ${priorityColor}`}>
                          {ticket.priority}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          {ticket.openedById?.profile?.avatar?.url ? (
                            <img
                              src={ticket.openedById.profile.avatar.url}
                              alt="Avatar"
                              className="h-6 w-6 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-6 w-6 rounded-full bg-slate-700 flex items-center justify-center text-xs text-white">
                              {ticket.openedById.firstName?.[0]}
                              {ticket.openedById.lastName?.[0]}
                            </div>
                          )}
                          <span className="text-sm text-foreground font-medium">
                            {ticket.openedById.firstName}{" "}
                            {ticket.openedById.lastName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {ticket.assignedToId ? (
                          <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-purple-600 flex items-center justify-center text-[10px] text-white font-semibold shrink-0">
                              {ticket.assignedToId.firstName?.[0]}
                              {ticket.assignedToId.lastName?.[0]}
                            </div>
                            <span className="text-sm text-foreground font-medium">
                              {ticket.assignedToId.firstName}{" "}
                              {ticket.assignedToId.lastName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground/50 italic font-medium">
                            Unassigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all rounded-full h-8 w-8 p-0"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTicket(ticket);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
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
          <div className="px-4 py-4 border-t border-border flex items-center justify-between bg-muted/30">
            <p className="text-sm text-muted-foreground font-medium">
              Page <span className="text-foreground font-bold">{data.pagination.page}</span> of <span className="text-foreground font-bold">{data.pagination.totalPages}</span>
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(data.pagination.page - 1)}
                disabled={data.pagination.page === 1}
                className="border-border text-foreground hover:bg-card font-bold shadow-sm"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => goToPage(data.pagination.page + 1)}
                disabled={data.pagination.page >= data.pagination.totalPages}
                className="border-border text-foreground hover:bg-card font-bold shadow-sm"
              >
                Next
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Details Sheet */}
      <Sheet
        open={!!selectedTicket}
        onOpenChange={(o) => !o && setSelectedTicket(null)}
      >
        <SheetContent className="bg-card border-border sm:max-w-7xl w-[95vw] h-[90vh] flex flex-col p-0 shadow-2xl">
          <SheetHeader className="p-6 pb-2 shrink-0 border-b border-border bg-muted/30">
            <SheetTitle className="flex items-center justify-between text-foreground font-black text-xl">
              <span>{selectedTicket?.subject}</span>
              {selectedTicket && (
                <Badge
                  className={`ml-2 text-xs border-none font-bold shadow-sm ${STATUS_CONFIG[selectedTicket.status].color
                    }`}
                >
                  {selectedTicket.status.replace(/_/g, " ")}
                </Badge>
              )}
            </SheetTitle>
          </SheetHeader>

          {selectedTicket && (
            <div className="flex flex-col md:flex-row flex-1 overflow-hidden p-6 pt-0 gap-6">
              {/* Info Column */}
              <div className="w-full md:w-[320px] md:min-w-[320px] flex flex-col space-y-6 overflow-y-auto pr-2">
                <div className="grid grid-cols-1 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground font-medium text-xs uppercase tracking-wider mb-1">Ticket ID</p>
                    <p className="text-foreground font-mono font-bold bg-muted p-2 rounded border border-border">
                      {selectedTicket.code}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-medium text-xs uppercase tracking-wider mb-1">Priority</p>
                    <Badge variant="outline" className={`font-black uppercase tracking-widest ${PRIORITY_CONFIG[selectedTicket.priority]}`}>
                      {selectedTicket.priority}
                    </Badge>
                  </div>

                  <div className="bg-muted/30 p-4 rounded-xl border border-border shadow-sm">
                    <p className="text-muted-foreground mb-3 font-bold text-xs uppercase tracking-wider">Opened By</p>
                    <div className="flex items-center gap-3">
                      {selectedTicket.openedById?.profile?.avatar?.url ? (
                        <img
                          src={selectedTicket.openedById.profile.avatar.url}
                          alt="Avatar"
                          className="h-10 w-10 rounded-full object-cover border-2 border-primary/20"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-sm text-primary font-bold border border-primary/20">
                          {selectedTicket.openedById.firstName?.[0]}
                          {selectedTicket.openedById.lastName?.[0]}
                        </div>
                      )}
                      <div>
                        <p className="text-foreground font-bold">
                          {selectedTicket.openedById.firstName}{" "}
                          {selectedTicket.openedById.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate max-w-[180px]" title={selectedTicket.openedById.email}>
                          {selectedTicket.openedById.email}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-muted-foreground font-medium text-xs uppercase tracking-wider mb-1">Created At</p>
                    <div className="flex items-center gap-2 text-foreground font-bold bg-muted p-2 rounded border border-border">
                      <Calendar className="h-3.5 w-3.5 text-primary" />
                      {new Date(selectedTicket.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div className="bg-muted p-4 rounded-xl border border-border shadow-inner">
                  <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest mb-3 border-b border-border pb-1">
                    Description
                  </p>
                  <p className="text-foreground text-sm whitespace-pre-wrap font-medium leading-relaxed">
                    {selectedTicket.description}
                  </p>
                </div>

                {/* Attachments */}
                {selectedTicket.attachments &&
                  selectedTicket.attachments.length > 0 && (
                    <div className="bg-muted p-4 rounded-xl border border-border shadow-inner">
                      <p className="text-muted-foreground text-[10px] font-black uppercase tracking-widest mb-3 border-b border-border pb-1 flex items-center gap-1.5">
                        <Paperclip className="h-3 w-3" />
                        Attachments ({selectedTicket.attachments.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedTicket.attachments.map((att, i) => (
                          <a
                            key={i}
                            href={att.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-background border border-border hover:bg-muted rounded-lg text-xs text-foreground font-bold transition-all shadow-sm"
                          >
                            <ExternalLink className="h-3 w-3 text-primary" />
                            {att.filename || `Attachment ${i + 1}`}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Actions */}
                <div className="flex flex-col gap-3 pt-6 border-t border-border pb-4 bg-muted/20 p-4 rounded-xl border border-dashed mt-auto mb-6">
                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest pl-1">Update Status</p>
                    <Select
                      value={selectedTicket.status}
                      onValueChange={(v) =>
                        handleUpdate(selectedTicket._id, "updateStatus", v)
                      }
                      disabled={actionLoading === selectedTicket._id}
                    >
                      <SelectTrigger className="w-full bg-background border-border text-foreground font-bold focus:ring-primary shadow-sm">
                        <SelectValue placeholder="Update Status" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border text-foreground font-medium">
                        <SelectItem value="OPEN">Open</SelectItem>
                        <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                        <SelectItem value="ON_HOLD">On Hold</SelectItem>
                        <SelectItem value="RESOLVED">Resolved</SelectItem>
                        <SelectItem value="CLOSED">Closed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest pl-1">Update Priority</p>
                    <Select
                      value={selectedTicket.priority}
                      onValueChange={(v) =>
                        handleUpdate(selectedTicket._id, "updatePriority", v)
                      }
                      disabled={actionLoading === selectedTicket._id}
                    >
                      <SelectTrigger className="w-full bg-background border-border text-foreground font-bold focus:ring-primary shadow-sm">
                        <SelectValue placeholder="Update Priority" />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border text-foreground font-medium">
                        <SelectItem value="LOW">Low</SelectItem>
                        <SelectItem value="MEDIUM">Medium</SelectItem>
                        <SelectItem value="HIGH">High</SelectItem>
                        <SelectItem value="URGENT">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Assignment Section */}
                  <div className="space-y-2">
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest pl-1">
                      Assigned To
                    </p>
                    {selectedTicket.assignedToId ? (
                      <div className="flex items-center gap-2 text-sm text-foreground mb-3 bg-muted p-2 rounded-lg border border-border">
                        <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center text-[10px] text-primary-foreground font-black">
                          {selectedTicket.assignedToId.firstName?.[0]}
                          {selectedTicket.assignedToId.lastName?.[0]}
                        </div>
                        <span className="font-bold">
                          {selectedTicket.assignedToId.firstName}{" "}
                          {selectedTicket.assignedToId.lastName}
                        </span>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground/50 italic mb-3 font-medium pl-1">Unassigned</p>
                    )}
                    <Select
                      value={selectedTicket.assignedToId?._id || ""}
                      onValueChange={(v) => {
                        if (v === "me") {
                          handleUpdate(selectedTicket._id, "assign", "me");
                        } else if (v) {
                          handleUpdate(selectedTicket._id, "assign", v);
                        }
                      }}
                      disabled={actionLoading === selectedTicket._id}
                    >
                      <SelectTrigger className="w-full bg-background border-border text-foreground font-bold focus:ring-primary shadow-sm">
                        <SelectValue
                          placeholder={
                            selectedTicket.assignedToId
                              ? "Reassign"
                              : "Assign to..."
                          }
                        />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border text-foreground font-medium">
                        <SelectItem value="me">Assign to Me</SelectItem>
                        {adminUsers
                          .filter(
                            (u) => u._id !== selectedTicket.assignedToId?._id,
                          )
                          .map((user) => (
                            <SelectItem key={user._id} value={user._id}>
                              {user.firstName} {user.lastName}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Chat Column */}
              <div className="w-full md:flex-1 h-full border border-border rounded-xl overflow-hidden flex flex-col shadow-inner bg-background">
                <div className="bg-muted/50 px-4 py-3 border-b border-border shrink-0">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-primary" />
                    Conversation
                  </h3>
                </div>
                {selectedTicket.conversationThreadId ? (
                  <ChatWindow
                    threadId={selectedTicket.conversationThreadId}
                    className="flex-1 bg-transparent"
                    accentColor="emerald"
                  />
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-12 bg-muted/20">
                    <MessageSquare className="h-10 w-10 text-muted-foreground/20 mb-3" />
                    <p className="text-muted-foreground text-sm font-medium text-center">
                      Chat is not available for this ticket.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function SupportTicketsPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen">
          <Loader2 className="h-10 w-10 animate-spin text-primary" />
          <p className="mt-4 text-sm text-muted-foreground font-medium">Loading Support Center...</p>
        </div>
      }
    >
      <SupportTicketsPage />
    </Suspense>
  );
}
