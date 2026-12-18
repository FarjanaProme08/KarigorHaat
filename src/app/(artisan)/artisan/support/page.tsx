"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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

export default function ArtisanSupportPage() {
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

      router.push(`/artisan/support/${data.ticket._id}`);
    } catch (err) {
      toast.error("Failed to create support ticket");
    } finally {
      setCreating(false);
    }
  };

  if (sessionStatus === "loading" || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">
              Artisan Support
            </h1>
            <p className="text-muted-foreground mt-1">
              Get help with orders, payments, or account issues
            </p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
            <Button className="bg-amber-600 hover:bg-amber-700 text-white shadow-md">
                <Plus className="h-4 w-4 mr-2" />
                New Ticket
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Support Ticket</DialogTitle>
                <DialogDescription>
                  Describe your issue and our team will help you
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateTicket} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject *</Label>
                  <Input
                    id="subject"
                    placeholder="Brief summary of your issue"
                    value={formData.subject}
                    onChange={(e) =>
                      setFormData({ ...formData, subject: e.target.value })
                    }
                    required
                    className="bg-background border-border"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select
                      value={formData.category}
                      onValueChange={(value) =>
                        setFormData({ ...formData, category: value })
                      }
                    >
                      <SelectTrigger className="bg-background border-border">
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
                    <Label htmlFor="priority">Priority</Label>
                    <Select
                      value={formData.priority}
                      onValueChange={(value) =>
                        setFormData({ ...formData, priority: value })
                      }
                    >
                      <SelectTrigger className="bg-background border-border">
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
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe your issue in detail..."
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                    required
                    className="bg-background border-border resize-none"
                  />
                </div>

                {/* Attachments */}
                <div className="space-y-2">
                  <Label>Attachments (max 5)</Label>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-border rounded-lg cursor-pointer hover:border-amber-400/50 hover:bg-amber-500/5 transition-colors text-sm text-muted-foreground group">
                      <Paperclip className="h-4 w-4 group-hover:text-amber-500 transition-colors" />
                      {uploading ? "Uploading..." : "Add files"}
                      <input
                        type="file"
                        multiple
                        className="hidden"
                        onChange={handleFileUpload}
                        disabled={uploading || attachments.length >= 5}
                        accept="image/*,.pdf,.doc,.docx,.txt"
                      />
                    </label>
                    <span className="text-xs text-muted-foreground font-medium">
                      {attachments.length}/5 files
                    </span>
                  </div>
                  {attachments.length > 0 && (
                    <div className="space-y-1">
                      {attachments.map((att, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between bg-muted rounded px-3 py-1.5 text-sm"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileIcon className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate text-foreground">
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
                            className="text-muted-foreground hover:text-red-500 transition-colors shrink-0 ml-2"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/10"
                    disabled={creating}
                  >
                    {creating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      "Create Ticket"
                    )}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-6">
          <div className="flex-1 w-full sm:w-auto">
            <Label className="text-sm text-muted-foreground mb-1 block">
              Start Date
            </Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-card border-border"
            />
          </div>
          <div className="flex-1 w-full sm:w-auto">
            <Label className="text-sm text-muted-foreground mb-1 block">End Date</Label>
            <Input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-card border-border"
            />
          </div>
          {(startDate || endDate) && (
            <div className="flex items-end h-full mt-5 sm:mt-0">
              <Button
                variant="ghost"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                Clear
              </Button>
            </div>
          )}
        </div>

        {/* Tabs */}
        <Tabs
          value={activeTab}
          onValueChange={(v) => {
            setActiveTab(v);
            setPage(1);
          }}
          className="space-y-6"
        >
          <TabsList className="bg-muted/50 border border-border p-1">
            <TabsTrigger value="all" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">All Tickets</TabsTrigger>
            <TabsTrigger value="OPEN" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Open</TabsTrigger>
            <TabsTrigger value="IN_PROGRESS" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">In Progress</TabsTrigger>
            <TabsTrigger value="RESOLVED" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Resolved</TabsTrigger>
            <TabsTrigger value="CLOSED" className="data-[state=active]:bg-background data-[state=active]:text-amber-600 dark:data-[state=active]:text-amber-400">Closed</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-0">
            {error ? (
              <Card className="bg-red-500/10 border-red-500/20 shadow-none">
                <CardContent className="flex items-center gap-3 py-6">
                  <AlertCircle className="h-5 w-5 text-red-500" />
                  <p className="text-red-700 dark:text-red-400 font-medium">{error}</p>
                </CardContent>
              </Card>
            ) : tickets.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-16">
                  <HelpCircle className="h-16 w-16 text-muted-foreground/30 mb-4" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    No support tickets
                  </h3>
                  <p className="text-muted-foreground text-center max-w-md mb-6">
                    Need help? Create a support ticket and our team will assist
                    you.
                  </p>
                  <Button
                    className="bg-amber-600 hover:bg-amber-700 text-white shadow-md shadow-amber-600/10"
                    onClick={() => setDialogOpen(true)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create Ticket
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {tickets.map((ticket) => (
                  <SupportTicketCard
                    key={ticket._id}
                    ticket={ticket}
                    href={`/artisan/support/${ticket._id}`}
                  />
                ))}
              </div>
            )}

            {/* Pagination */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between mt-6">
                <p className="text-sm text-muted-foreground">
                  Page {pagination.page} of {pagination.totalPages} (
                  {pagination.total} tickets)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={page >= pagination.totalPages}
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
