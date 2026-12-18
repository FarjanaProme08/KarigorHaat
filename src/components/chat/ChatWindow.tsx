"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useLayoutEffect,
} from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  MessageSquare,
  Send,
  Loader2,
  Paperclip,
  X,
  FileIcon,
  ChevronUp,
  Gift,
  ExternalLink,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import Image from "next/image";
import Link from "next/link";
import { io, Socket } from "socket.io-client";
import { useChatStore } from "@/lib/chatStore";

// ============================================================================
// Types
// ============================================================================

interface Message {
  _id: string;
  threadId: string;
  senderId: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: {
      avatar?: {
        url: string;
      };
    };
    artisanMetadata?: {
      displayName?: string;
    };
  };
  content: string;
  attachments?: Array<{
    url: string;
    filename?: string;
    fileType?: string;
  }>;
  isSystem: boolean;
  createdAt: string;
}

interface CustomOrderInfo {
  _id: string;
  title: string;
  status: string;
}

interface ChatWindowProps {
  threadId: string;
  onClose?: () => void;
  className?: string;
  accentColor?: "indigo" | "terracotta" | "emerald" | "amber" | "teal";
}

// ============================================================================
// Accent color mapping
// ============================================================================

const INDIGO_CHAT = {
  bubble: "bg-indigo-600 text-white rounded-2xl rounded-tr-sm shadow-sm",
  sendBtn: "bg-indigo-600 hover:bg-indigo-700",
  attachHover: "hover:text-indigo-600",
  typing: "text-indigo-600",
  offerBtn:
    "bg-indigo-600/10 text-indigo-700 border-indigo-600/20 hover:bg-indigo-600/20 dark:text-indigo-400",
  offerBanner: "bg-indigo-600/10 border-indigo-600/20 text-indigo-700 dark:text-indigo-400",
};

const TERRACOTTA_CHAT = {
  bubble: "bg-orange-600 text-white rounded-2xl rounded-tr-sm shadow-sm",
  sendBtn: "bg-orange-600 hover:bg-orange-700",
  attachHover: "hover:text-orange-600",
  typing: "text-orange-600",
  offerBtn: "bg-orange-600/10 text-orange-700 border-orange-600/20 hover:bg-orange-600/20 dark:text-orange-400",
  offerBanner: "bg-orange-600/10 border-orange-600/20 text-orange-700 dark:text-orange-400",
};

const accentMap = {
  indigo: INDIGO_CHAT,
  emerald: INDIGO_CHAT,
  terracotta: TERRACOTTA_CHAT,
  amber: {
    bubble: "bg-amber-500 text-white rounded-2xl rounded-tr-sm shadow-sm",
    sendBtn: "bg-amber-500 hover:bg-amber-600",
    attachHover: "hover:text-amber-600",
    typing: "text-amber-600",
    offerBtn: "bg-amber-500/10 text-amber-600 border-amber-500/20 hover:bg-amber-500/20 dark:text-amber-400",
    offerBanner: "bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400",
  },
  teal: TERRACOTTA_CHAT,
};

// ============================================================================
// Socket singleton
// ============================================================================

let socketInstance: Socket | null = null;

function getSocket(token: string): Socket {
  if (socketInstance?.connected) return socketInstance;

  const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "http://localhost:4000";
  socketInstance = io(wsUrl, {
    auth: { token },
    transports: ["polling", "websocket"],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 2000,
  });

  return socketInstance;
}

const MAX_CONTENT_LENGTH = 5000;

// ============================================================================
// ChatWindow Component
// ============================================================================

export function ChatWindow({
  threadId,
  onClose,
  className = "",
  accentColor = "emerald",
}: ChatWindowProps) {
  const {
    threads,
    messages: messagesCache,
    setMessages: setStoreMessages,
    addMessage: addStoreMessage,
    prependMessages,
    clearUnreadCount,
    hasMore: hasMoreCache,
    setHasMore,
  } = useChatStore();

  const { data: session } = useSession();

  // Use messages from store
  const messages = messagesCache[threadId] || [];
  const hasMore = hasMoreCache[threadId] ?? true; // Default to true until fetched

  const [threadData, setThreadData] = useState<any>(null);
  const [productData, setProductData] = useState<any>(null);
  const [customOrders, setCustomOrders] = useState<CustomOrderInfo[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  // Initial loading only true if no messages in cache
  const [loading, setLoading] = useState(!messagesCache[threadId]);

  const [attachments, setAttachments] = useState<
    { url: string; filename: string; fileType: string }[]
  >([]);
  const [uploading, setUploading] = useState(false);
  const [typingUsers, setTypingUsers] = useState<
    Map<string, { userName: string; timeout: NodeJS.Timeout }>
  >(new Map());
  const [socketConnected, setSocketConnected] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  // Custom offer form state
  const [offerDialogOpen, setOfferDialogOpen] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [offerDescription, setOfferDescription] = useState("");
  const [offerBudget, setOfferBudget] = useState("");
  const [creatingOffer, setCreatingOffer] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const isAtBottomRef = useRef(true); // Track if user is at bottom
  // Smart scrolling state
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Observer for top sentinel
  const topSentinelRef = useRef<HTMLDivElement>(null);

  // Ref to flag that we need to scroll to bottom after initial messages render
  const needsInitialScrollRef = useRef(false);
  // Ref to track if the component has finished its first render with messages
  const hasRenderedRef = useRef(false);
  // Ref to track if the initial load is done (prevents IntersectionObserver from firing early)
  const initialLoadDoneRef = useRef(!!messagesCache[threadId]);

  const accent = accentMap[accentColor];

  // Clear unread count while this thread is open (on mount + whenever new messages arrive)
  useEffect(() => {
    if (threadId) {
      clearUnreadCount(threadId);
    }
  }, [threadId, clearUnreadCount, messages.length]);

  // ---- Initial HTTP fetch for messages (replaces SWR) ----
  useEffect(() => {
    if (!session?.user?.id || !threadId) return;

    // If we have messages in cache, mark for scroll and skip spinner
    if (messagesCache[threadId]) {
      setLoading(false);
      needsInitialScrollRef.current = true;
    }

    let cancelled = false;

    async function fetchInitial() {
      // Only show spinner if we really have no data
      if (!messagesCache[threadId]) setLoading(true);

      try {
        const res = await fetch(`/api/chat/${threadId}?limit=30`);
        const data = await res.json();
        if (cancelled) return;

        const msgs = data?.data?.messages || data?.messages || [];
        const pag = data?.data?.pagination || data?.pagination;
        const thread = data?.data?.thread || data?.thread;
        const product = data?.data?.product || data?.product;
        const orders = data?.data?.customOrders || data?.customOrders || [];

        setStoreMessages(threadId, msgs);
        // Flag that we need to scroll to bottom after this render
        needsInitialScrollRef.current = true;

        if (pag) {
          setHasMore(threadId, pag.hasMore);
        }
        setThreadData(thread);
        setProductData(product);
        setCustomOrders(orders);
      } catch (err) {
        console.error("Failed to fetch messages:", err);
      } finally {
        if (!cancelled) {
          setLoading(false);
          initialLoadDoneRef.current = true;
        }
      }
    }

    fetchInitial();
    return () => {
      cancelled = true;
    };
  }, [threadId, session]);

  // ---- Socket.IO connection ---- (Same as before)
  useEffect(() => {
    // ... socket connection logic ...
    // Keeping existing socket logic, just ensuring message:new uses stable handlers
    if (!session?.user?.id) return;
    const token =
      (session as any)?.token || (session as any)?.accessToken || "";
    if (!token) return;

    const socket = getSocket(token);
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketConnected(true);
      socket.emit("thread:join", { threadId });
    });
    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("message:new", (msg: Message) => {
      if (msg.threadId === threadId) {
        const currentMsgs = useChatStore.getState().messages[threadId] || [];
        const tempIdx = currentMsgs.findIndex(
          (m) =>
            m._id.startsWith("temp-") &&
            m.senderId?._id === msg.senderId?._id &&
            m.content === msg.content,
        );

        if (tempIdx !== -1) {
          const next = [...currentMsgs];
          next[tempIdx] = msg;
          setStoreMessages(threadId, next);
        } else {
          addStoreMessage(threadId, msg);
        }
      }
    });

    // ... typing handlers ...
    // Listen for typing indicators
    socket.on(
      "typing:start",
      (data: { threadId: string; userId: string; userName: string }) => {
        if (data.threadId === threadId && data.userId !== session?.user?.id) {
          setTypingUsers((prev) => {
            const next = new Map(prev);
            const existing = next.get(data.userId);
            if (existing) clearTimeout(existing.timeout);
            const timeout = setTimeout(() => {
              setTypingUsers((p) => {
                const n = new Map(p);
                n.delete(data.userId);
                return n;
              });
            }, 3000);
            next.set(data.userId, { userName: data.userName, timeout });
            return next;
          });
        }
      },
    );

    socket.on("typing:stop", (data: { threadId: string; userId: string }) => {
      if (data.threadId === threadId) {
        setTypingUsers((prev) => {
          const next = new Map(prev);
          const existing = next.get(data.userId);
          if (existing) clearTimeout(existing.timeout);
          next.delete(data.userId);
          return next;
        });
      }
    });

    if (socket.connected) {
      setSocketConnected(true);
      socket.emit("thread:join", { threadId });
    }

    return () => {
      socket.emit("thread:leave", { threadId });
      socket.off("message:new");
      socket.off("typing:start");
      socket.off("typing:stop");
    };
  }, [threadId, session]);

  // ---- Scroll & Infinite Load Logic ----

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior,
      });
      setShowScrollButton(false);
      setUnreadCount(0);
      isAtBottomRef.current = true;
    }
  };

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const atBottom = scrollHeight - scrollTop - clientHeight < 100;
    isAtBottomRef.current = atBottom;

    if (atBottom) {
      setShowScrollButton(false);
      setUnreadCount(0);
    } else {
      setShowScrollButton(true);
    }
  };

  // Load Older Messages
  const loadOlderMessages = useCallback(async () => {
    if (loadingOlder || !hasMore || messages.length === 0) return;

    setLoadingOlder(true);
    // Capture scroll height before load
    const scrollContainer = scrollRef.current;
    const prevHeight = scrollContainer?.scrollHeight || 0;
    const prevTop = scrollContainer?.scrollTop || 0;

    try {
      const oldestMessage = messages[0];
      const beforeCursor = oldestMessage.createdAt;

      const res = await fetch(
        `/api/chat/${threadId}?limit=30&before=${beforeCursor}`,
      );
      const data = await res.json();
      const olderMessages = data?.data?.messages || data?.messages || [];
      const pag = data?.data?.pagination || data?.pagination;

      if (olderMessages.length > 0) {
        // Capture height before update for layout effect to use
        previousScrollHeightRef.current = scrollContainer?.scrollHeight || 0;

        prependMessages(threadId, olderMessages);
        setHasMore(threadId, pag.hasMore);
      } else {
        setHasMore(threadId, false);
      }
    } catch (err) {
      toast.error("Failed to load older messages");
    } finally {
      setLoadingOlder(false);
    }
  }, [loadingOlder, hasMore, messages, threadId, prependMessages, setHasMore]);

  // Intersection Observer for Infinite Scroll
  // Guard with initialLoadDoneRef to prevent firing before first messages render
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0].isIntersecting &&
          !loadingOlder &&
          hasMore &&
          initialLoadDoneRef.current
        ) {
          loadOlderMessages();
        }
      },
      { root: scrollRef.current, threshold: 0.1 },
    );

    if (topSentinelRef.current) {
      observer.observe(topSentinelRef.current);
    }

    return () => observer.disconnect();
  }, [loadOlderMessages, loadingOlder, hasMore]);

  // Track scroll height for history restoration
  const previousScrollHeightRef = useRef<number>(0);

  // Scroll to bottom instantly after initial load or cache hit (replaces setTimeout)
  useLayoutEffect(() => {
    if (
      needsInitialScrollRef.current &&
      scrollRef.current &&
      messages.length > 0
    ) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      needsInitialScrollRef.current = false;
      // Mark as rendered so the new-message effect doesn't fire smooth scroll on mount
      hasRenderedRef.current = true;
    }
  }, [messages]);

  // Restore scroll position after history prepend
  useLayoutEffect(() => {
    if (scrollRef.current && previousScrollHeightRef.current > 0) {
      const newHeight = scrollRef.current.scrollHeight;
      const diff = newHeight - previousScrollHeightRef.current;
      scrollRef.current.scrollTop += diff;
      previousScrollHeightRef.current = 0; // Consume the snapshot
    }
  }, [messages]);

  // Track the ID of the last message to prevent auto-scrolling on history load
  const lastMessageIdRef = useRef<string | null>(null);

  // Scroll on new message (not on initial load or history prepend)
  useEffect(() => {
    if (messages.length === 0 || loadingOlder) return;
    // Skip the very first render — the useLayoutEffect above handles initial scroll
    if (!hasRenderedRef.current) return;

    const lastMessage = messages[messages.length - 1];

    // If the last message ID hasn't changed, do nothing (avoids scroll on history load)
    if (lastMessageIdRef.current === lastMessage._id) return;

    // Update ref
    lastMessageIdRef.current = lastMessage._id;

    // Use a small timeout to ensure DOM is updated
    const timeoutId = setTimeout(() => {
      if (!scrollRef.current) return;

      const isMe = lastMessage?.senderId?._id === session?.user?.id;

      // If it's my message OR I was already at the bottom, scroll to bottom
      if (isMe || isAtBottomRef.current) {
        scrollToBottom("smooth");
      } else {
        setShowScrollButton(true);
      }
    }, 50);

    return () => clearTimeout(timeoutId);
  }, [messages, loadingOlder, session?.user?.id]);

  // Typing indicator emission
  const emitTyping = useCallback(() => {
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing:start", { threadId });
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current?.emit("typing:stop", { threadId });
      }, 2000);
    }
  }, [threadId]);

  // File upload handler
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    if (attachments.length + files.length > 5) {
      toast.error("Maximum 5 attachments allowed");
      return;
    }

    setUploading(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "chat-attachments");

        const res = await fetch("/api/upload/image", {
          method: "POST",
          body: formData,
        });

        if (!res.ok) throw new Error("Upload failed");
        const data = await res.json();
        const imageData = data.data || data;
        return {
          url: imageData.url,
          filename: file.name,
          fileType: file.type,
        };
      });

      const uploadedFiles = await Promise.all(uploadPromises);
      setAttachments((prev) => [...prev, ...uploadedFiles]);
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Failed to upload file");
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  // Send message (via Socket.IO if connected, fallback to HTTP)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!newMessage.trim() && attachments.length === 0) || sending) return;

    if (newMessage.length > MAX_CONTENT_LENGTH) {
      toast.error(`Message too long (max ${MAX_CONTENT_LENGTH} characters)`);
      return;
    }

    setSending(true);
    const contentToSend = newMessage.trim() || "Sent an attachment";
    const attachmentsToSend = [...attachments];

    // Optimistic UI update
    const tempId = `temp-${Date.now()}`;
    const optimisticMessage: Message = {
      _id: tempId,
      threadId,
      senderId: {
        _id: session?.user?.id || "me",
        firstName: session?.user?.name?.split(" ")[0] || "Me",
        lastName: "",
        profile: { avatar: { url: session?.user?.image || "" } },
      },
      content: contentToSend,
      attachments: attachmentsToSend,
      isSystem: false,
      createdAt: new Date().toISOString(),
    };

    addStoreMessage(threadId, optimisticMessage);
    setNewMessage("");
    setAttachments([]);

    // Stop typing indicator
    if (socketRef.current?.connected) {
      socketRef.current.emit("typing:stop", { threadId });
    }

    try {
      if (socketRef.current?.connected) {
        // Send via WebSocket
        socketRef.current.emit(
          "message:send",
          {
            threadId,
            content: contentToSend,
            attachments: attachmentsToSend,
          },
          (res: any) => {
            // Use fresh store state to avoid stale closure
            const currentMsgs =
              useChatStore.getState().messages[threadId] || [];
            if (res?.error) {
              toast.error(res.error);
              setStoreMessages(
                threadId,
                currentMsgs.filter((m) => m._id !== tempId),
              );
            } else if (res?.messageId) {
              setStoreMessages(
                threadId,
                currentMsgs.map((m) =>
                  m._id === tempId ? { ...m, _id: res.messageId } : m,
                ),
              );
            }
            setSending(false);
          },
        );
      } else {
        // Fallback to HTTP
        const res = await fetch(`/api/chat/${threadId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content: contentToSend,
            attachments: attachmentsToSend,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || "Failed to send message");
        }
        const result = await res.json();
        const newMsg = result?.data?.message || result?.message;
        if (newMsg) {
          // Use fresh store state to avoid stale closure
          const currentMsgs = useChatStore.getState().messages[threadId] || [];
          setStoreMessages(
            threadId,
            currentMsgs.map((m) => (m._id === tempId ? newMsg : m)),
          );
        }
        setSending(false);
      }
    } catch (err: any) {
      console.error("Error sending message:", err);
      toast.error(err.message || "Failed to send message");
      // Use fresh store state to avoid stale closure
      const currentMsgs = useChatStore.getState().messages[threadId] || [];
      setStoreMessages(
        threadId,
        currentMsgs.filter((m) => m._id !== tempId),
      );
      setSending(false);
    }
  };

  // ---- Create Custom Offer ----
  const handleCreateOffer = async () => {
    if (!offerTitle.trim() || !offerDescription.trim()) {
      toast.error("Title and description are required");
      return;
    }

    setCreatingOffer(true);
    try {
      const res = await fetch(`/api/chat/${threadId}/custom-offer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: offerTitle.trim(),
          description: offerDescription.trim(),
          budgetMax: offerBudget ? Number(offerBudget) : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create custom offer");
      }

      // Add system message to chat
      if (data.systemMessage) {
        addStoreMessage(threadId, data.systemMessage);
      }

      // Add the new custom order to the banner
      if (data.customOrder) {
        setCustomOrders((prev) => [
          {
            _id: data.customOrder._id,
            title: data.customOrder.title,
            status: data.customOrder.status,
          },
          ...prev,
        ]);
      }

      setOfferDialogOpen(false);
      setOfferTitle("");
      setOfferDescription("");
      setOfferBudget("");
      toast.success("Custom offer created!");
    } catch (err: any) {
      toast.error(err.message || "Failed to create offer");
    } finally {
      setCreatingOffer(false);
    }
  };

  const getDisplayName = (sender: Message["senderId"]) => {
    if (!sender) return "Unknown User";
    if (sender.artisanMetadata?.displayName) {
      return sender.artisanMetadata.displayName;
    }
    return (
      `${sender.firstName || ""} ${sender.lastName || ""}`.trim() || "Unknown"
    );
  };

  const getInitials = (sender: Message["senderId"]) => {
    if (!sender) return "?";
    return `${sender.firstName?.[0] || ""}${sender.lastName?.[0] || ""
      }`.toUpperCase();
  };

  // Typing users text
  const typingText = (() => {
    const names = Array.from(typingUsers.values()).map((t) => t.userName);
    if (names.length === 0) return null;
    if (names.length === 1) return `${names[0]} is typing...`;
    return `${names.join(", ")} are typing...`;
  })();

  // Active custom orders (in-progress)
  const activeOffers = customOrders.filter(
    (o) => !["COMPLETED", "CANCELLED"].includes(o.status),
  );

  // Determine user role for routing
  const userRole = (session?.user as any)?.role || "BUYER";
  const offerBasePath =
    userRole === "ARTISAN"
      ? "/artisan/custom-orders"
        : "/buyer/custom-orders";

  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center h-full gap-4 bg-background/50 backdrop-blur-sm ${className}`}>
        <div className="relative">
           <div className="h-12 w-12 rounded-full border-4 border-muted animate-pulse" />
           <Loader2 className="h-6 w-6 animate-spin text-primary absolute inset-0 m-auto" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col h-full bg-background border border-border/50 rounded-xl overflow-hidden shadow-2xl shadow-black/5 ${className}`}
    >
      {/* Product Context Header */}
      {productData && (
        <div className="px-4 py-3 bg-muted/30 border-b flex items-center gap-3 animate-in slide-in-from-top-4 duration-500">
          <div className="relative h-12 w-12 rounded-lg overflow-hidden border border-border/50 shrink-0">
            <Image
              src={productData.image || "/placeholder-product.png"}
              alt={productData.title}
              fill
              className="object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 mb-0.5">
              Regarding Product
            </p>
            <h4 className="text-sm font-bold text-foreground truncate leading-tight">
              {productData.title}
            </h4>
            <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
              {productData.price.currency === "BDT" ? "৳" : "$"}
              {productData.price.amount.toLocaleString()}
            </p>
          </div>
          <Link
            href={`/products/${productData._id}`}
            className="p-2 rounded-full hover:bg-background transition-colors text-muted-foreground hover:text-foreground"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      )}



      {/* Messages Area */}
      <div
        className="flex-1 p-4 min-h-0 overflow-y-auto relative"
        ref={scrollRef}
        onScroll={handleScroll}
      >
        <div className="space-y-4">
          {/* Scroll to bottom button */}
          {showScrollButton && (
            <div className="absolute bottom-4 right-4 z-10 transform -translate-y-full">
              <Button
                size="sm"
                className={`${accent.sendBtn} shadow-lg rounded-full animate-in fade-in zoom-in duration-200`}
                onClick={() => scrollToBottom("smooth")}
              >
                <ChevronUp className="h-4 w-4 mr-2 rotate-180" />
                {unreadCount > 0
                  ? `${unreadCount} New Message${unreadCount > 1 ? "s" : ""}`
                  : "Scroll to Bottom"}
              </Button>
            </div>
          )}

          {/* Top Sentinel for Infinite Scroll */}
          <div ref={topSentinelRef} className="h-4 w-full" />

          {/* Load Older Spinner (Manual Fallback) */}
          {loadingOlder && (
            <div className="flex justify-center py-2">
              <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
            </div>
          )}

          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-40">
               <MessageSquare className="h-16 w-16 mb-4 text-muted-foreground/20" />
               <p className="text-sm font-medium text-muted-foreground">
                 No messages yet. Start the conversation!
               </p>
            </div>
          ) : (
            messages.map((message: Message) => {
              const isSystem = message.isSystem;
              const isMe = message.senderId?._id === session?.user?.id;
              if (isSystem) {
                return (
                  <div key={message._id} className="text-center py-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60 bg-muted/50 px-4 py-1 rounded-full border border-border/50">
                      {message.content}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={message._id}
                  className={`flex gap-3 ${isMe ? "flex-row-reverse" : ""}`}
                >
                  <Avatar className="h-9 w-9 shrink-0 border border-border/50 shadow-sm">
                    <AvatarImage src={message.senderId?.profile?.avatar?.url} />
                    <AvatarFallback className="text-xs font-bold bg-muted text-muted-foreground">
                      {getInitials(message.senderId)}
                    </AvatarFallback>
                  </Avatar>
                  <div className={`max-w-[75%] ${isMe ? "text-right" : ""}`}>
                    <p className="text-[10px] font-bold text-muted-foreground mb-1 uppercase tracking-tight">
                      {getDisplayName(message.senderId)}
                    </p>
                    <div
                      className={`inline-block text-left rounded-2xl overflow-hidden transition-all duration-200 hover:shadow-md ${isMe
                          ? accent.bubble
                          : "bg-muted border border-border/50 text-foreground rounded-tl-sm shadow-sm"
                        }`}
                    >
                      {/* Attachments */}
                      {message.attachments &&
                        message.attachments.length > 0 && (
                          <div className="p-2 space-y-2">
                            {message.attachments.map((att, idx) => (
                              <div key={idx}>
                                {att.fileType?.startsWith("image/") ||
                                  att.url.match(/\.(jpg|jpeg|png|gif|webp)$/i) ? (
                                  <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-black/10">
                                    <Image
                                      src={att.url}
                                      alt={att.filename || "Attachment"}
                                      fill
                                      className="object-cover"
                                    />
                                  </div>
                                ) : (
                                  <a
                                    href={att.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-2 p-2 bg-black/10 rounded"
                                  >
                                    <FileIcon className="h-4 w-4" />
                                    <span className="text-xs underline truncate max-w-[150px]">
                                      {att.filename || "Download File"}
                                    </span>
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Text Content */}
                      {message.content && (
                        <div className="px-4 py-2">
                          <p className="text-sm whitespace-pre-wrap">
                            {message.content}
                          </p>
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-muted-foreground/60 mt-1 italic">
                      {formatDistanceToNow(new Date(message.createdAt), {
                        addSuffix: true,
                      })}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Character count warning */}
      {newMessage.length > MAX_CONTENT_LENGTH * 0.9 && (
        <div className="px-4 py-1 text-xs text-right">
          <span
            className={
              newMessage.length > MAX_CONTENT_LENGTH
                ? "text-red-600 font-semibold"
                : "text-amber-600"
            }
          >
            {newMessage.length}/{MAX_CONTENT_LENGTH}
          </span>
        </div>
      )}

      {/* Typing Indicator - Fixed position above input */}
      {typingText && (
        <div className="px-4 py-2 bg-background/95 backdrop-blur-md border-t border-border/30 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex gap-1.5">
            <span
              className={`w-1.5 h-1.5 rounded-full ${accent.typing} bg-current animate-bounce`}
              style={{ animationDelay: "0ms" }}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full ${accent.typing} bg-current animate-bounce`}
              style={{ animationDelay: "150ms" }}
            />
            <span
              className={`w-1.5 h-1.5 rounded-full ${accent.typing} bg-current animate-bounce`}
              style={{ animationDelay: "300ms" }}
            />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground/80">
            {typingText}
          </span>
        </div>
      )}
          {/* Message Input */}
      <div className="p-4 bg-muted/20 border-t border-border/50 backdrop-blur-sm space-y-3">
        {/* Attachment Previews */}
        {attachments.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-2">
            {attachments.map((att, idx) => (
              <div
                key={idx}
                className="relative h-16 w-16 shrink-0 rounded border border-border/50 overflow-hidden group"
              >
                {att.fileType.startsWith("image/") ? (
                  <Image
                    src={att.url}
                    alt={att.filename}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center bg-muted/50">
                    <FileIcon className="h-6 w-6 text-muted-foreground" />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => removeAttachment(idx)}
                  className="absolute top-0 right-0 bg-destructive text-white p-0.5 rounded-bl opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
        
        <form onSubmit={handleSendMessage} className="flex gap-3 items-end">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            className="hidden"
            multiple
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
          />

          {/* Attachment Button */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={uploading || attachments.length >= 5}
            onClick={() => fileInputRef.current?.click()}
            className={`text-muted-foreground hover:text-foreground transition-colors shrink-0 ${accent.attachHover}`}
          >
            {uploading ? (
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
            ) : (
              <Paperclip className="h-5 w-5" />
            )}
          </Button>

          {/* Custom Offer Button */}
          <Dialog open={offerDialogOpen} onOpenChange={setOfferDialogOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className={`text-muted-foreground hover:text-foreground transition-colors shrink-0 ${accent.attachHover}`}
                title="Make a Custom Offer"
              >
                <Gift className="h-5 w-5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-background border-border shadow-2xl">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black tracking-tighter uppercase italic">Create Custom Offer</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 pt-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                    What is this for?
                  </label>
                  <Input
                    value={offerTitle}
                    onChange={(e) => setOfferTitle(e.target.value)}
                    placeholder="e.g. Bespoke Embroidery"
                    className="bg-muted/50 border-border/50 h-12 focus:ring-primary/20"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                    Detailed Scope
                  </label>
                  <textarea
                    value={offerDescription}
                    onChange={(e) => setOfferDescription(e.target.value)}
                    placeholder="Provide specific details about the customization..."
                    rows={4}
                    className="w-full px-4 py-3 bg-muted/50 border border-border/50 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all resize-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                    Value (BDT)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">৳</span>
                    <Input
                      type="number"
                      value={offerBudget}
                      onChange={(e) => setOfferBudget(e.target.value)}
                      placeholder="Pricing estimate"
                      className="pl-8 bg-muted/50 border-border/50 h-12"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleCreateOffer}
                  disabled={
                    creatingOffer ||
                    !offerTitle.trim() ||
                    !offerDescription.trim()
                  }
                  className={`w-full ${accent.sendBtn} h-12 text-white font-bold rounded-xl shadow-lg transition-all hover:scale-[1.02] active:scale-95`}
                >
                  {creatingOffer ? (
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                  ) : (
                    <Gift className="h-5 w-5 mr-2" />
                  )}
                  Launch Custom Offer
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Input
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              emitTyping();
            }}
            placeholder="Securely message..."
            className="flex-1 bg-muted/50 border-border/50 h-10 px-4 focus-visible:ring-primary shadow-inner"
            disabled={sending}
            maxLength={MAX_CONTENT_LENGTH}
          />
          <Button
            type="submit"
            disabled={
              sending ||
              (!newMessage.trim() && attachments.length === 0) ||
              newMessage.length > MAX_CONTENT_LENGTH
            }
            className={`${accent.sendBtn} h-10 w-10 shrink-0 rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95`}
            size="icon"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>

        </form>
      </div>
    </div>
  );
}
