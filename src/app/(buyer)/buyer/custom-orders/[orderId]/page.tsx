"use client";

import { useState, useEffect, use } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import MilestoneTracker, {
  ProductionStage,
} from "@/components/custom-order/MilestoneTracker";
import CustomOrderReviewForm from "@/components/custom-order/CustomOrderReviewForm";
import CustomOrderReviewCard from "@/components/custom-order/CustomOrderReviewCard";
import {
  ArrowLeft,
  Loader2,
  MapPin,
  Star,
  ExternalLink,
  Info,
  X,
  Calendar,
  DollarSign,
  Users,
  AlertCircle,
  Tag,
  Download,
  FileIcon,
  CheckCircle2,
  XCircle,
  Clock,
  Send,
} from "lucide-react";

interface Proposal {
  _id: string;
  artisanId: {
    _id: string;
    firstName?: string;
    lastName?: string;
    artisanMetadata?: { displayName?: string };
    profile?: { avatar?: { url: string } };
  };
  price: { amount: number; currency: string };
  estimatedDeliveryAt?: string;
  message?: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "EXPIRED";
  createdAt: string;
}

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
  sourceType?: "GIG" | "PRODUCT" | "DIRECT";
  gigRequirementAnswers?: {
    question: string;
    type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
    answer?: string;
    files?: { url: string; filename?: string }[];
    required: boolean;
  }[];
  referenceGigId?: {
    _id: string;
    title: string;
    images?: { url: string; alt?: string }[];
    priceRange?: {
      min: { amount: number; currency: string };
      max: { amount: number; currency: string };
    };
    deliveryDays?: number;
    averageRating?: number;
    reviewCount?: number;
    completedOrders?: number;
  };
  customization?: {
    textDescription?: string;
    designFiles?: Array<{ url: string; filename: string }>;
  };
  proposals?: Proposal[];
  negotiationThreadIds?: string[];
  activeArtisanId?: {
    _id: string;
    firstName: string;
    lastName: string;
    artisanMetadata?: {
      displayName?: string;
      averageRating?: number;
      location?: { district?: string; division?: string };
      specialties?: string[];
    };
    profile?: { avatar?: { url: string } };
  };
  productionStage?: ProductionStage;
  productionStageHistory?: {
    stage: string;
    updatedAt: string;
    note?: string;
  }[];
  orderId?: string;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  WAITING_FOR_QUOTES: {
    label: "Awaiting Quotes",
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/20",
  },
  NEGOTIATION: {
    label: "Negotiation",
    color: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  },
  ACTIVE: {
    label: "Active",
    color: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
  },
  IN_PROGRESS: {
    label: "In Progress",
    color: "bg-purple-500/10 text-purple-700 dark:text-purple-400 border-purple-500/20",
  },
  COMPLETED: {
    label: "Completed",
    color: "bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20",
  },
  CANCELLED: {
    label: "Cancelled",
    color: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20",
  },
};

export default function BuyerCustomOrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [order, setOrder] = useState<CustomOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [existingReview, setExistingReview] = useState<any>(null);
  const [mobileView, setMobileView] = useState<"chat" | "details">("chat");
  const [respondingProposal, setRespondingProposal] = useState<string | null>(null);

  const refreshOrder = async () => {
    try {
      const res = await fetch(`/api/custom-orders/${orderId}`);
      if (!res.ok) throw new Error("Failed to fetch order");
      const data = await res.json();
      setOrder(data.customOrder);
      if (!selectedThreadId && data.customOrder.negotiationThreadIds?.length > 0) {
        setSelectedThreadId(data.customOrder.negotiationThreadIds[0]);
      }
    } catch (err) {
      setError("Failed to load order details");
    }
  };

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login?callbackUrl=/buyer/custom-orders/" + orderId);
      return;
    }

    const fetchOrder = async () => {
      try {
        const res = await fetch(`/api/custom-orders/${orderId}`);
        if (!res.ok) throw new Error("Failed to fetch order");
        const data = await res.json();
        setOrder(data.customOrder);

        if (data.customOrder.negotiationThreadIds?.length > 0) {
          setSelectedThreadId(data.customOrder.negotiationThreadIds[0]);
        }
      } catch (err) {
        setError("Failed to load order details");
      } finally {
        setLoading(false);
      }
    };

    if (sessionStatus === "authenticated") {
      fetchOrder();
    }
  }, [orderId, sessionStatus, router]);

  // Fetch existing review for completed orders
  useEffect(() => {
    const fetchReview = async () => {
      if (!order || order.status !== "COMPLETED") return;
      try {
        const res = await fetch(`/api/custom-orders/${orderId}/review`);
        if (res.ok) {
          const data = await res.json();
          if (data.review) setExistingReview(data.review);
        }
      } catch (err) {
        console.error("Failed to fetch review:", err);
      }
    };
    fetchReview();
  }, [order, orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-muted-foreground font-medium">{error || "Order not found"}</p>
          <Link href="/buyer/custom-orders">
            <Button variant="outline" className="mt-4 border-border">Back to Orders</Button>
          </Link>
        </div>
      </div>
    );
  }

  const artisan = order.activeArtisanId;
  const artisanName =
    artisan?.artisanMetadata?.displayName ||
    `${artisan?.firstName || ""} ${artisan?.lastName || ""}`.trim();

  const status = statusConfig[order.status] || statusConfig.WAITING_FOR_QUOTES;
  const isOrderActive = order.status === "ACTIVE" || order.status === "IN_PROGRESS" || order.status === "COMPLETED";

  const pendingProposals = order.proposals?.filter((p) => p.status === "PENDING") || [];
  const allProposals = order.proposals || [];

  const handleUpdateStage = async (newStage: ProductionStage) => {
    if (!order) return;
    setUpdatingStage(true);
    try {
      const res = await fetch(`/api/custom-orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productionStage: newStage }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update stage");
      }
      await refreshOrder();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to update stage");
    } finally {
      setUpdatingStage(false);
    }
  };

  const handleProposalAction = async (proposalId: string, action: "accept" | "reject") => {
    setRespondingProposal(proposalId);
    try {
      const res = await fetch(`/api/custom-orders/${orderId}/proposals`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proposalId, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `Failed to ${action} proposal`);
      await refreshOrder();
    } catch (err) {
      alert(err instanceof Error ? err.message : `Failed to ${action} proposal`);
    } finally {
      setRespondingProposal(null);
    }
  };

  const getProposalArtisanName = (p: Proposal) => {
    if (typeof p.artisanId === "string") return "Artisan";
    return p.artisanId?.artisanMetadata?.displayName ||
      `${p.artisanId?.firstName || ""} ${p.artisanId?.lastName || ""}`.trim() || "Artisan";
  };

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border px-4 py-3 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <Link href="/buyer/custom-orders" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors font-medium text-sm">
            <ArrowLeft className="h-4 w-4 md:mr-2" />
            <span className="hidden md:inline">Custom Order Negotiation</span>
          </Link>

          <div className="flex md:hidden bg-muted/50 rounded-lg p-1 border border-border/50">
            <button onClick={() => setMobileView("details")} className={`px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all ${mobileView === "details" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Details</button>
            <button onClick={() => setMobileView("chat")} className={`px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all ${mobileView === "chat" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Chat</button>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground">
          <span className="font-bold text-foreground">You</span>
          <span className="opacity-50">↔</span>
          <span className="font-bold text-foreground truncate max-w-[80px] md:max-w-none">{artisanName || "Artisan"}</span>
        </div>
      </div>

      {/* Main Content - Two Column Layout */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar */}
        <div className={`w-full md:w-80 bg-card border-r border-border overflow-y-auto transition-all duration-300 md:block ${mobileView === "details" ? "block ring-0" : "hidden"}`}>
          <div className="p-4 md:p-6 space-y-6">
            {/* Order Information */}
            <div>
              <h3 className="font-bold text-foreground mb-3">Order Information</h3>
              <div className="space-y-3">
                <div>
                  <h4 className="font-black text-xl sm:text-2xl text-foreground tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70">{order.title}</h4>
                  <div className="flex items-center gap-2 mt-2">
                    {order.referenceCategory && (
                      <Badge variant="outline">
                        <Tag className="h-3 w-3 mr-1" />{order.referenceCategory}
                      </Badge>
                    )}
                    <Badge className={status.color}>{status.label}</Badge>
                  </div>
                </div>

                {/* Reference Images */}
                {order.customization?.designFiles && order.customization.designFiles.length > 0 && (
                  <div>
                    <p className="text-sm font-medium text-foreground mb-2">Reference Images:</p>
                    <div className="grid grid-cols-3 gap-2">
                      {order.customization.designFiles.map((file, idx) => {
                        const isImage = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(file.filename || file.url);
                        return (
                          <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border group">
                            {isImage ? (
                              <>
                                <Image src={file.url} alt={file.filename || `Reference ${idx + 1}`} fill className="object-cover" unoptimized />
                                <a href={file.url} download={file.filename || `reference-${idx + 1}`} target="_blank" rel="noopener noreferrer" className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                  <Download className="h-5 w-5 text-white" />
                                </a>
                              </>
                            ) : (
                              <a href={file.url} download={file.filename} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center h-full bg-muted/50 hover:bg-muted transition-colors">
                                <FileIcon className="h-6 w-6 text-muted-foreground mb-1" />
                                <span className="text-[10px] text-muted-foreground truncate max-w-full px-1">{file.filename || 'Download'}</span>
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Requirements */}
                {order.sourceType === "GIG" && order.gigRequirementAnswers && order.gigRequirementAnswers.length > 0 ? (
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-2">Requirements:</p>
                    <div className="space-y-2">
                      {order.gigRequirementAnswers.map((ans, idx) => (
                        <div key={idx} className="bg-muted/50 rounded-lg p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">{ans.question}</p>
                          {ans.type === "FILE" && ans.files && ans.files.length > 0 ? (
                            <div className="flex gap-1.5 flex-wrap">
                              {ans.files.map((f, fidx) => {
                                const isImg = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(f.filename || f.url);
                                return isImg ? (
                                  <a key={fidx} href={f.url} download={f.filename} target="_blank" rel="noopener noreferrer" className="relative w-12 h-12 rounded-md overflow-hidden border group">
                                    <Image src={f.url} alt={f.filename || "file"} fill className="object-cover" unoptimized />
                                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                      <Download className="h-3 w-3 text-white" />
                                    </div>
                                  </a>
                                ) : (
                                  <a key={fidx} href={f.url} download={f.filename} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-1 bg-muted/50 rounded-md border hover:bg-muted transition-colors">
                                    <FileIcon className="h-3 w-3 text-muted-foreground" />
                                    <span className="text-xs text-muted-foreground truncate max-w-[80px]">{f.filename || 'Download'}</span>
                                  </a>
                                );
                              })}
                            </div>
                          ) : (
                            <p className="text-sm text-foreground">{ans.answer || "—"}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-foreground mb-1">Requirements:</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap leading-relaxed">
                      {order.description || order.customization?.textDescription}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowDetailsModal(true)}
                className="mt-4 w-full flex items-center justify-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-lg transition-colors border border-emerald-500/20 font-bold"
              >
                <Info className="h-4 w-4" />View Details
              </button>
            </div>

            {/* Budget Information */}
            {(order.budgetMin || order.budgetMax) && (
              <div className="border-t pt-6">
                <h3 className="font-bold text-foreground mb-3">Budget Range</h3>
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <DollarSign className="h-5 w-5 text-emerald-600" />
                    <p className="text-sm text-muted-foreground">Budget</p>
                  </div>
                  <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                    {order.budgetMin && `৳${order.budgetMin.amount.toLocaleString()}`}
                    {order.budgetMin && order.budgetMax && " - "}
                    {order.budgetMax && `৳${order.budgetMax.amount.toLocaleString()}`}
                  </p>
                </div>
              </div>
            )}

            {/* Proposals Section */}
            {allProposals.length > 0 && (
              <div className="border-t pt-6">
                <h3 className="font-bold text-foreground mb-3 flex items-center gap-2">
                  <Send className="h-4 w-4 text-emerald-600" />
                  Offers ({allProposals.length})
                </h3>
                <div className="space-y-6">
                  {allProposals.map((p) => (
                    <div key={p._id} className={`rounded-xl border p-4 ${
                      p.status === "ACCEPTED" ? "bg-emerald-500/10 border-emerald-500/20" :
                      p.status === "REJECTED" ? "bg-red-500/10 border-red-500/20" :
                      "bg-amber-500/10 border-amber-500/20"
                    }`}>
                      <div className="flex items-start gap-3 mb-2">
                        {typeof p.artisanId !== "string" && (
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={p.artisanId?.profile?.avatar?.url} />
                            <AvatarFallback className="text-xs">{(p.artisanId?.firstName?.[0] || "A")}</AvatarFallback>
                          </Avatar>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground">{getProposalArtisanName(p)}</p>
                          <p className="text-[10px] text-muted-foreground">{new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</p>
                        </div>
                        <Badge className={`text-[10px] shrink-0 ${
                          p.status === "ACCEPTED" ? "bg-emerald-100 text-emerald-700" :
                          p.status === "REJECTED" ? "bg-red-100 text-red-700" :
                          "bg-amber-100 text-amber-700"
                        }`}>
                          {p.status === "ACCEPTED" && <CheckCircle2 className="h-3 w-3 mr-1" />}
                          {p.status === "REJECTED" && <XCircle className="h-3 w-3 mr-1" />}
                          {p.status === "PENDING" && <Clock className="h-3 w-3 mr-1" />}
                          {p.status}
                        </Badge>
                      </div>

                      <div className="bg-background/80 backdrop-blur-sm rounded-xl p-4 mb-4 border border-border/50 shadow-inner">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-black text-foreground">৳{p.price.amount.toLocaleString()}</span>
                          <span className="text-xs text-muted-foreground font-bold uppercase tracking-widest">Total</span>
                        </div>
                        {p.estimatedDeliveryAt && (
                          <div className="flex items-center gap-1.5 mt-2 text-muted-foreground font-medium">
                            <Calendar className="h-3.5 w-3.5 text-blue-500" />
                            <span className="text-xs">
                              Delivery: {new Date(p.estimatedDeliveryAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </span>
                          </div>
                        )}
                      </div>

                      {p.message && (
                        <p className="text-sm text-muted-foreground mb-3 italic">&quot;{p.message}&quot;</p>
                      )}

                      {/* Accept/Reject Buttons */}
                      {p.status === "PENDING" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleProposalAction(p._id, "accept")}
                            disabled={respondingProposal === p._id}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold rounded-lg transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            {respondingProposal === p._id ? "..." : "Accept"}
                          </button>
                          <button
                            onClick={() => handleProposalAction(p._id, "reject")}
                            disabled={respondingProposal === p._id}
                            className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-transparent hover:bg-red-500/10 text-red-600 dark:text-red-400 text-sm font-bold rounded-lg transition-colors border border-red-500/20 disabled:opacity-50"
                          >
                            <XCircle className="h-4 w-4" />
                            Decline
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Artisan Information */}
            {artisan && (
              <div className="border-t pt-6">
                <h3 className="font-bold text-foreground mb-3">Artisan Information</h3>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3 mb-3">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={artisan.profile?.avatar?.url} />
                        <AvatarFallback>{artisanName.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-foreground truncate">{artisanName}</h4>
                        <div className="flex items-center gap-1 text-sm">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-medium">{artisan.artisanMetadata?.averageRating?.toFixed(1) || "New"}</span>
                        </div>
                      </div>
                    </div>

                    {artisan.artisanMetadata?.location && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
                        <MapPin className="h-4 w-4" />
                        <span>{artisan.artisanMetadata.location.district}, {artisan.artisanMetadata.location.division}</span>
                      </div>
                    )}

                    {artisan.artisanMetadata?.specialties && artisan.artisanMetadata.specialties.length > 0 && (
                      <div className="mb-3">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Specialties:</p>
                        <div className="flex flex-wrap gap-1">
                          {artisan.artisanMetadata.specialties.map((specialty, idx) => (
                            <Badge key={idx} variant="secondary" className="text-xs">{specialty}</Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <Link href={`/artisan/${artisan._id}`} className="inline-flex items-center gap-1 text-sm text-emerald-600 hover:text-emerald-700 font-medium">
                      <ExternalLink className="h-4 w-4" />View Portfolio
                    </Link>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Production Milestones */}
            {isOrderActive && (
              <div className="border-t pt-6">
                <MilestoneTracker
                  currentStage={order.productionStage || "DESIGN_REVIEW"}
                  stageHistory={order.productionStageHistory}
                  userRole="BUYER"
                  onUpdateStage={handleUpdateStage}
                  isUpdating={updatingStage}
                />
              </div>
            )}

            {/* Review Section */}
            {order.status === "COMPLETED" && (
              <div className="border-t pt-6">
                {existingReview ? (
                  <div>
                    <h4 className="font-semibold text-foreground mb-3">Your Review</h4>
                    <CustomOrderReviewCard review={existingReview} lang="en" />
                  </div>
                ) : showReviewForm ? (
                  <CustomOrderReviewForm
                    customOrderId={order._id}
                    customOrderTitle={order.title}
                    artisanName={artisanName}
                    onSuccess={() => {
                      setShowReviewForm(false);
                      window.location.reload();
                    }}
                    onCancel={() => setShowReviewForm(false)}
                  />
                ) : (
                  <div className="bg-emerald-500/10 rounded-lg p-4 border border-emerald-500/20">
                    <h4 className="font-semibold text-emerald-600 dark:text-emerald-400 mb-2">🎉 Order Completed!</h4>
                    <p className="text-sm text-muted-foreground mb-3">Share your experience and help other buyers discover this artisan.</p>
                    <Button onClick={() => setShowReviewForm(true)} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      <Star className="h-4 w-4 mr-2" />Leave a Review
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side - Chat Window */}
        <div className={`flex-1 flex flex-col bg-background transition-all duration-300 md:flex ${mobileView === "chat" ? "flex" : "hidden"}`}>
          {selectedThreadId ? (
            <ChatWindow threadId={selectedThreadId} className="flex-1 border-0" />
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-muted-foreground">Chat will be available once an artisan is assigned to this order.</p>
            </div>
          )}
        </div>
      </div>

      {/* Details Modal */}
      {showDetailsModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-hidden" onClick={() => setShowDetailsModal(false)}>
          <div className="bg-card rounded-3xl shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto border border-border ring-1 ring-white/10" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-card/95 backdrop-blur-md border-b border-border px-8 py-6 flex items-center justify-between z-10">
              <h2 className="text-2xl font-black text-foreground tracking-tight">Order Details</h2>
              <button onClick={() => setShowDetailsModal(false)} className="p-2 hover:bg-muted rounded-full transition-all active:scale-90">
                <X className="h-6 w-6 text-muted-foreground" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h3 className="font-semibold text-foreground mb-3">Order Information</h3>
                <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Title</p>
                    <p className="font-medium text-foreground">{order.title}</p>
                  </div>
                  {order.referenceCategory && (
                    <div>
                      <p className="text-sm text-muted-foreground">Category</p>
                      <Badge variant="outline" className="mt-1">{order.referenceCategory}</Badge>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    <Badge className={`mt-1 ${status.color}`}>{status.label}</Badge>
                  </div>
                </div>
              </div>

              {(order.budgetMin || order.budgetMax) && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-600" />Budget Range
                  </h3>
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4">
                    <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      {order.budgetMin && `৳${order.budgetMin.amount.toLocaleString()}`}
                      {order.budgetMin && order.budgetMax && " - "}
                      {order.budgetMax && `৳${order.budgetMax.amount.toLocaleString()}`}
                    </p>
                  </div>
                </div>
              )}

               <div>
                <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-blue-600" />Important Dates
                </h3>
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Created On:</span>
                    <span className="font-medium text-foreground">{new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
                  </div>
                  {order.desiredDeliveryAt && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Desired Delivery:</span>
                      <span className="font-medium text-foreground">{new Date(order.desiredDeliveryAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Users className="h-5 w-5 text-purple-600" />Visibility
                </h3>
                <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
                  <p className="text-sm text-foreground">{order.isBroadcast ? "This is a broadcast order, visible to all artisans" : "This is a private order, sent to specific artisans"}</p>
                </div>
              </div>

              <div>
                <h3 className="font-semibold text-foreground mb-3">Full Requirements</h3>
                {order.sourceType === "GIG" && order.gigRequirementAnswers && order.gigRequirementAnswers.length > 0 ? (
                  <div className="space-y-3">
                    {order.gigRequirementAnswers.map((ans, idx) => (
                      <div key={idx} className="bg-muted/50 rounded-lg p-4">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5">
                          {ans.question}
                          {ans.required && <span className="text-destructive ml-1">*</span>}
                        </p>
                        {ans.type === "FILE" && ans.files && ans.files.length > 0 ? (
                          <div className="flex gap-2 flex-wrap">
                            {ans.files.map((f, fidx) => {
                              const isImg = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(f.filename || f.url);
                              return isImg ? (
                                <a key={fidx} href={f.url} download={f.filename} target="_blank" rel="noopener noreferrer" className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-gray-200 group">
                                  <Image src={f.url} alt={f.filename || "file"} fill className="object-cover" unoptimized />
                                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                    <Download className="h-4 w-4 text-white" />
                                  </div>
                                </a>
                              ) : (
                                <a key={fidx} href={f.url} download={f.filename} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center w-20 h-20 rounded-lg border-2 border-gray-200 bg-gray-50 hover:bg-gray-100 transition-colors">
                                  <FileIcon className="h-5 w-5 text-gray-400 mb-1" />
                                  <span className="text-[10px] text-gray-500 truncate max-w-[72px]">{f.filename || 'File'}</span>
                                </a>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-sm text-foreground">{ans.answer || "—"}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-muted/50 rounded-lg p-4">
                    <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{order.description || order.customization?.textDescription}</p>
                  </div>
                )}
              </div>

              {order.customization?.designFiles && order.customization.designFiles.length > 0 && (
                <div>
                  <h3 className="font-semibold text-foreground mb-3">Design References ({order.customization.designFiles.length})</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {order.customization.designFiles.map((file, idx) => {
                      const isImage = /\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i.test(file.filename || file.url);
                      return (
                        <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 group">
                          {isImage ? (
                            <>
                              <Image src={file.url} alt={file.filename || `Reference ${idx + 1}`} fill className="object-cover" unoptimized />
                              <a href={file.url} download={file.filename || `reference-${idx + 1}`} target="_blank" rel="noopener noreferrer" className="absolute inset-0 bg-black/0 group-hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                                <Download className="h-6 w-6 text-white" />
                              </a>
                            </>
                          ) : (
                            <a href={file.url} download={file.filename} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center h-full bg-gray-50 hover:bg-gray-100 transition-colors">
                              <FileIcon className="h-8 w-8 text-gray-400 mb-2" />
                              <span className="text-xs text-gray-500 truncate max-w-full px-2">{file.filename || 'Download'}</span>
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="sticky bottom-0 bg-card border-t border-border px-6 py-4">
              <button onClick={() => setShowDetailsModal(false)} className="w-full px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg transition-colors shadow-lg shadow-emerald-500/20">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
