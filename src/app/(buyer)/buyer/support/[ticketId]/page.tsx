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
  OPEN: { label: "Open", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  IN_PROGRESS: { label: "In Progress", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  ON_HOLD: { label: "On Hold", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
  RESOLVED: { label: "Resolved", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  CLOSED: { label: "Closed", color: "bg-muted text-muted-foreground" },
};

const priorityConfig = {
  LOW: { label: "Low", color: "text-muted-foreground" },
  MEDIUM: { label: "Medium", color: "text-blue-500" },
  HIGH: { label: "High", color: "text-amber-500" },
  URGENT: { label: "Urgent", color: "text-destructive" },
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

export default function BuyerSupportDetailPage({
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
        <Loader2 className="h-10 w-10 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-6 opacity-80" />
          <p className="text-muted-foreground text-lg">{error || "Ticket not found"}</p>
          <Link href="/buyer/support">
            <Button variant="outline" className="mt-8 border-border/50">
              Back to Support Portal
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
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Back Button */}
        <Link
          href="/buyer/support"
          className="inline-flex items-center text-muted-foreground hover:text-foreground mb-8 transition-colors group"
        >
          <ArrowLeft className="h-4 w-4 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Support Overview
        </Link>

        {/* Ticket Header */}
        <Card className="mb-8 border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="pb-6 border-b border-border/30">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-mono font-bold tracking-widest text-emerald-600 opacity-80 mb-2">
                  CASE ID: {ticket.code}
                </p>
                <CardTitle className="text-3xl font-extrabold tracking-tight">{ticket.subject}</CardTitle>
              </div>
              <div className="flex items-center gap-4">
                <Badge className={`${status.color} px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider border-none shadow-sm`}>
                   {status.label}
                </Badge>
                {ticket.status !== "CLOSED" && ticket.status !== "RESOLVED" && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCloseTicket}
                    disabled={updating}
                    className="text-destructive hover:bg-destructive/10 h-10 px-4"
                  >
                    {updating ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    Mark as Resolved
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-8">
            <div className="flex flex-wrap gap-6 text-sm mb-8">
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-muted/40 border border-border/50">
                <Tag className="h-4 w-4 text-emerald-500" />
                <span className="font-medium text-foreground">
                  {categoryLabels[ticket.category] || ticket.category}
                </span>
              </div>
              <div className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-muted/40 border border-border/50 ${priority.color}`}>
                <span className="font-bold uppercase tracking-tighter">{priority.label} Priority</span>
              </div>
              <div className="flex items-center gap-2.5 text-muted-foreground">
                <Clock className="h-4 w-4" />
                <span>
                  Opened {new Date(ticket.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}
                </span>
              </div>
              {ticket.updatedAt && ticket.updatedAt !== ticket.createdAt && (
                <div className="text-muted-foreground/60 text-xs flex items-center italic">
                  Last activity {new Date(ticket.updatedAt).toLocaleDateString()}
                </div>
              )}
              {ticket.assignedToId && (
                <div className="flex items-center gap-2 text-muted-foreground">
                   <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                   <span>Assigned to agent</span>
                </div>
              )}
            </div>
            
            <div className="p-6 bg-muted/30 rounded-2xl border border-border/50 relative">
               <div className="absolute top-0 right-6 -translate-y-1/2 px-3 py-1 bg-background border border-border/50 rounded-full text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">
                  Initial Inquiry
               </div>
              <p className="text-foreground leading-relaxed whitespace-pre-wrap">
                {ticket.description}
              </p>
            </div>

            {ticket.attachments && ticket.attachments.length > 0 && (
              <div className="mt-8 pt-8 border-t border-border/30">
                <p className="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-emerald-500" />
                  Evidence & Attachments
                  <span className="ml-auto text-xs font-mono bg-muted/50 px-2 py-0.5 rounded border border-border/50">{ticket.attachments.length}</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ticket.attachments.map((att, i) => (
                    <a
                      key={i}
                      href={att.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between p-3 bg-background hover:bg-muted/50 border border-border/50 rounded-xl transition-all group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                         <div className="p-2 bg-emerald-500/5 rounded-lg border border-emerald-500/10 text-emerald-600">
                            <ExternalLink className="h-4 w-4" />
                         </div>
                         <span className="truncate text-sm font-medium text-foreground">
                            {att.filename || `Document ${i + 1}`}
                         </span>
                      </div>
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
            className="shadow-xl shadow-black/5 border-border/50 bg-card/80 backdrop-blur-md overflow-hidden"
            style={{ height: "min(70vh, 700px)", minHeight: "500px" }}
          >
            <CardHeader className="py-4 border-b border-border/30 bg-background/50">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xl font-bold">Support Activity</CardTitle>
                <div className="flex items-center gap-2">
                   <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                   <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Live Agent Thread</span>
                </div>
              </div>
            </CardHeader>
            <ChatWindow
              threadId={ticket.conversationThreadId}
              accentColor="emerald"
              className="h-[calc(100%-69px)] border-0 rounded-t-none shadow-none bg-transparent"
            />
          </Card>
        ) : (
          <Card className="border-border/50 bg-card/30 border-dashed">
            <CardContent className="py-20 text-center">
              <div className="p-4 bg-muted/50 rounded-full w-fit mx-auto mb-6">
                <Loader2 className="h-8 w-8 text-muted-foreground/30" />
              </div>
              <p className="text-muted-foreground font-medium">
                Internal conversation thread is being initialized...
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
