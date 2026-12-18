"use client";

import { useState, useCallback, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ThreadList } from "@/components/chat/ThreadList";
import {
  MessageSquare,
  ArrowLeft,
  Search,
  Palette,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useChatStore } from "@/lib/chatStore";

function BuyerMessagesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const threadFromUrl = searchParams.get("thread");
  const [selectedThread, setSelectedThread] = useState<string | null>(
    threadFromUrl,
  );

  const { threads, loading, error, onlineUsers } = useChatStore();
  const [searchQuery, setSearchQuery] = useState("");

  // Sync state with URL when it changes (e.g., from navigation)
  useEffect(() => {
    if (threadFromUrl && threadFromUrl !== selectedThread) {
      setSelectedThread(threadFromUrl);
    }
  }, [threadFromUrl, selectedThread]);

  // Sync selected thread to URL
  const handleSelectThread = useCallback(
    (threadId: string) => {
      setSelectedThread(threadId);
      router.replace(`/buyer/messages?thread=${threadId}`, { scroll: false });
    },
    [router],
  );

  // Filter threads by search
  // Only include GENERAL threads
  const filteredThreads = threads
    .filter((t) => t.type === "GENERAL")
    .filter((t) =>
      searchQuery.trim() === ""
        ? true
        : t.participants.some((p) =>
            p.name.toLowerCase().includes(searchQuery.toLowerCase()),
          ),
    );

  return (
    <div className="h-[calc(100vh-64px)] flex bg-background overflow-hidden">
      {/* Thread List Sidebar */}
      <div
        className={`w-full md:w-[360px] shrink-0 border-r flex flex-col ${
          selectedThread ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Header */}
        <div className="p-4 border-b bg-emerald-500/10">
          <h1 className="text-xl font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            Messages
          </h1>
        </div>

        {/* Search */}
        <div className="p-3 border-b">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 bg-muted/50"
            />
          </div>
        </div>

        {loading && threads.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center text-red-500 p-4">
            Failed to load conversations
          </div>
        ) : filteredThreads.length === 0 && searchQuery ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center text-gray-500">
              <Search className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No results found</p>
              <p className="text-sm mt-1">Try a different search term</p>
            </div>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center text-gray-500">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-40" />
              <p className="font-medium text-gray-700">No conversations yet</p>
              <p className="text-sm mt-1 mb-4">
                Start a conversation by messaging an artisan
              </p>
              <Link
                href="/artisans"
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition-colors"
              >
                <Palette className="h-4 w-4" />
                Browse Artisans
              </Link>
            </div>
          </div>
        ) : (
          <ThreadList
            threads={filteredThreads}
            selectedId={selectedThread}
            onSelect={handleSelectThread}
            accentColor="emerald"
            onlineUserIds={onlineUsers}
          />
        )}
      </div>

      {/* Chat Window */}
      <div
        className={`flex-1 flex flex-col ${
          selectedThread ? "flex" : "hidden md:flex"
        }`}
      >
        {selectedThread ? (
          <>
            {/* Mobile back button */}
            <div className="md:hidden p-2 border-b">
              <button
                onClick={() => {
                  setSelectedThread(null);
                  router.replace("/buyer/messages", { scroll: false });
                }}
                className="flex items-center gap-1 text-emerald-600 hover:text-emerald-700"
              >
                <ArrowLeft className="h-4 w-4" />
                <span className="text-sm">Back</span>
              </button>
            </div>
            <ChatWindow
              key={selectedThread}
              threadId={selectedThread}
              accentColor="emerald"
              className="flex-1 border-0 rounded-none"
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">Select a conversation</p>
              <p className="text-sm mt-1 text-muted-foreground">
                Choose a thread from the left to start messaging
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function BuyerMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <BuyerMessagesContent />
    </Suspense>
  );
}
