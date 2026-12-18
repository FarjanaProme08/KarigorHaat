"use client";

import { useState, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ThreadList } from "@/components/chat/ThreadList";
import { MessageSquare, ArrowLeft, Loader2, Search } from "lucide-react";
import { useChatStore } from "@/lib/chatStore";

function ArtisanMessagesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const threadFromUrl = searchParams.get("thread");
  const [selectedThread, setSelectedThread] = useState<string | null>(
    threadFromUrl,
  );

  const { threads, loading, error, onlineUsers } = useChatStore();
  const [searchQuery, setSearchQuery] = useState("");

  // Sync selected thread to URL
  const handleSelectThread = useCallback(
    (threadId: string) => {
      setSelectedThread(threadId);
      router.replace(`/artisan/messages?thread=${threadId}`, { scroll: false });
    },
    [router],
  );

  // Filter threads by search and type
  const generalThreads = threads.filter((t) => t.type === "GENERAL");
  const filteredThreads = searchQuery.trim()
    ? generalThreads.filter((t) =>
        t.participants.some((p) =>
          p.name.toLowerCase().includes(searchQuery.toLowerCase()),
        ),
      )
    : generalThreads;

  return (
    <div className="h-[calc(100vh-64px)] flex bg-background overflow-hidden">
      {/* Thread List Sidebar */}
      <div
        className={`w-full md:w-[360px] shrink-0 border-r border-border flex flex-col ${
          selectedThread ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Header */}
        <div className="p-5 border-b border-border/50 bg-background/50 backdrop-blur-md flex items-center gap-4">
          <button 
            onClick={() => router.push("/artisan")}
            className="p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-all"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-2xl font-black tracking-tighter text-foreground flex items-center gap-3 italic">
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
               <MessageSquare className="h-6 w-6" />
            </div>
            Inbox
          </h1>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-border/50 bg-muted/20">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground group-focus-within:text-amber-500 transition-colors" />
            <input
              type="text"
              placeholder="Search by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-border/50 rounded-xl focus:outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500/50 bg-background text-foreground placeholder:text-muted-foreground/50 transition-all"
            />
          </div>
        </div>

        {loading && threads.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500" />
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center text-red-500 p-4">
            Failed to load conversations
          </div>
        ) : filteredThreads.length === 0 && searchQuery ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center text-muted-foreground">
              <Search className="h-10 w-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-foreground">No results found</p>
              <p className="text-sm mt-1">Try a different search term</p>
            </div>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="text-center text-muted-foreground">
              <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
              <p className="font-medium text-foreground">No conversations yet</p>
            </div>
          </div>
        ) : (
          <ThreadList
            threads={filteredThreads}
            selectedId={selectedThread}
            onSelect={handleSelectThread}
            accentColor="amber"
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
            <div className="md:hidden p-4 bg-background border-b border-border/50 sticky top-0 z-10 backdrop-blur-md">
              <button
                onClick={() => {
                  setSelectedThread(null);
                  router.replace("/artisan/messages", { scroll: false });
                }}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground font-bold text-xs uppercase tracking-widest transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Inbox
              </button>
            </div>
            <ChatWindow
              key={selectedThread}
              threadId={selectedThread}
              accentColor="amber"
              className="flex-1 border-0 rounded-none bg-transparent shadow-none"
            />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-muted/5">
            <div className="text-center px-6">
              <div className="relative inline-block mb-8">
                <div className="absolute inset-0 bg-amber-500/10 blur-3xl rounded-full" />
                <div className="relative p-6 bg-card border border-border/50 rounded-3xl shadow-2xl">
                   <MessageSquare className="h-16 w-16 text-amber-500/20" />
                </div>
              </div>
              <h2 className="text-2xl font-black tracking-tighter text-foreground mb-2">Private Channel</h2>
              <p className="text-sm font-medium text-muted-foreground max-w-xs mx-auto">
                Securely collaborate with collectors and stakeholders. Select a thread on the left to start.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ArtisanMessagesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
        </div>
      }
    >
      <ArtisanMessagesContent />
    </Suspense>
  );
}
