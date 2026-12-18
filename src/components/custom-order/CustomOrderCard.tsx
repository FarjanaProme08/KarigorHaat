"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar, Users, MessageSquare, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface CustomOrder {
  _id: string;
  title: string;
  description: string;
  status: string;
  referenceCategory?: string;
  isBroadcast: boolean;
  createdAt: string;
  desiredDeliveryAt?: string;
  budgetMin?: { amount: number; currency: string };
  budgetMax?: { amount: number; currency: string };
  buyerId?: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: { avatar?: { url: string } };
  };
  activeArtisanId?: {
    _id: string;
    firstName: string;
    lastName: string;
    artisanMetadata?: { displayName?: string };
  };
}

interface CustomOrderCardProps {
  order: CustomOrder;
  userRole: "BUYER" | "ARTISAN";
  href?: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  DRAFT: { label: "Draft", color: "bg-muted text-muted-foreground border-border" },
  WAITING_FOR_QUOTES: {
    label: "Awaiting Quotes",
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  NEGOTIATION: { 
    label: "Negotiation", 
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20" 
  },
  ACTIVE: { 
    label: "Active", 
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20" 
  },
  IN_PROGRESS: { 
    label: "In Progress", 
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20" 
  },
  COMPLETED: { 
    label: "Completed", 
    color: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20" 
  },
  CANCELLED: { 
    label: "Cancelled", 
    color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20" 
  },
};

export function CustomOrderCard({
  order,
  userRole,
  href,
}: CustomOrderCardProps) {
  const formatPrice = (amount: number, currency: string) => {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: currency === "BDT" ? "BDT" : "USD",
      minimumFractionDigits: 0,
    }).format(amount / 100);
  };

  const status = statusConfig[order.status] || statusConfig.DRAFT;

  const content = (
    <Card className="hover:shadow-md transition-shadow cursor-pointer group">
      <CardHeader className="pb-2">
        <div className="flex flex-col sm:flex-row items-start justify-between gap-3 sm:gap-4">
          <div className="flex-1 min-w-0 w-full">
            <h3 className="font-bold text-lg sm:text-xl text-foreground group-hover:text-emerald-600 transition-colors tracking-tight">
              {order.title}
            </h3>
            {order.referenceCategory && (
              <p className="text-xs sm:text-sm text-muted-foreground font-medium mt-0.5">{order.referenceCategory}</p>
            )}
          </div>
          <Badge variant="outline" className={`${status.color} shrink-0 text-[10px] sm:text-xs font-bold uppercase tracking-widest px-2 py-0.5 border-0`}>{status.label}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
          {order.description}
        </p>

        {/* Budget Range */}
        {(order.budgetMin || order.budgetMax) && (
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <span className="text-muted-foreground font-medium">Budget:</span>
            <span className="font-black text-foreground bg-muted/50 px-2 py-0.5 rounded-md border border-border/50">
              {order.budgetMin &&
                formatPrice(order.budgetMin.amount, order.budgetMin.currency)}
              {order.budgetMin && order.budgetMax && " - "}
              {order.budgetMax &&
                formatPrice(order.budgetMax.amount, order.budgetMax.currency)}
            </span>
          </div>
        )}

        {/* Info Row */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-[10px] sm:text-xs text-muted-foreground uppercase tracking-tight font-bold">
          {order.desiredDeliveryAt && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                Due{" "}
                {formatDistanceToNow(new Date(order.desiredDeliveryAt), {
                  addSuffix: true,
                })}
              </span>
            </div>
          )}

          {order.isBroadcast && (
            <div className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              <span>Broadcast</span>
            </div>
          )}
        </div>

        {/* Buyer/Artisan Info */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border/50">
          {userRole === "ARTISAN" && order.buyerId && (
            <div className="flex items-center gap-2">
              <Avatar className="h-6 w-6 border border-border/50 shadow-sm">
                <AvatarImage src={order.buyerId.profile?.avatar?.url} />
                <AvatarFallback className="text-[10px] bg-muted font-bold">
                  {order.buyerId.firstName?.[0]}
                  {order.buyerId.lastName?.[0]}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Buyer</span>
                <span className="text-xs font-bold text-foreground truncate max-w-[120px]">
                  {order.buyerId.firstName} {order.buyerId.lastName}
                </span>
              </div>
            </div>
          )}

          {userRole === "BUYER" && order.activeArtisanId && (
            <div className="flex items-center gap-2">
              <div className="flex flex-col">
                <span className="text-[10px] text-muted-foreground uppercase font-black tracking-widest">Artisan</span>
                <span className="text-xs font-bold text-foreground">
                  {order.activeArtisanId.artisanMetadata?.displayName ||
                    `${order.activeArtisanId.firstName} ${order.activeArtisanId.lastName}`}
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-1 text-emerald-600 transition-all hover:gap-2">
            <span className="text-[10px] sm:text-xs font-black uppercase tracking-widest italic">Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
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
