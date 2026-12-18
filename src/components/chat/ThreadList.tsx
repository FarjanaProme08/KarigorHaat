"use client";

import { User, MessageSquare } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// ============================================================================
// Types
// ============================================================================

export interface ThreadParticipant {
  _id: string;
  name: string;
  avatar?: { url: string };
  lastSeen?: string;
}

export interface Thread {
  _id: string;
  type: string;
  participants: ThreadParticipant[];
  customOrder?: { _id: string; title: string; status: string };
  lastMessage?: {
    content: string;
    senderName: string;
    createdAt: string;
    isOwn: boolean;
  };
  lastMessageAt?: string;
}

// ============================================================================
// ThreadList Component
// ============================================================================

interface ThreadListProps {
  threads: Thread[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  accentColor?: "indigo" | "terracotta" | "emerald" | "amber" | "teal";
  onlineUserIds?: Set<string>;
}

const INDIGO_THREAD = {
  selected: "bg-indigo-500/10 border-l-4 border-l-indigo-600 dark:bg-indigo-500/20",
  orderText: "text-indigo-600 dark:text-indigo-400",
  avatar: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300",
};

const TERRACOTTA_THREAD = {
  selected: "bg-orange-500/10 border-l-4 border-l-orange-600 dark:bg-orange-500/20",
  orderText: "text-orange-600 dark:text-orange-400",
  avatar: "bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300",
};

const accentStyles = {
  indigo: INDIGO_THREAD,
  emerald: INDIGO_THREAD,
  terracotta: TERRACOTTA_THREAD,
  amber: {
    selected: "bg-amber-500/10 border-l-4 border-l-amber-500 dark:bg-amber-500/20",
    orderText: "text-amber-600 dark:text-amber-400",
    avatar: "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300",
  },
  teal: TERRACOTTA_THREAD,
};

export function ThreadList({
  threads,
  selectedId,
  onSelect,
  accentColor = "indigo",
  onlineUserIds = new Set(),
}: ThreadListProps) {
  const styles = accentStyles[accentColor];

  if (threads.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center p-8 bg-background">
        <div className="text-center text-muted-foreground">
          <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
          <p className="font-bold text-foreground">No conversations yet</p>
          <p className="text-sm mt-1">Your message history will appear here</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-background custom-scrollbar">
      {threads.map((thread) => {
        const isSelected = thread._id === selectedId;

        // Show all participants, not just the first
        const participantNames = thread.participants
          .map((p) => p.name || "Unknown")
          .join(", ");
        const firstParticipant = thread.participants[0];
        const initial = firstParticipant?.name?.charAt(0)?.toUpperCase() || "?";

        // Check if any participant is online
        const isAnyOnline = thread.participants.some((p) =>
          onlineUserIds.has(p._id),
        );

        // Get last seen for the first participant (for display)
        const lastSeenStr = firstParticipant?.lastSeen;

        return (
          <button
            key={thread._id}
            onClick={() => onSelect(thread._id)}
            className={`w-full p-4 flex items-start gap-4 text-left hover:bg-muted/50 transition-all border-b border-border/50 relative group ${
              isSelected ? styles.selected : ""
            }`}
          >
            {/* Avatar with online indicator */}
            <div className="relative shrink-0">
              <div className="h-12 w-12 rounded-full bg-muted border border-border/50 flex items-center justify-center overflow-hidden transition-transform group-hover:scale-105">
                {firstParticipant?.avatar?.url ? (
                  <img
                    src={firstParticipant.avatar.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div
                    className={`h-full w-full flex items-center justify-center text-sm font-bold ${styles.avatar}`}
                  >
                    {initial}
                  </div>
                )}
              </div>
              {/* Online/Offline dot */}
              <span
                className={`absolute bottom-0 right-0 block h-3.5 w-3.5 rounded-full ring-2 ring-background ${
                  isAnyOnline ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-muted-foreground/30"
                }`}
              />
            </div>

            <div className="flex-1 min-w-0 py-0.5">
              <div className="flex items-center justify-between mb-1">
                <p className={`font-bold truncate ${isSelected ? "text-foreground" : "text-foreground/90"}`}>
                  {participantNames}
                </p>
                {thread.lastMessage && (
                  <span className="text-[10px] font-medium text-muted-foreground/70 uppercase tracking-tighter shrink-0 ml-2">
                    {formatDistanceToNow(
                      new Date(thread.lastMessage.createdAt),
                      { addSuffix: true },
                    )}
                  </span>
                )}
              </div>
              {thread.lastMessage && (
                <p className="text-sm text-muted-foreground truncate line-clamp-1">
                  {thread.lastMessage.isOwn ? <span className="text-primary/70 font-medium">You: </span> : ""}
                  {thread.lastMessage.content}
                </p>
              )}
              {/* Status Indicator text */}
              <div className="flex items-center gap-2 mt-1.5">
                 {isAnyOnline ? (
                   <span className="text-[10px] font-black uppercase tracking-widest text-emerald-500 opacity-90">Online Now</span>
                 ) : lastSeenStr ? (
                    <span className="text-[10px] font-medium text-muted-foreground/60 italic">
                      Active {formatDistanceToNow(new Date(lastSeenStr), { addSuffix: true })}
                    </span>
                 ) : null}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
