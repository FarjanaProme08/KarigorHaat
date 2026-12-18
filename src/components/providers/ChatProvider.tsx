"use client";

import { useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import { io, Socket } from "socket.io-client";
import { useChatStore } from "@/lib/chatStore";
import { toast } from "sonner";
import { usePathname } from "next/navigation";
import { useNotificationStore } from "@/lib/notificationStore";

let socketInstance: Socket | null = null;

/** Access the shared socket from outside ChatProvider (e.g. to emit events). */
export function getSocketInstance(): Socket | null {
  return socketInstance;
}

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

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const {
    setOnlineUsers,
    addOnlineUser,
    removeOnlineUser,
    updateThread,
    setThreads,
    setLoading,
    setError,
    setInitialized,
    initialized,
    reset,
    incrementUnreadCount,
    threads,
  } = useChatStore();

  const {
    notifications,
    setNotifications,
    setUnreadCount: setNotifUnreadCount,
    initialized: notifInitialized,
    setInitialized: setNotifInitialized,
    addNotification,
    unreadCount,
  } = useNotificationStore();

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Initialize audio for notifications
  useEffect(() => {
    audioRef.current = new Audio("/sounds/notification.mp3"); // Ensure this file exists or use a CDN
    // Request notification permission on mount
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  // Fetch initial threads & notifications
  useEffect(() => {
    const token = (session as any)?.token || (session as any)?.accessToken;
    if (!token) return;

    if (!initialized) {
      // Fetch threads
      (async () => {
        setLoading(true);
        try {
          const res = await fetch("/api/chat");
          const data = await res.json();
          if (res.ok) {
            const rawThreads = data?.data?.threads || data?.threads || [];
            const formattedThreads = rawThreads.map((t: any) => ({
              _id: t._id,
              type: t.type,
              participants: (t.participants || []).map((p: any) => ({
                _id: p._id,
                name:
                  p.artisanMetadata?.displayName ||
                  `${p.firstName || ""} ${p.lastName || ""}`.trim() ||
                  p.name ||
                  "Unknown User",
                avatar: p.profile?.avatar || p.avatar,
                lastSeen: p.lastSeen || null,
              })),
              customOrder: t.customOrder,
              lastMessage: t.lastMessage,
              lastMessageAt: t.lastMessageAt,
            }));
            setThreads(formattedThreads);
            setInitialized(true);
          }
        } catch (err) {
          setError(true);
        } finally {
          setLoading(false);
        }
      })();
    }

    if (!notifInitialized) {
      // Fetch Notifications
      (async () => {
        try {
          const res = await fetch("/api/notifications?limit=20");
          if (res.ok) {
            const data = await res.json();
            setNotifications(data.data?.notifications || []);
            setNotifUnreadCount(data.data?.unreadCount || 0);
            setNotifInitialized(true);
          }
        } catch (e) {}
      })();
    }
  }, [session, initialized, notifInitialized]);

  // WebSocket Connection & Event Listeners
  useEffect(() => {
    const token = (session as any)?.token || (session as any)?.accessToken;
    if (!token) {
      if (socketInstance) {
        socketInstance.disconnect();
        socketInstance = null;
        reset(); // Reset store on logout
      }
      return;
    }

    const socket = getSocket(token);

    // --- Message/Thread Updates ---
    const handleThreadUpdate = (data: {
      threadId: string;
      lastMessage: {
        content: string;
        senderName: string;
        createdAt: string;
        isOwn: boolean;
      };
    }) => {
      // 1. Update store
      updateThread(data.threadId, {
        lastMessage: data.lastMessage,
        lastMessageAt: data.lastMessage.createdAt,
      });

      // 2. Notifications (if conditions met)
      if (!data.lastMessage.isOwn) {
        // Use store action to increment global unread
        // We can check if we are on this thread page to avoid incrementing?
        // Actually, better to increment and let the Page clear it if it's open.
        // But for now, we just increment.
        useChatStore.getState().incrementUnreadCount(data.threadId);

        // Play sound
        if (audioRef.current) {
          audioRef.current.play().catch(() => {});
        }

        // Browser Notification & Toast
        // Check if user is currently viewing this thread logic could be added here
        // For now, if window is hidden or path doesn't match, notify.
        const isOnMessagesPage = pathname?.includes("/messages");
        const isFocused = document.hasFocus();

        if (!isFocused || !isOnMessagesPage) {
          // Desktop Notification
          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(
              `New message from ${data.lastMessage.senderName}`,
              {
                body: data.lastMessage.content,
                icon: "/logo.png",
              },
            );
          }

          // Tab Title Update
          document.title = `(1) New Message - KarigorHaat`;
          setTimeout(() => {
            document.title = "KarigorHaat - Handicraft & Custom Order Marketplace";
          }, 5000);

          // Open floating chat popup on desktop (only for messaging threads, not support)
          const threadInfo = useChatStore
            .getState()
            .threads.find((t) => t._id === data.threadId);
          const popupTypes = ["GENERAL", "CUSTOM_ORDER_NEGOTIATION", "ORDER"];
          if (!threadInfo?.type || popupTypes.includes(threadInfo.type)) {
            useChatStore.getState().openPopup(data.threadId);
          }
        }
      }
    };

    const handleNewThread = (thread: any) => {
      // Logic to handle completely new thread creation via socket if supported
      // For now usually handled via REST response, but good to have listener
    };

    // --- Presence ---
    const handleUserOnline = (data: { userId: string }) => {
      addOnlineUser(data.userId);
    };

    const handleUserOffline = (data: { userId: string; lastSeen: string }) => {
      removeOnlineUser(data.userId);
      // Also update lastSeen in threads if needed, simplified for now
    };

    socket.on("thread:update", handleThreadUpdate);
    socket.on("user:online", handleUserOnline);
    socket.on("user:offline", handleUserOffline);

    // --- Global Notifications (NEW) ---
    const handleNewNotification = (notif: any) => {
      // 1. Update Notification Store
      // We need to import useNotificationStore dynamically or outside
      // but since this is inside Component, we can use the hook if we utilize it in the component body
      // Actually, we should call the store actions directly or via hook instance.
      // Let's rely on the store being available.
      useNotificationStore.getState().addNotification(notif);

      // 2. Play Sound
      if (audioRef.current) {
        audioRef.current.play().catch(() => {});
      }

      // 3. Browser Notification & Toast
      const isFocused = document.hasFocus();
      if (!isFocused) {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(notif.title, {
            body: notif.message,
            icon: "/logo.png",
          });
        }

        document.title = `(${useNotificationStore.getState().unreadCount}) New Notification`;
        setTimeout(() => {
          document.title = "KarigorHaat - Handicraft & Custom Order Marketplace";
        }, 5000);
      }

      toast.message(notif.title, {
        description: notif.message,
      });
    };

    socket.on("notification:new", handleNewNotification);

    return () => {
      socket.off("thread:update", handleThreadUpdate);
      socket.off("user:online", handleUserOnline);
      socket.off("user:offline", handleUserOffline);
      socket.off("notification:new", handleNewNotification);
    };
  }, [session, pathname, threads]); // Re-run if session changes

  // Periodic Presence Check (keep alive / sync)
  useEffect(() => {
    const token = (session as any)?.token || (session as any)?.accessToken;
    if (!token || threads.length === 0) return;

    const socket = getSocket(token);

    const checkPresence = () => {
      const allParticipantIds = Array.from(
        new Set(threads.flatMap((t) => t.participants.map((p) => p._id))),
      );

      if (allParticipantIds.length === 0) return;

      socket.emit(
        "presence:check",
        { userIds: allParticipantIds },
        (res: { online: string[] }) => {
          if (res?.online) {
            setOnlineUsers(res.online);
          }
        },
      );
    };

    checkPresence(); // Run once on threads change
    const interval = setInterval(checkPresence, 60000); // Every minute

    return () => clearInterval(interval);
  }, [threads.length, session]);

  return <>{children}</>;
}
