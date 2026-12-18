"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { X, Minus } from "lucide-react";
import { useChatStore } from "@/lib/chatStore";
import { ChatWindow } from "./ChatWindow";

// ============================================================================
// Helpers
// ============================================================================

function useIsMobile() {
  if (typeof window === "undefined") return true;
  return window.innerWidth < 768;
}

function getAccentForRole(role?: string): "emerald" | "amber" | "teal" {
  switch (role?.toLowerCase()) {
    case "artisan":
      return "amber";
    default:
      return "emerald";
  }
}

// ============================================================================
// Minimized Round Avatar Bubble
// ============================================================================

function MinimizedBubble({
  threadId,
  stackIndex,
}: {
  threadId: string;
  stackIndex: number;
}) {
  const { data: session } = useSession();
  const threads = useChatStore((s) => s.threads);
  const closePopup = useChatStore((s) => s.closePopup);
  const restorePopup = useChatStore((s) => s.restorePopup);
  const unreadCounts = useChatStore((s) => s.unreadCounts);
  const [isHovered, setIsHovered] = useState(false);

  const userId = (session as any)?.user?.id || (session as any)?.id;
  const thread = threads.find((t) => t._id === threadId);
  const otherParticipant = thread?.participants?.find((p) => p._id !== userId);
  const displayName = otherParticipant?.name || "Chat";
  const avatar = otherParticipant?.avatar;
  const lastMessage = thread?.lastMessage?.content || "";
  const unread = unreadCounts[threadId] || 0;

  // Stacked vertically from bottom, each bubble is 52px with 8px gap
  const bottomOffset = 16 + stackIndex * 60;

  return (
    <div
      className="fixed right-4 z-9998"
      style={{ bottom: `${bottomOffset}px` }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Hover tooltip — name + last message */}
      {isHovered && (
        <div className="absolute right-[60px] bottom-1 bg-card rounded-xl shadow-xl border border-border px-3 py-2.5 w-56 pointer-events-none animate-in fade-in slide-in-from-right-2 duration-200">
          <p className="text-sm font-bold text-foreground truncate">
            {displayName}
          </p>
          {lastMessage && (
            <p className="text-[10px] text-muted-foreground truncate mt-1">
              {lastMessage}
            </p>
          )}
        </div>
      )}

      {/* Round avatar button */}
      <div className="relative">
        <button
          onClick={() => restorePopup(threadId)}
          className="h-[52px] w-[52px] rounded-full shadow-2xl border-2 border-background hover:scale-110 active:scale-95 transition-all duration-200 overflow-hidden focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ring-offset-background"
        >
          {avatar?.url ? (
            <img
              src={avatar.url}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-primary flex items-center justify-center text-primary-foreground text-lg font-black">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </button>

        {/* Unread badge */}
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full border-2 border-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}

        {/* Close button on hover */}
        {isHovered && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              closePopup(threadId);
            }}
            className="absolute -top-1 -left-1 h-5 w-5 bg-foreground text-background rounded-full flex items-center justify-center hover:bg-destructive hover:text-white transition-all shadow-md active:scale-90"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Open Chat Popup Window
// ============================================================================

function OpenPopupWindow({
  threadId,
  index,
}: {
  threadId: string;
  index: number;
}) {
  const { data: session } = useSession();
  const threads = useChatStore((s) => s.threads);
  const closePopup = useChatStore((s) => s.closePopup);
  const minimizePopup = useChatStore((s) => s.minimizePopup);

  const role = session?.user?.role;
  const accent = getAccentForRole(role);
  const userId = (session as any)?.user?.id || (session as any)?.id;

  const thread = threads.find((t) => t._id === threadId);
  const otherParticipant = thread?.participants?.find((p) => p._id !== userId);
  const displayName = otherParticipant?.name || "Chat";
  const avatar = otherParticipant?.avatar;

  // Position: right side, each popup is 360px wide with 12px gap
  // Start after the minimized bubble column (52px + 16px padding + 12px gap = 80px)
  const rightOffset = 80 + index * (360 + 12);

  return (
    <div
      className="fixed bottom-4 z-9997 animate-in slide-in-from-bottom-4 duration-300"
      style={{ right: `${rightOffset}px`, width: "360px", height: "480px" }}
    >
      <div className="flex flex-col h-full bg-card rounded-2xl shadow-2xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-muted/30 border-b border-border/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-8 w-8 rounded-full border border-border/50 overflow-hidden shrink-0 shadow-sm">
              {avatar?.url ? (
                <img
                  src={avatar.url}
                  alt={displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="h-full w-full bg-primary flex items-center justify-center text-primary-foreground text-[10px] font-black italic">
                  {displayName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <p className="text-xs font-bold tracking-tight text-foreground truncate uppercase">
              {displayName}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => minimizePopup(threadId)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              title="Minimize"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => closePopup(threadId)}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
              title="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Chat content */}
        <div className="flex-1 overflow-hidden">
          <ChatWindow
            key={threadId}
            threadId={threadId}
            accentColor={accent}
            className="h-full border-0 rounded-none shadow-none"
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// FloatingChatPopup — Main Renderer
// ============================================================================

export default function FloatingChatPopup() {
  const pathname = usePathname();
  const { status } = useSession();
  const openPopups = useChatStore((s) => s.openPopups);
  const minimizedPopups = useChatStore((s) => s.minimizedPopups);
  const closeAllPopups = useChatStore((s) => s.closeAllPopups);

  const isOnMessagesPage = pathname?.includes("/messages");
  const isMobile = useIsMobile();

  // Auto-close popups when navigating to the messages page
  useEffect(() => {
    if (isOnMessagesPage && openPopups.length > 0) {
      closeAllPopups();
    }
  }, [isOnMessagesPage]);

  // Don't render on mobile, unauthenticated, or messages page
  if (isMobile || status !== "authenticated" || isOnMessagesPage) {
    return null;
  }

  // Split into open (expanded) and minimized
  const expandedPopups = openPopups.filter(
    (id) => !minimizedPopups.includes(id),
  );
  const minimizedList = openPopups.filter((id) => minimizedPopups.includes(id));

  if (expandedPopups.length === 0 && minimizedList.length === 0) return null;

  return (
    <>
      {/* Minimized round bubbles — stacked vertically in the bottom-right */}
      {minimizedList.map((threadId, i) => (
        <MinimizedBubble key={threadId} threadId={threadId} stackIndex={i} />
      ))}

      {/* Open chat windows — side by side from right */}
      {expandedPopups.map((threadId, i) => (
        <OpenPopupWindow key={threadId} threadId={threadId} index={i} />
      ))}
    </>
  );
}
