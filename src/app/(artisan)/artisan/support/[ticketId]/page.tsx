"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChatWindow } from "@/components/chat/ChatWindow";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Clock,
  Tag,
  CheckCircle,
  Paperclip,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";

interface SupportTicket {
  _id: string;
  code: string;
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "ON_HOLD" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  category: string;
  createdAt: string;
  updatedAt: string;
  conversationThreadId?: string;
  assignedToId?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
  attachments?: {
    url: string;
    filename?: string;
    mimeType?: string;
  }[];
}

const statusConfig = {
  OPEN: { label: "Open", color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20" },
  IN_PROGRESS: { label: "In Progress", color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20" },
  ON_HOLD: { label: "On Hold", color: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20" },
  RESOLVED: { label: "Resolved", color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20" },
  CLOSED: { label: "Closed", color: "bg-muted text-muted-foreground border-border" },
};

const priorityConfig = {
  LOW: { label: "Low", color: "text-muted-foreground" },
  MEDIUM: { label: "Medium", color: "text-blue-600 dark:text-blue-400" },
  HIGH: { label: "High", color: "text-orange-600 dark:text-orange-400" },
  URGENT: { label: "Urgent", color: "text-red-600 dark:text-red-400" },
};

const categoryLabels: Record<string, string> = {
  ORDER: "Order Issue",
  PAYMENT: "Payment",
  DELIVERY: "Delivery",
  ACCOUNT: "Account",
  CUSTOM_ORDER: "Custom Order",
  TECHNICAL: "Technical",
  OTHER: "Other",
};

export default function ArtisanSupportDetailPage({
  params,
}: {
  params: Promise<{ ticketId: string }>;
}) {
  const { ticketId } = use(params);
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        const res = await fetch(`/api/support/tickets/${ticketId}`);
        if (!res.ok) throw new Error("Failed to fetch ticket");
        const data = await res.json();
        setTicket(data.ticket);
      } catch (err) {
        setError("Failed to load ticket details");
      } finally {
        setLoading(false);
      }
    };

    if (sessionStatus === "authenticated") {
      fetchTicket();
    }
  }, [ticketId, sessionStatus]);

  const handleCloseTicket = async () => {
    if (!confirm("Close this ticket?")) return;

    setUpdating(true);
    try {
      const res = await fetch(`/api/support/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CLOSED" }),
      });

      if (!res.ok) throw new Error("Failed to close ticket");

      const data = await res.json();
      setTicket(data.ticket);
    } catch (err) {
      toast.error("Failed to close ticket");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">{error || "Ticket not found"}</p>
          <Link href="/artisan/support">
            <Button variant="outline" className="mt-4 border-border">
              Back to Support
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const status = statusConfig[ticket.status];
  const priority = priorityConfig[ticket.priority];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Back Button */}
        <Link
          href="/artisan/support"
          className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6 transition-colors font-medium"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Support
        </Link>

        {/* Ticket Header */}
        <Card className="mb-6 shadow-sm border-border bg-card">
          <CardHeader className="p-4 md:pb-4 md:p-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs md:text-sm font-mono text-muted-foreground">
                  {ticket.code}
                </p>
                <CardTitle className="text-xl md:text-2xl font-bold text-foreground line-clamp-2">{ticket.subject}</CardTitle>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" className={`${status.color} border shadow-xs text-xs`}>{status.label}</Badge>
                {ticket.status !== "CLOSED" && ticket.status !== "RESOLVED" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCloseTicket}
                    disabled={updating}
                    className="h-8 text-xs text-red-600 border-red-500/20 hover:bg-red-500/10 hover:text-red-700 transition-colors"
                  >
                    {updating ? (
                      <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
                    ) : (
                      <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Close
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4 text-sm mb-4">
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-muted-foreground" />
                <span className="text-foreground">
                  {categoryLabels[ticket.category] || ticket.category}
                </span>
              </div>
              <div className={`flex items-center gap-2 ${priority.color}`}>
                <span className="font-medium">{priority.label} Priority</span>
              </div>
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>
                  Opened {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </div>
              {ticket.updatedAt && ticket.updatedAt !== ticket.createdAt && (
                <div className="text-muted-foreground/60 text-xs italic">
                  Updated {new Date(ticket.updatedAt).toLocaleDateString()}
                </div>
              )}
              {ticket.assignedToId && (
                <div className="text-muted-foreground font-medium">
                  Assigned to: {ticket.assignedToId.firstName}{" "}
                  {ticket.assignedToId.lastName}
                </div>
              )}
            </div>
            <div className="p-3 md:p-4 bg-muted/30 rounded-xl border border-border/50">
              <p className="text-foreground whitespace-pre-wrap leading-relaxed text-sm md:text-base">
                {ticket.description}
              </p>
            </div>
            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-semibold text-foreground mb-3 flex items-center gap-1.5">
                  <Paperclip className="h-3.5 w-3.5 text-amber-600" />
                  Attachments ({ticket.attachments.length})
                </p>
                <div className="flex flex-wrap gap-2">
                  {ticket.attachments.map((att, i) => (
                    <a
                      key={i}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 bg-muted hover:bg-muted/80 border border-border rounded-lg text-sm text-foreground transition-all shadow-xs group"
                    >
                      <ExternalLink className="h-3 w-3 text-muted-foreground group-hover:text-amber-600 transition-colors" />
                      {att.filename || `Attachment ${i + 1}`}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Chat Window */}
        {ticket.conversationThreadId ? (
          <Card
            className="shadow-sm overflow-hidden"
            style={{ height: "min(75vh, 560px)", minHeight: "350px" }}
          >
            <CardHeader className="py-4 border-b bg-muted/30">
              <CardTitle className="text-lg font-bold text-foreground">Conversation</CardTitle>
            </CardHeader>
            <ChatWindow
              threadId={ticket.conversationThreadId}
              accentColor="amber"
              className="h-[calc(100%-57px)] border-0 rounded-t-none shadow-none"
            />
          </Card>
        ) : (
          <Card className="shadow-sm">
            <CardContent className="py-16 text-center">
              <p className="text-muted-foreground font-medium">
                Chat is not available for this ticket.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
