"use client";

import { useState, useEffect, useCallback, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  MessageSquare,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
  FileText,
  HeadphonesIcon,
  Banknote,
  Users,
  ArrowLeft,
  Send,
  Paperclip,
  AlertCircle,
  RefreshCw,
  ShoppingBag,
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
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

// ============================================================================
// Types
// ============================================================================

interface ChatThread {
  _id: string;
  type: string;
  participantIds: {
    _id: string;
    firstName: string;
    lastName: string;
    email: string;
    role: string;
  }[];
  lastMessage?: {
    content: string;
    createdAt: string;
    senderId: string;
    senderName: string;
  };
  customOrderId?: string;
  supportTicketId?: string;
  orderId?: string;

  updatedAt: string;
}

interface ChatsData {
  threads: ChatThread[];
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

const TYPE_CONFIG: Record<
  string,
  { label: string; icon: any; bg: string; text: string; dot: string }
> = {
  SUPPORT_TICKET: {
    label: "Support",
    icon: HeadphonesIcon,
    bg: "bg-blue-500/10",
    text: "text-blue-600 dark:text-blue-400",
    dot: "bg-blue-500",
  },
  CUSTOM_ORDER_NEGOTIATION: {
    label: "Custom Order",
    icon: FileText,
    bg: "bg-violet-500/10",
    text: "text-violet-600 dark:text-violet-400",
    dot: "bg-violet-500",
  },

  ORDER: {
    label: "Order",
    icon: ShoppingBag,
    bg: "bg-amber-500/10",
    text: "text-amber-600 dark:text-amber-400",
    dot: "bg-amber-500",
  },
  GENERAL: {
    label: "General",
    icon: MessageSquare,
    bg: "bg-muted",
    text: "text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

const ROLE_COLORS: Record<string, string> = {
  BUYER: "text-emerald-600 dark:text-emerald-400",
  ARTISAN: "text-amber-600 dark:text-amber-400",
  ADMIN: "text-primary",

  SUPPORT_AGENT: "text-blue-600 dark:text-blue-400",
};

function timeAgo(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

// ============================================================================
// Main Component
// ============================================================================

function ChatsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<ChatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedThread, setSelectedThread] = useState<ChatThread | null>(null);
  const [threadMessages, setThreadMessages] = useState<any[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || "",
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch chats
  const fetchChats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(searchParams.toString());
      const res = await fetch(`/api/admin/chats?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.error || "Failed to fetch chats");
      }
    } catch {
      setError("Network error — could not reach server");
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Fetch messages when a thread is selected
  useEffect(() => {
    if (!selectedThread) return;
    let cancelled = false;
    setLoadingMessages(true);
    fetch(`/api/chat/${selectedThread._id}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const msgs = json?.data?.messages || json?.messages || [];
        setThreadMessages(msgs);
      })
      .catch(() => {
        if (!cancelled) setThreadMessages([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedThread]);

  // Scroll to bottom when messages load
  useEffect(() => {
    if (threadMessages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [threadMessages]);

  // Update filter
  const updateFilter = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/admin/chats?${params.toString()}`);
  };

  // Pagination
  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/chats?${params.toString()}`);
  };

  const clearFilters = () => {
    setSearchInput("");
    router.push("/admin/chats");
  };

  // Debounced search
  useEffect(() => {
    const timeout = setTimeout(() => {
      const currentSearch = searchParams.get("search") || "";
      if (searchInput.trim() !== currentSearch) {
        updateFilter("search", searchInput.trim() || null);
      }
    }, 400);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  const hasFilters = searchParams.get("type") || searchParams.get("search");

  // Get participant names for a thread
  const getParticipantNames = (thread: ChatThread) => {
    return thread.participantIds
      .map((p) => `${p.firstName} ${p.lastName}`)
      .join(", ");
  };

  return (
    <div className="h-[calc(100vh-80px)] flex flex-col">
      {/* Header */}
      <div className="shrink-0 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-primary flex items-center justify-center shadow-lg shadow-primary/20">
                <MessageSquare className="h-5 w-5 text-primary-foreground" />
              </div>
              Chat Threads
            </h1>
            <p className="text-muted-foreground mt-1 ml-[52px]">
              Monitor all buyer, artisan, and system conversations
            </p>
          </div>
          {data && (
            <div className="flex items-center gap-3">
              <div className="bg-card border border-border rounded-lg px-4 py-2 text-center shadow-sm">
                <p className="text-2xl font-bold text-foreground">
                  {data.pagination.total}
                </p>
                <p className="text-xs text-muted-foreground">Total Threads</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="shrink-0 bg-card rounded-xl border border-border p-3 mb-4 shadow-sm">
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={searchParams.get("type") || "all"}
            onValueChange={(v) => updateFilter("type", v)}
          >
            <SelectTrigger className="w-[180px] bg-background border-border text-foreground h-9 text-sm focus:ring-primary">
              <SelectValue placeholder="All Thread Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Thread Types</SelectItem>
              <SelectItem value="SUPPORT_TICKET">Support</SelectItem>
              <SelectItem value="CUSTOM_ORDER_NEGOTIATION">
                Custom Order
              </SelectItem>

              <SelectItem value="ORDER">Order</SelectItem>
              <SelectItem value="GENERAL">General</SelectItem>
            </SelectContent>
          </Select>

          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by participant name or email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-9 pl-9 pr-3 text-sm bg-background border border-border text-foreground rounded-md focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary placeholder:text-muted-foreground transition-all"
            />
          </div>

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground hover:bg-muted h-9 px-3"
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Clear
            </Button>
          )}

          {data && (
            <p className="text-xs text-slate-500 ml-auto">
              Showing{" "}
              <span className="text-slate-300">{data.threads.length}</span> of{" "}
              <span className="text-slate-300">{data.pagination.total}</span>
            </p>
          )}
        </div>
      </div>

      {/* Main Content — Two-panel layout */}
      <div className="flex-1 flex gap-4 min-h-0">
        {/* Thread List Panel */}
        <div
          className={`${
            selectedThread ? "hidden lg:flex" : "flex"
          } flex-col w-full lg:w-[420px] shrink-0 bg-card rounded-xl border border-border overflow-hidden shadow-sm`}
        >
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin text-primary mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Loading threads...</p>
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <AlertCircle className="h-10 w-10 text-red-500/60 mx-auto mb-3" />
                <p className="text-sm text-red-500 font-medium mb-1">
                  Failed to load chats
                </p>
                <p className="text-xs text-muted-foreground mb-4">{error}</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={fetchChats}
                  className="text-primary hover:text-primary/80 hover:bg-primary/10"
                >
                  <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  Retry
                </Button>
              </div>
            </div>
          ) : data?.threads.length === 0 ? (
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                <p className="text-muted-foreground font-medium">
                  No conversations found
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {hasFilters
                    ? "Try adjusting your filters"
                    : "Conversations will appear here"}
                </p>
              </div>
            </div>
          ) : (
            <>
              <ScrollArea className="flex-1">
                <div className="divide-y divide-slate-700/40">
                  {data?.threads.map((thread) => {
                    const config = TYPE_CONFIG[thread.type] || {
                      label: thread.type,
                      icon: MessageSquare,
                      bg: "bg-slate-500/10",
                      text: "text-slate-400",
                      dot: "bg-slate-400",
                    };
                    const TypeIcon = config.icon;
                    const isSelected = selectedThread?._id === thread._id;

                    return (
                      <div
                        key={thread._id}
                        className={`p-3.5 cursor-pointer transition-all duration-150 border-b border-border/50 ${
                          isSelected
                            ? "bg-primary/5 border-l-2 border-l-primary"
                            : "hover:bg-muted/50 border-l-2 border-l-transparent"
                        }`}
                        onClick={() => setSelectedThread(thread)}
                      >
                        {/* Top row: type badge + time */}
                        <div className="flex items-center justify-between mb-2">
                          <div
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}
                          >
                            <TypeIcon className="h-3 w-3" />
                            {config.label}
                          </div>
                          <span className="text-[11px] text-slate-500">
                            {timeAgo(
                              thread.lastMessage?.createdAt || thread.updatedAt,
                            )}
                          </span>
                        </div>

                        {/* Participants */}
                        <div className="flex items-center gap-2 mb-1.5">
                          <div className="flex -space-x-1.5">
                            {thread.participantIds.slice(0, 3).map((p, i) => (
                              <div
                                key={p._id}
                                className={`h-6 w-6 rounded-full border-[1.5px] border-card flex items-center justify-center text-[10px] font-medium text-white ${
                                  [
                                    "bg-emerald-500",
                                    "bg-amber-500",
                                    "bg-primary",
                                  ][i % 3]
                                }`}
                                title={`${p.firstName} ${p.lastName} (${p.role})`}
                              >
                                {p.firstName?.[0]?.toUpperCase()}
                              </div>
                            ))}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-foreground font-medium truncate">
                              {thread.participantIds
                                .map((p) => p.firstName)
                                .join(" & ")}
                            </p>
                            <div className="flex items-center gap-1.5">
                              {thread.participantIds.slice(0, 2).map((p) => (
                                <span
                                  key={p._id}
                                  className={`text-[10px] ${ROLE_COLORS[p.role] || "text-slate-500"}`}
                                >
                                  {(p.role || "").replace(/_/g, " ")}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>

                         {/* Last message preview */}
                        {thread.lastMessage ? (
                          <p className="text-xs text-muted-foreground truncate pl-[26px]">
                            <span className="text-foreground/80 font-medium">
                              {thread.lastMessage.senderName}:
                            </span>{" "}
                            {thread.lastMessage.content}
                          </p>
                        ) : (
                          <p className="text-xs text-muted-foreground italic pl-[26px]">
                            No messages yet
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>

              {/* Pagination */}
              {data && data.pagination.totalPages > 1 && (
                <div className="px-3 py-2.5 border-t border-slate-700/50 flex items-center justify-between shrink-0 bg-slate-800/60">
                  <p className="text-xs text-slate-500">
                    Page {data.pagination.page} of {data.pagination.totalPages}
                  </p>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => goToPage(data.pagination.page - 1)}
                      disabled={data.pagination.page === 1}
                      className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 h-7 w-7 p-0"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => goToPage(data.pagination.page + 1)}
                      disabled={
                        data.pagination.page >= data.pagination.totalPages
                      }
                      className="text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 h-7 w-7 p-0"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Message View Panel */}
        <div
          className={`${
            selectedThread ? "flex" : "hidden lg:flex"
          } flex-1 flex-col bg-card rounded-xl border border-border overflow-hidden min-w-0 shadow-sm`}
        >
          {selectedThread ? (
            <>
              {/* Thread header */}
              <div className="shrink-0 px-4 py-3 border-b border-border bg-card">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      setSelectedThread(null);
                      setThreadMessages([]);
                    }}
                    className="lg:hidden text-muted-foreground hover:text-foreground p-1 -ml-1 transition-colors"
                  >
                    <ArrowLeft className="h-5 w-5" />
                  </button>

                  {/* Participant avatars */}
                  <div className="flex -space-x-2">
                    {selectedThread.participantIds.slice(0, 3).map((p, i) => (
                      <div
                        key={p._id}
                        className={`h-8 w-8 rounded-full border-2 border-card flex items-center justify-center text-xs font-medium text-white ${
                          [
                            "bg-emerald-500",
                            "bg-amber-500",
                            "bg-primary",
                          ][i % 3]
                        }`}
                      >
                        {p.firstName?.[0]?.toUpperCase()}
                      </div>
                    ))}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {getParticipantNames(selectedThread)}
                    </p>
                    <div className="flex items-center gap-2">
                      {(() => {
                        const config =
                          TYPE_CONFIG[selectedThread.type] ||
                          TYPE_CONFIG.GENERAL;
                        return (
                          <span
                            className={`text-[11px] font-medium ${config.text}`}
                          >
                            {config.label}
                          </span>
                        );
                      })()}
                      <span className="text-border">·</span>
                      <span className="text-[11px] text-muted-foreground">
                        {selectedThread.participantIds
                          .map(
                            (p) =>
                              `${p.firstName} (${(p.role || "Unknown").replace(/_/g, " ")})`,
                          )
                          .join(", ")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {loadingMessages ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <Loader2 className="animate-spin h-7 w-7 text-primary mx-auto mb-2" />
                      <p className="text-xs text-muted-foreground">
                        Loading messages...
                      </p>
                    </div>
                  </div>
                ) : threadMessages.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center">
                      <MessageSquare className="h-10 w-10 mx-auto text-muted-foreground/20 mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No messages in this thread
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {threadMessages.map((msg: any) => {
                      if (msg.isSystem) {
                        return (
                          <div
                            key={msg._id}
                            className="flex justify-center py-1"
                          >
                            <div className="bg-muted rounded-full px-4 py-1.5 border border-border/50">
                              <p className="text-[11px] text-muted-foreground text-center">
                                {msg.content}
                              </p>
                            </div>
                          </div>
                        );
                      }

                      const senderName = msg.senderId?.firstName
                        ? `${msg.senderId.firstName} ${msg.senderId?.lastName || ""}`.trim()
                        : "Unknown";

                      return (
                        <div key={msg._id} className="group">
                          <div className="flex items-start gap-2.5">
                            {/* Avatar */}
                            <div className="h-7 w-7 rounded-full bg-linear-to-br from-purple-400 to-indigo-600 flex items-center justify-center text-[10px] font-medium text-white shrink-0 mt-0.5">
                              {msg.senderId?.firstName?.[0]?.toUpperCase() ||
                                "?"}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline gap-2 mb-0.5">
                                <span className="text-xs font-semibold text-primary">
                                  {senderName}
                                </span>
                                <span className="text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity">
                                  {new Date(msg.createdAt).toLocaleString()}
                                </span>
                              </div>
                              <div className="bg-muted/50 border border-border/50 rounded-lg rounded-tl-sm px-3 py-2">
                                <p className="text-sm text-foreground/90 whitespace-pre-wrap wrap-break-word leading-relaxed">
                                  {msg.content}
                                </p>
                                {msg.attachments?.length > 0 && (
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {msg.attachments.map(
                                      (att: any, i: number) => (
                                        <a
                                          key={i}
                                          href={att.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="flex items-center gap-1.5 bg-background border border-border rounded px-2 py-1 text-xs text-muted-foreground hover:text-primary transition-colors"
                                        >
                                          <Paperclip className="h-3 w-3" />
                                          {att.filename || "Attachment"}
                                        </a>
                                      ),
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              {/* Thread info footer */}
              <div className="shrink-0 px-4 py-2.5 border-t border-border bg-card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {selectedThread.participantIds.length} participants
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare className="h-3 w-3" />
                      {threadMessages.length} messages loaded
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Updated {timeAgo(selectedThread.updatedAt)}
                    </span>
                  </div>
                  <span className="text-[10px] text-muted-foreground/50 font-mono">
                    {selectedThread._id}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4 border border-border/50">
                  <MessageSquare className="h-8 w-8 text-muted-foreground/30" />
                </div>
                <p className="text-lg font-medium text-foreground/60">
                  Select a conversation
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Choose a thread from the list to view messages
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Wrap in Suspense for useSearchParams()
export default function ChatsPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <ChatsPage />
    </Suspense>
  );
}
