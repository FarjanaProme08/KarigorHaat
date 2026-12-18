"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Clock,
  AlertTriangle,
  CheckCircle,
  Pause,
  MessageSquare,
  ArrowRight,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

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
  openedById?: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: { avatar?: { url: string } };
  };
  assignedToId?: {
    _id: string;
    firstName: string;
    lastName: string;
  };
}

interface SupportTicketCardProps {
  ticket: SupportTicket;
  href?: string;
}

const statusConfig = {
  OPEN: {
    label: "Open",
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
    icon: Clock,
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
    icon: Clock,
  },
  ON_HOLD: {
    label: "On Hold",
    color: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-500/20",
    icon: Pause,
  },
  RESOLVED: {
    label: "Resolved",
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
    icon: CheckCircle,
  },
  CLOSED: {
    label: "Closed",
    color: "bg-muted text-muted-foreground border-border",
    icon: CheckCircle,
  },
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

export function SupportTicketCard({ ticket, href }: SupportTicketCardProps) {
  const status = statusConfig[ticket.status];
  const priority = priorityConfig[ticket.priority];
  const StatusIcon = status.icon;

  const content = (
    <Card className="hover:shadow-md transition-shadow cursor-pointer group">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-mono text-muted-foreground">
                {ticket.code}
              </span>
              {ticket.priority === "URGENT" && (
                <AlertTriangle className="h-4 w-4 text-red-500" />
              )}
            </div>
            <h3 className="font-bold text-foreground truncate group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
              {ticket.subject}
            </h3>
          </div>
          <Badge variant="outline" className={`${status.color} border shadow-xs`}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {status.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        <p className="text-sm text-muted-foreground line-clamp-2">
          {ticket.description}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Badge variant="outline" className="font-normal">
            {categoryLabels[ticket.category] || ticket.category}
          </Badge>
          <span className={`font-medium ${priority.color}`}>
            {priority.label} Priority
          </span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border text-sm">
          <div className="flex items-center gap-4 text-muted-foreground">
            <span>
              Opened{" "}
              {formatDistanceToNow(new Date(ticket.createdAt), {
                addSuffix: true,
              })}
            </span>
            {ticket.assignedToId && (
              <span>
                Assigned to: {ticket.assignedToId.firstName}{" "}
                {ticket.assignedToId.lastName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 group-hover:translate-x-1 transition-transform">
            <MessageSquare className="h-4 w-4" />
            <span className="font-bold">View</span>
            <ArrowRight className="h-4 w-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
