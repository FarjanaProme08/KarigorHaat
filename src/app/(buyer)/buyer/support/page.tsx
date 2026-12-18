"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { SupportTicketCard } from "@/components/support/SupportTicketCard";
import {
  Plus,
  Loader2,
  HelpCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  X,
  FileIcon,
} from "lucide-react";
import { toast } from "sonner";
import { getSocketInstance } from "@/components/providers/ChatProvider";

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
}

const CATEGORIES = [
  { value: "ORDER", label: "Order Issue" },
  { value: "PAYMENT", label: "Payment" },
  { value: "DELIVERY", label: "Delivery" },
  { value: "CUSTOM_ORDER", label: "Custom Order" },
  { value: "ACCOUNT", label: "Account" },
  { value: "TECHNICAL", label: "Technical Issue" },
  { value: "OTHER", label: "Other" },
];

export default function BuyerSupportPage() {
  const { data: session, status: sessionStatus } = useSession();
  const router = useRouter();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [attachments, setAttachments] = useState<
    { url: string; filename: string; mimeType: string; sizeBytes?: number }[]
  >([]);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    subject: "",
    description: "",
    category: "OTHER",
    priority: "MEDIUM",
  });
  const [pagination, setPagination] = useState<{
    page: number;
    total: number;
    totalPages: number;
  } | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (sessionStatus === "unauthenticated") {
      router.push("/login");
    }
  }, [sessionStatus, router]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeTab !== "all") {
        params.set("status", activeTab);
      }
      if (startDate) {
        params.set("startDate", startDate);
      }
      if (endDate) {
        params.set("endDate", endDate);
      }
      params.set("page", page.toString());

      const res = await fetch(`/api/support/tickets?${params}`);
      if (!res.ok) throw new Error("Failed to fetch tickets");

      const data = await res.json();
      setTickets(data.tickets || []);
      setPagination(data.pagination || null);
      setError(null);
    } catch (err) {
      console.error("Error fetching tickets:", err);
      setError("Failed to load support tickets");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (sessionStatus === "authenticated") {
      fetchTickets();
    }
  }, [sessionStatus, activeTab, startDate, endDate, page]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    if (attachments.length + files.length > 5) {
      toast.error("Maximum 5 attachments allowed");
      return;
    }
    setUploading(true);
    try {
      const uploadPromises = Array.from(files).map(async (file) => {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("folder", "support-attachments");
        const res = await fetch("/api/upload/file", {
          method: "POST",
          body: formData,
        });
        if (!res.ok) throw new Error("Upload failed");
        const data = await res.json();
        const imageData = data.data || data;
        return {
          url: imageData.url,
          filename: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        };
      });
      const uploaded = await Promise.all(uploadPromises);
      setAttachments((prev) => [...prev, ...uploaded]);
    } catch (err) {
      toast.error("Failed to upload file");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);

    try {
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, attachments }),
      });

      if (!res.ok) throw new Error("Failed to create ticket");

      const data = await res.json();
      setDialogOpen(false);
      setFormData({
        subject: "",
        description: "",
        category: "OTHER",
        priority: "MEDIUM",
      });
      setAttachments([]);

      // Notify admins in real-time
      const socket = getSocketInstance();
      if (socket?.connected) {
        socket.emit("ticket:new", { ticket: data.ticket });
      }

      router.push(`/buyer/support/${data.ticket._id}`);
    } catch (err) {
      toast.error("Failed to create support ticket");
    } finally {
      setCreating(false);
    }
  };

  if (sessionStatus === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
          <div className="space-y-1">
            <h1 className="text-4xl font-extrabold tracking-tight">
              Customer Support
            </h1>
            <p className="text-muted-foreground text-lg max-w-2xl">
              Our dedicated team is here to help with your orders, payments, and account inquiries.
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 h-11 px-6 shadow-lg shadow-emerald-500/20">
                <Plus className="h-5 w-5 mr-2" />
                Open New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-xl border-border/50 bg-card/95 backdrop-blur-xl">
              <DialogHeader>
                <DialogTitle className="text-2xl font-bold">Create Support Ticket</DialogTitle>
                <DialogDescription className="text-muted-foreground">
                  Provide as much detail as possible so we can assist you better.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateTicket} className="space-y-6 mt-6">
                <div className="space-y-2">
                  <Label htmlFor="subject" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Subject *</Label>
                  <Input
                    id="subject"
                    placeholder="e.g., Damaged item received"
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    className="h-11 bg-background/50 border-border/50"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category: value })
                      }
                    >
                      <SelectTrigger className="h-11 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map((cat) => (
                          <SelectItem key={cat.value} value={cat.value}>
                            {cat.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priority" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Priority</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) =>
                        setFormData({ ...formData, priority: value })
                      }
                    >
                      <SelectTrigger className="h-11 bg-background/50 border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="LOW">Low</SelectItem>
                        <SelectItem value="MEDIUM">Medium</SelectItem>
                        <SelectItem value="HIGH">High</SelectItem>
                        <SelectItem value="URGENT">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Please provide order numbers or specific details..."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    className="bg-background/50 border-border/50 resize-none"
                    rows={5}
                    required
                  />
                </div>

                {/* Attachments */}
                <div className="space-y-3">
                  <Label className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Attachments (Max 5)</Label>
                  <div className="flex items-center gap-4">
                    <label className="flex items-center gap-3 px-4 py-2.5 border-2 border-dashed border-border/50 rounded-xl cursor-pointer hover:border-emerald-500/50 hover:bg-emerald-500/5 transition-all text-sm font-medium">
                      <Paperclip className="h-4 w-4 text-emerald-500" />
                      <span className="text-muted-foreground">
                        {uploading ? "Uploading..." : "Click to select files"}
                      </span>
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading || attachments.length >= 5}
                        accept="image/*,.pdf,.doc,.docx,.txt"
                      />
                    </label>
                    <span className="text-xs font-mono text-muted-foreground">
                      {attachments.length}/5
                    </span>
                  </div>
                  {attachments.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {attachments.map((att, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-muted/30 border border-border/50 rounded-lg px-3 py-2 text-sm group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                            <span className="truncate font-medium">
                              {att.filename}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setAttachments((prev) =>
                                prev.filter((_, idx) => idx !== i),
                              )
                            }
                            className="text-muted-foreground hover:text-destructive shrink-0 ml-2 transition-colors"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t border-border/30">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 min-w-[140px]"
                    disabled={creating}
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      "Submit Ticket"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters & Statistics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
          <div className="md:col-span-3">
            <Card className="border-border/50 bg-card/30 p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-sm font-semibold uppercase tracking-tight text-muted-foreground">
                    Filter by Period (Start)
                  </Label>
                  <div className="relative">
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="bg-background/50 border-border/50 h-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-semibold uppercase tracking-tight text-muted-foreground">
                    Filter by Period (End)
                  </Label>
                  <div className="relative flex items-center gap-2">
                    <Input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="bg-background/50 border-border/50 h-10"
                    />
                  </div>
                </div>
              </div>
              {(startDate || endDate) && (
                <div className="mt-4 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setStartDate("");
                      setEndDate("");
                    }}
                    className="text-muted-foreground hover:text-foreground h-8"
                  >
                    Reset Date Range
                  </Button>
                </div>
              )}
            </Card>
          </div>
          
          <div className="bg-emerald-600/5 rounded-2xl border border-emerald-600/10 p-6 flex flex-col justify-center items-center text-center">
             <div className="p-3 rounded-full bg-emerald-600/10 text-emerald-600 mb-3">
                <HelpCircle className="h-6 w-6" />
             </div>
             <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 opacity-80">Total Activity</p>
             <p className="text-4xl font-black mt-1">{pagination?.total || 0}</p>
          </div>
        </div>

        {/* Tickets Interface */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v);
            setPage(1);
          }}
          className="space-y-8"
        >
          <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-md py-2 -mx-2 px-2">
            <TabsList className="bg-muted/50 border border-border/50 p-1 rounded-xl">
              <TabsTrigger value="all" className="rounded-lg data-[state=active]:shadow-sm">All Cases</TabsTrigger>
              <TabsTrigger value="OPEN" className="rounded-lg data-[state=active]:shadow-sm">Open</TabsTrigger>
              <TabsTrigger value="IN_PROGRESS" className="rounded-lg data-[state=active]:shadow-sm">Processing</TabsTrigger>
              <TabsTrigger value="RESOLVED" className="rounded-lg data-[state=active]:shadow-sm text-emerald-600 dark:text-emerald-400">Resolved</TabsTrigger>
              <TabsTrigger value="CLOSED" className="rounded-lg data-[state=active]:shadow-sm opacity-60">Closed</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value={activeTab} className="mt-0 outline-none">
            {error ? (
              <Card className="bg-destructive/10 border-destructive/20">
                <CardContent className="flex items-center gap-4 py-8">
                  <AlertCircle className="h-6 w-6 text-destructive" />
                  <div>
                    <p className="font-bold text-destructive">System Error</p>
                    <p className="text-destructive/80 text-sm">{error}</p>
                  </div>
                </CardContent>
              </Card>
            ) : tickets.length === 0 ? (
              <Card className="border-border/50 bg-card/20 shadow-none">
                <CardContent className="flex flex-col items-center justify-center py-24">
                  <div className="p-5 bg-muted/50 rounded-full mb-6">
                    <HelpCircle className="h-12 w-12 text-muted-foreground/30" />
                  </div>
                  <h3 className="text-2xl font-bold mb-2">
                    No tickets found
                  </h3>
                  <p className="text-muted-foreground text-center max-w-sm mb-10 text-lg">
                    Everything looks clear. If you have any questions, our support agents are ready to help.
                  </p>
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 h-11 px-8 rounded-full"
                    onClick={() => setDialogOpen(true)}
                  >
                    <Plus className="h-5 w-5 mr-1" />
                    New Support Request
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-5">
                {tickets.map((ticket) => (
                  <SupportTicketCard
                    key={ticket._id}
                    ticket={ticket}
                    href={`/buyer/support/${ticket._id}`}
                  />
                ))}
              </div>
            )}

            {/* Premium Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between mt-12 pt-8 border-t border-border/30 gap-6">
                <p className="text-sm font-medium text-muted-foreground">
                  Showing page <span className="text-foreground font-bold">{pagination.page}</span> of {pagination.totalPages}
                </p>
                <div className="flex items-center gap-4">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="rounded-full shadow-sm"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <div className="flex items-center gap-1.5">
                     <span className="text-sm font-bold bg-muted/50 px-3 py-1.5 rounded-lg border border-border/50">{page}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= pagination.totalPages}
                    className="rounded-full shadow-sm"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
