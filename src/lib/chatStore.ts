import { create } from "zustand";
import { Thread } from "@/components/chat/ThreadList";

interface Message {
  _id: string;
  threadId: string;
  senderId: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: { avatar?: { url: string } };
    artisanMetadata?: { displayName?: string };
  };
  content: string;
  attachments?: any[];
  isSystem: boolean;
  createdAt: string;
}

interface ChatState {
  threads: Thread[];
  // Cache messages per thread: { [threadId]: Message[] }
  messages: Record<string, Message[]>;
  // Track unread counts per thread: { [threadId]: number }
  unreadCounts: Record<string, number>;
  onlineUsers: Set<string>;
  loading: boolean;
  error: boolean;
  initialized: boolean;

  // Actions
  setThreads: (threads: Thread[]) => void;
  addThread: (thread: Thread) => void;
  updateThread: (threadId: string, updates: Partial<Thread>) => void;

  // Message Actions
  // HasMore state per thread
  hasMore: Record<string, boolean>;

  setMessages: (threadId: string, messages: Message[]) => void;
  prependMessages: (threadId: string, messages: Message[]) => void;
  addMessage: (threadId: string, message: Message) => void;
  setHasMore: (threadId: string, hasMore: boolean) => void;

  setUnreadCount: (threadId: string, count: number) => void;
  incrementUnreadCount: (threadId: string) => void;
  clearUnreadCount: (threadId: string) => void;

  setOnlineUsers: (userIds: string[]) => void;
  addOnlineUser: (userId: string) => void;
  removeOnlineUser: (userId: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: boolean) => void;
  setInitialized: (initialized: boolean) => void;
  reset: () => void;

  // Floating popup state
  openPopups: string[]; // thread IDs of open popups (max 2)
  minimizedPopups: string[]; // thread IDs of minimized popups
  openPopup: (threadId: string) => void;
  closePopup: (threadId: string) => void;
  minimizePopup: (threadId: string) => void;
  restorePopup: (threadId: string) => void;
  closeAllPopups: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  threads: [],
  messages: {},
  unreadCounts: {},
  hasMore: {},
  onlineUsers: new Set(),
  loading: false,
  error: false,
  initialized: false,
  openPopups: [],
  minimizedPopups: [],

  setThreads: (threads) => set({ threads }),

  addThread: (thread) =>
    set((state) => {
      if (state.threads.some((t) => t._id === thread._id)) {
        return state;
      }
      return { threads: [thread, ...state.threads] };
    }),

  updateThread: (threadId, updates) =>
    set((state) => {
      const idx = state.threads.findIndex((t) => t._id === threadId);
      if (idx === -1) return state;

      const updatedThreads = [...state.threads];
      updatedThreads[idx] = { ...updatedThreads[idx], ...updates };

      if (updates.lastMessage) {
        const [thread] = updatedThreads.splice(idx, 1);
        updatedThreads.unshift(thread);
      }

      return { threads: updatedThreads };
    }),

  setMessages: (threadId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [threadId]: messages },
    })),

  prependMessages: (threadId, messages) =>
    set((state) => {
      const current = state.messages[threadId] || [];
      // Combine new older messages + current messages
      // Ensure no duplicates just in case
      const newIds = new Set(messages.map((m) => m._id));
      const filteredCurrent = current.filter((m) => !newIds.has(m._id));
      return {
        messages: {
          ...state.messages,
          [threadId]: [...messages, ...filteredCurrent],
        },
      };
    }),

  addMessage: (threadId, message) =>
    set((state) => {
      const currentMessages = state.messages[threadId] || [];
      if (currentMessages.find((m) => m._id === message._id)) return state;

      return {
        messages: {
          ...state.messages,
          [threadId]: [...currentMessages, message],
        },
      };
    }),

  setHasMore: (threadId, hasMore) =>
    set((state) => ({
      hasMore: { ...state.hasMore, [threadId]: hasMore },
    })),

  setUnreadCount: (threadId, count) =>
    set((state) => ({
      unreadCounts: { ...state.unreadCounts, [threadId]: count },
    })),

  incrementUnreadCount: (threadId) =>
    set((state) => ({
      unreadCounts: {
        ...state.unreadCounts,
        [threadId]: (state.unreadCounts[threadId] || 0) + 1,
      },
    })),

  clearUnreadCount: (threadId) =>
    set((state) => ({
      unreadCounts: { ...state.unreadCounts, [threadId]: 0 },
    })),

  setOnlineUsers: (userIds) => set({ onlineUsers: new Set(userIds) }),

  addOnlineUser: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.add(userId);
      return { onlineUsers: newSet };
    }),

  removeOnlineUser: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.delete(userId);
      return { onlineUsers: newSet };
    }),

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setInitialized: (initialized) => set({ initialized }),

  reset: () =>
    set({
      threads: [],
      messages: {},
      unreadCounts: {},
      hasMore: {},
      onlineUsers: new Set(),
      loading: false,
      error: false,
      initialized: false,
      openPopups: [],
      minimizedPopups: [],
    }),

  // Floating popup actions
  openPopup: (threadId) =>
    set((state) => {
      // If already open, just make sure it's not minimized
      if (state.openPopups.includes(threadId)) {
        return {
          minimizedPopups: state.minimizedPopups.filter(
            (id) => id !== threadId,
          ),
        };
      }
      // Max 3 popups — evict oldest if full
      const next = [...state.openPopups, threadId];
      if (next.length > 3) next.shift();
      return {
        openPopups: next,
        minimizedPopups: state.minimizedPopups.filter((id) => id !== threadId),
      };
    }),

  closePopup: (threadId) =>
    set((state) => ({
      openPopups: state.openPopups.filter((id) => id !== threadId),
      minimizedPopups: state.minimizedPopups.filter((id) => id !== threadId),
    })),

  minimizePopup: (threadId) =>
    set((state) => ({
      minimizedPopups: state.minimizedPopups.includes(threadId)
        ? state.minimizedPopups
        : [...state.minimizedPopups, threadId],
    })),

  restorePopup: (threadId) =>
    set((state) => ({
      minimizedPopups: state.minimizedPopups.filter((id) => id !== threadId),
    })),

  closeAllPopups: () => set({ openPopups: [], minimizedPopups: [] }),
}));
