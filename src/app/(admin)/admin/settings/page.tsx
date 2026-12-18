"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import {
    Save,
    Settings,
    Percent,
    AlertTriangle,
    Megaphone,
    CheckCircle2,
    Image as ImageIcon,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";

// ============================================================================
// Types
// ============================================================================

interface SystemSettings {
    platformFeePercent: number;
    maintenanceMode: boolean;
    announcement: {
        enabled: boolean;
        message: string;
        type: "INFO" | "WARNING" | "CRITICAL";
    };
    featuredArtisanIds: string[];
    bannerImages: { url: string; link?: string }[];
}

// ============================================================================
// Main Component
// ============================================================================

function SettingsPage() {
    const [settings, setSettings] = useState<SystemSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Fetch settings
    const fetchSettings = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/settings");
            const json = await res.json();
            if (json.success) {
                setSettings(json.data.settings);
            } else {
                toast.error(json.error || "Failed to fetch settings");
            }
        } catch (error) {
            toast.error("Failed to fetch settings");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchSettings();
    }, [fetchSettings]);

    // Handle save
    const handleSave = async () => {
        if (!settings) return;

        setSaving(true);
        try {
            const res = await fetch("/api/admin/settings", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(settings),
            });
            const json = await res.json();
            if (json.success) {
                toast.success("Settings saved successfully");
            } else {
                toast.error(json.error || "Failed to save settings");
            }
        } catch (error) {
            toast.error("Failed to save settings");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
        );
    }

    if (!settings) return null;

    return (
        <div className="space-y-6 max-w-4xl mx-auto">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">System Settings</h1>
                    <p className="text-muted-foreground mt-1">
                        Global platform configuration
                    </p>
                </div>
                <Button
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground min-w-[120px] shadow-lg shadow-primary/20"
                >
                    {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                        <Save className="h-4 w-4 mr-2" />
                    )}
                    {saving ? "Saving..." : "Save Changes"}
                </Button>
            </div>

            <div className="grid gap-6">
                {/* Finance Settings */}
                <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">
                            <Percent className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-foreground">Finance</h3>
                            <p className="text-sm text-muted-foreground">Platform fee configuration</p>
                        </div>
                    </div>

                    <div className="grid gap-4 max-w-md">
                        <div>
                            <Label className="text-foreground/80">Platform Fee (%)</Label>
                            <div className="relative mt-2">
                                <Input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.1"
                                    value={settings.platformFeePercent}
                                    onChange={(e) =>
                                        setSettings({
                                            ...settings,
                                            platformFeePercent: parseFloat(e.target.value),
                                        })
                                    }
                                    className="bg-background border-border hover:border-muted-foreground/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-colors text-foreground pr-8"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                                    %
                                </span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2">
                                This percentage will be deducted from artisan payouts.
                            </p>
                        </div>
                    </div>
                </div>

                {/* System Status */}
                <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center border border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.1)]">
                            <AlertTriangle className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-foreground">System Status</h3>
                            <p className="text-sm text-muted-foreground">Maintenance & access control</p>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors rounded-lg border border-border/80 shadow-inner">
                        <div>
                            <h4 className="text-foreground font-medium">Maintenance Mode</h4>
                            <p className="text-sm text-muted-foreground">
                                Disable platform access for non-admin users
                            </p>
                        </div>
                        <Switch
                            checked={settings.maintenanceMode}
                            onCheckedChange={(checked) =>
                                setSettings({ ...settings, maintenanceMode: checked })
                            }
                        />
                    </div>
                </div>

                {/* Content Management */}
                <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-lg bg-pink-500/10 text-pink-500 flex items-center justify-center border border-pink-500/20 shadow-[0_0_15px_rgba(236,72,153,0.1)]">
                            <ImageIcon className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-foreground">Content Management</h3>
                            <p className="text-sm text-muted-foreground">Homepage banners and featured artisans</p>
                        </div>
                    </div>

                    <div className="space-y-6">
                        {/* Banners */}
                        <div>
                            <Label className="text-foreground/80">Banner Images</Label>
                            <p className="text-xs text-muted-foreground mb-3">Add image URLs for the homepage slider</p>
                            <div className="space-y-3">
                                {settings.bannerImages.map((banner, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <Input
                                            value={banner.url}
                                            onChange={(e) => {
                                                const newBanners = [...settings.bannerImages];
                                                newBanners[idx].url = e.target.value;
                                                setSettings({ ...settings, bannerImages: newBanners });
                                            }}
                                            placeholder="Image URL"
                                            className="bg-background border-border hover:border-muted-foreground/30 focus-visible:border-purple-500 focus-visible:ring-1 focus-visible:ring-purple-500 transition-colors text-foreground flex-1"
                                        />
                                        <Input
                                            value={banner.link || ""}
                                            onChange={(e) => {
                                                const newBanners = [...settings.bannerImages];
                                                newBanners[idx].link = e.target.value;
                                                setSettings({ ...settings, bannerImages: newBanners });
                                            }}
                                            placeholder="Link (Optional)"
                                            className="bg-background border-border hover:border-muted-foreground/30 focus-visible:border-purple-500 focus-visible:ring-1 focus-visible:ring-purple-500 transition-colors text-foreground flex-1"
                                        />
                                        <Button
                                            variant="destructive"
                                            size="icon"
                                            onClick={() => {
                                                const newBanners = settings.bannerImages.filter((_, i) => i !== idx);
                                                setSettings({ ...settings, bannerImages: newBanners });
                                            }}
                                        >
                                            <span className="sr-only">Remove</span>
                                            &times;
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setSettings({
                                            ...settings,
                                            bannerImages: [...settings.bannerImages, { url: "" }],
                                        })
                                    }
                                    className="border-border bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground transition-all w-full sm:w-auto"
                                >
                                    + Add Banner
                                </Button>
                            </div>
                        </div>

                        {/* Featured Artisans */}
                        <div className="pt-4 border-t border-border">
                            <Label className="text-foreground/80">Featured Artisans</Label>
                            <p className="text-xs text-muted-foreground mb-3">Add Artisan User IDs to feature them on homepage</p>
                            <div className="space-y-3">
                                {settings.featuredArtisanIds.map((id, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <Input
                                            value={id}
                                            onChange={(e) => {
                                                const newIds = [...settings.featuredArtisanIds];
                                                newIds[idx] = e.target.value;
                                                setSettings({ ...settings, featuredArtisanIds: newIds });
                                            }}
                                            placeholder="Artisan User ID"
                                             className="bg-background border-border hover:border-muted-foreground/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-colors text-foreground"
                                         />
                                        <Button
                                            variant="destructive"
                                            size="icon"
                                            onClick={() => {
                                                const newIds = settings.featuredArtisanIds.filter((_, i) => i !== idx);
                                                setSettings({ ...settings, featuredArtisanIds: newIds });
                                            }}
                                        >
                                            <span className="sr-only">Remove</span>
                                            &times;
                                        </Button>
                                    </div>
                                ))}
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setSettings({
                                            ...settings,
                                            featuredArtisanIds: [...settings.featuredArtisanIds, ""],
                                        })
                                    }
                                    className="border-border bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground transition-all w-full sm:w-auto"
                                >
                                    + Add Artisan ID
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Announcements */}
                <div className="bg-card rounded-xl border border-border p-6 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                        <div className="h-10 w-10 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]">
                            <Megaphone className="h-5 w-5" />
                        </div>
                        <div>
                            <h3 className="text-lg font-medium text-foreground">Announcements</h3>
                            <p className="text-sm text-muted-foreground">Global banner messages</p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 transition-colors rounded-lg border border-border/80 shadow-inner">
                            <div>
                                <h4 className="text-foreground font-medium">Enable Announcement</h4>
                                <p className="text-sm text-muted-foreground">
                                    Show the message banner to all users
                                </p>
                            </div>
                            <Switch
                                checked={settings.announcement.enabled}
                                onCheckedChange={(checked) =>
                                    setSettings({
                                        ...settings,
                                        announcement: { ...settings.announcement, enabled: checked },
                                    })
                                }
                            />
                        </div>

                        {settings.announcement.enabled && (
                            <div className="space-y-4 pt-4 border-t border-border">
                                <div>
                                    <Label className="text-foreground/80">Message Type</Label>
                                    <Select
                                        value={settings.announcement.type}
                                        onValueChange={(val: any) =>
                                            setSettings({
                                                ...settings,
                                                announcement: { ...settings.announcement, type: val },
                                            })
                                        }
                                    >
                                         <SelectTrigger className="w-full mt-2 bg-background border-border hover:border-muted-foreground/30 focus:border-primary focus:ring-1 focus:ring-primary transition-colors text-foreground">
                                             <SelectValue />
                                         </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="INFO">Information</SelectItem>
                                            <SelectItem value="WARNING">Warning</SelectItem>
                                            <SelectItem value="CRITICAL">Critical Alert</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label className="text-foreground/80">Announcement Message</Label>
                                    <Textarea
                                        value={settings.announcement.message}
                                        onChange={(e) =>
                                            setSettings({
                                                ...settings,
                                                announcement: {
                                                    ...settings.announcement,
                                                    message: e.target.value,
                                                },
                                            })
                                        }
                                         className="mt-2 bg-background border-border hover:border-muted-foreground/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary transition-colors text-foreground h-24"
                                        placeholder="Enter announcement text..."
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function SettingsPageWrapper() {
    return (
         <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="animate-spin h-8 w-8 text-primary" />
                </div>
            }
        >
            <SettingsPage />
        </Suspense>
    );
}
