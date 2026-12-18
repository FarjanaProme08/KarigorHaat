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
  accentColor?: "emerald" | "amber" | "teal";
  onlineUserIds?: Set<string>;
}

const accentStyles = {
  emerald: {
    selected: "bg-emerald-500/10 border-l-4 border-l-emerald-500 dark:bg-emerald-500/20",
    orderText: "text-emerald-600 dark:text-emerald-400",
    avatar: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300",
  },
  amber: {
    selected: "bg-amber-500/10 border-l-4 border-l-amber-500 dark:bg-amber-500/20",
    orderText: "text-amber-600 dark:text-amber-400",
    avatar: "bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300",
  },
  teal: {
    selected: "bg-teal-500/10 border-l-4 border-l-teal-500 dark:bg-teal-500/20",
    orderText: "text-teal-600 dark:text-teal-400",
    avatar: "bg-teal-100 text-teal-700 dark:bg-teal-900/50 dark:text-teal-300",
  },
};

export function ThreadList({
  threads,
  selectedId,
  onSelect,
  accentColor = "emerald",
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
