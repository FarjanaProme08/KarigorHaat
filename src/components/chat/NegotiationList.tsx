"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, MessageSquare, Package, Clock, ChevronRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import Image from "next/image";

interface Negotiation {
  _id: string;
  type: string;
  participants: Array<{
    _id: string;
    name: string;
    avatar?: { url: string };
  }>;
  product?: {
    _id: string;
    title: string;
    image?: string;
    price: { amount: number; currency: string };
  };
  customOrder?: {
    _id: string;
    title: string;
    status: string;
  };
  lastMessage?: {
    content: string;
    senderName: string;
    createdAt: string;
    isOwn: boolean;
  };
  lastMessageAt: string;
}

interface NegotiationListProps {
  role: "ARTISAN" | "BUYER";
  limit?: number;
}

export default function NegotiationList({ role, limit = 10 }: NegotiationListProps) {
  const { data: session } = useSession();
  const [negotiations, setNegotiations] = useState<Negotiation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchNegotiations() {
      try {
        const res = await fetch(`/api/chat?type=CUSTOM_ORDER_NEGOTIATION&limit=${limit}`);
        const data = await res.json();
        if (data.success) {
          setNegotiations(data.data.threads || []);
        }
      } catch (error) {
        console.error("Failed to fetch negotiations:", error);
      } finally {
        setLoading(false);
      }
    }

    if (session) {
      fetchNegotiations();
    }
  }, [session, limit]);

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary opacity-20" />
      </div>
    );
  }

  if (negotiations.length === 0) {
    return (
      <div className="text-center py-16 bg-muted/20 rounded-2xl border-2 border-dashed border-border/50">
        <div className="mx-auto w-16 h-16 rounded-full bg-background flex items-center justify-center mb-4 shadow-sm">
          <MessageSquare className="h-8 w-8 text-muted-foreground/30" />
        </div>
        <h3 className="text-lg font-bold text-foreground">No active negotiations</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
          {role === "ARTISAN" 
            ? "When buyers contact you about product customizations, they will appear here."
            : "When you contact artisans about product customizations, your discussions will appear here."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {negotiations.map((neg) => {
        const otherParticipant = neg.participants[0];
        const basePath = role === "ARTISAN" ? "/artisan/messages" : "/buyer/messages";
        
        return (
          <Link key={neg._id} href={`${basePath}?thread=${neg._id}`}>
            <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 border-border/50 hover:border-primary/20 group">
              <CardContent className="p-0">
                <div className="flex items-stretch flex-col sm:flex-row">
                  {/* Product Thumbnail (Context) */}
                  <div className="w-full sm:w-32 bg-muted/30 relative flex items-center justify-center shrink-0 border-b sm:border-b-0 sm:border-r border-border/50">
                    {neg.product?.image ? (
                      <Image
                        src={neg.product.image}
                        alt={neg.product.title}
                        fill
                        className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                      />
                    ) : (
                      <Package className="h-8 w-8 text-muted-foreground/20" />
                    )}
                  </div>

                  {/* Negotiation Details */}
                  <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-4 mb-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Avatar className="h-6 w-6 border border-border/50">
                            <AvatarImage src={otherParticipant?.avatar?.url} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                              {otherParticipant?.name?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm font-bold text-foreground truncate">
                            {otherParticipant?.name}
                          </span>
                        </div>
                        <h4 className="text-base font-black text-foreground truncate tracking-tight">
                          {neg.product?.title || "Custom Order Discussion"}
                        </h4>
                      </div>
                      <Badge variant={neg.customOrder ? "default" : "outline"} className="shrink-0 uppercase tracking-tighter text-[10px] font-black italic">
                        {neg.customOrder ? neg.customOrder.status : "NEGOTIATION"}
                      </Badge>
                    </div>

                    <div className="space-y-3">
                      {/* Latest Message */}
                      <div className="bg-muted/30 rounded-xl px-4 py-3 border border-border/30">
                        <p className="text-sm text-muted-foreground line-clamp-1 italic">
                          <span className="font-bold not-italic mr-1 text-foreground/70">
                            {neg.lastMessage?.isOwn ? "You:" : `${neg.lastMessage?.senderName}:`}
                          </span>
                          {neg.lastMessage?.content || "No messages yet"}
                        </p>
                      </div>

                      {/* Footer Info */}
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground/60">
                        <div className="flex items-center gap-4">
                          <span className="flex items-center gap-1.5">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(new Date(neg.lastMessageAt), { addSuffix: true })}
                          </span>
                          {neg.product && (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {neg.product.price.currency === "BDT" ? "৳" : "$"}
                              {neg.product.price.amount.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 group-hover:text-primary transition-colors">
                          Open Chat <ChevronRight className="h-3 w-3" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
