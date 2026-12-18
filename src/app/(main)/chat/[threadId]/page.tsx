"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Send, Paperclip, Loader2 } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import QuoteCard from "@/components/custom-orders/QuoteCard";

interface Message {
  _id: string;
  content: string;
  attachments: any[];
  isSystem: boolean;
  sender: {
    _id: string;
    name: string;
    avatar?: { url: string };
    isOwn: boolean;
  };
  createdAt: string;
}

interface ChatData {
  thread: {
    _id: string;
    type: string;
    participants: Array<{
      _id: string;
      name: string;
      avatar?: { url: string };
    }>;
    customOrder?: {
      _id: string;
      title: string;
      status: string;
    };
  };
  messages: Message[];
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const threadId = params.threadId as string;

  const [chatData, setChatData] = useState<ChatData | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/chat/${threadId}`);
      if (res.ok) {
        const data = await res.json();
        setChatData(data.data || data);
      }
    } catch (error) {
      console.error("Error fetching messages:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (threadId) {
      fetchMessages();
      const interval = setInterval(fetchMessages, 3000); // Poll every 3 seconds
      return () => clearInterval(interval);
    }
  }, [threadId]);

  useEffect(() => {
    scrollToBottom();
  }, [chatData?.messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/chat/${threadId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: message }),
      });

      if (res.ok) {
        setMessage("");
        await fetchMessages();
      }
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (!chatData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Chat not found</p>
          <Link
            href="/buyer/custom-orders"
            className="text-emerald-600 hover:underline"
          >
            Go back
          </Link>
        </div>
      </div>
    );
  }

  const otherParticipant = chatData.thread.participants[0];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/buyer/custom-orders">
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <ArrowLeft className="h-5 w-5" />
              </button>
            </Link>
            <div className="flex items-center gap-3">
              {otherParticipant?.avatar?.url ? (
                <Image
                  src={otherParticipant.avatar.url}
                  alt={otherParticipant.name}
                  width={40}
                  height={40}
                  className="rounded-full"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-semibold">
                  {otherParticipant?.name?.charAt(0)}
                </div>
              )}
              <div>
                <h2 className="font-semibold text-gray-900">
                  {otherParticipant?.name}
                </h2>
                {chatData.thread.customOrder && (
                  <p className="text-sm text-gray-600">
                    {chatData.thread.customOrder.title}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="container mx-auto px-4 py-6 max-w-4xl">
        <div className="bg-white rounded-xl shadow-sm border min-h-[600px] flex flex-col">
          <div className="flex-1 p-6 overflow-y-auto space-y-4">
            {chatData.messages.map((msg) => (
              <div
                key={msg._id}
                className={`flex ${
                  msg.sender.isOwn ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[70%] ${
                    msg.sender.isOwn ? "order-2" : "order-1"
                  }`}
                >
                  {msg.isSystem ? (
                    <div className="text-center">
                      <p className="text-sm text-gray-500 bg-gray-100 rounded-lg px-4 py-2">
                        {msg.content}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-xs text-gray-500">
                          {msg.sender.name}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <div
                        className={`rounded-lg px-4 py-2 ${
                          msg.sender.isOwn
                            ? "bg-emerald-600 text-white"
                            : "bg-gray-100 text-gray-900"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="border-t p-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Attach file"
              >
                <Paperclip className="h-5 w-5 text-gray-600" />
              </button>
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                disabled={sending}
              />
              <button
                type="submit"
                disabled={!message.trim() || sending}
                className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Send
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
