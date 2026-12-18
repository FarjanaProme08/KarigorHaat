"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Mail, Phone, MapPin, Edit, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface UserProfile {
    firstName: string;
    lastName: string;
    email?: string;
    mobile?: string;
    profile?: {
        avatar?: {
            url: string;
            thumbnailUrl?: string;
        };
        bio?: string;
        addresses?: Array<{
            label?: string;
            line1: string;
            line2?: string;
            city?: string;
            district: string;
            postalCode?: string;
            country: string;
        }>;
    };
    isEmailVerified: boolean;
    isMobileVerified: boolean;
}

export default function BuyerProfilePage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (status === "authenticated") {
            fetchProfile();
        }
    }, [status, router]);

    const fetchProfile = async () => {
        try {
            setLoading(true);
            const response = await fetch("/api/profile");
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to fetch profile");
            }

            setProfile(result.data);
        } catch (error: any) {
            console.error("Profile fetch error:", error);
            toast.error(error.message || "Failed to load profile");
        } finally {
            setLoading(false);
        }
    };

    const getInitials = (firstName: string, lastName: string) => {
        return `${firstName[0]}${lastName[0]}`.toUpperCase();
    };

    if (loading || status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-gray-500">Failed to load profile</p>
            </div>
        );
    }

    const fullName = `${profile.firstName} ${profile.lastName}`;
    const avatarUrl = profile.profile?.avatar?.thumbnailUrl || profile.profile?.avatar?.url;

    return (
        <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Profile</h1>
            <p className="text-muted-foreground mt-1">Manage your personal information and addresses</p>
          </div>
          <Button onClick={() => router.push("/buyer/profile/edit")} className="shadow-md">
            <Edit className="mr-2 h-4 w-4" />
            Edit Profile
          </Button>
        </div>

        {/* Profile Card */}
        <Card className="mb-6 border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardContent className="pt-8">
            <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
              {/* Avatar Section */}
              <div className="relative group">
                <Avatar className="h-32 w-32 border-4 border-background shadow-xl">
                  {avatarUrl ? (
                    <AvatarImage src={avatarUrl} alt={fullName} className="object-cover" />
                  ) : (
                    <AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">
                      {getInitials(profile.firstName, profile.lastName)}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div className="absolute -bottom-1 -right-1 bg-background p-1.5 rounded-full shadow-lg border border-border">
                  <Badge variant="outline" className="h-5 w-5 rounded-full p-0 flex items-center justify-center bg-emerald-500/10 border-emerald-500/20 text-emerald-500" />
                </div>
              </div>

              {/* Basic Info */}
              <div className="flex-1 text-center md:text-left space-y-4">
                <div>
                  <h2 className="text-2xl font-bold text-foreground mb-1">
                    {fullName}
                  </h2>
                  {profile.profile?.bio ? (
                    <p className="text-muted-foreground max-w-lg">{profile.profile.bio}</p>
                  ) : (
                    <p className="text-muted-foreground italic text-sm">No bio added yet.</p>
                  )}
                </div>

                {/* Contact Info Pills */}
                <div className="flex flex-wrap justify-center md:justify-start gap-3">
                  {profile.email && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border border-border/50 text-sm">
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">{profile.email}</span>
                      {profile.isEmailVerified ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-amber-500" />
                      )}
                    </div>
                  )}

                  {profile.mobile && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 border border-border/50 text-sm">
                      <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                      <span className="font-medium">{profile.mobile}</span>
                      {profile.isMobileVerified ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 text-amber-500" />
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Addresses Card */}
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-4">
            <div>
              <CardTitle className="text-xl">Addresses</CardTitle>
              <CardDescription>Your saved delivery locations</CardDescription>
            </div>
            <MapPin className="h-5 w-5 text-muted-foreground/50" />
          </CardHeader>
          <CardContent className="pt-6">
            {profile.profile?.addresses && profile.profile.addresses.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.profile.addresses.map((address, index) => (
                  <div
                    key={index}
                    className="group relative border border-border/50 rounded-xl p-5 bg-card hover:bg-muted/30 hover:border-border transition-all transition-duration-300"
                  >
                    {address.label && (
                      <div className="flex items-center gap-2 mb-3">
                        <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 hover:bg-primary/10 transition-colors uppercase tracking-wider text-[10px] font-bold">
                          {address.label}
                        </Badge>
                      </div>
                    )}
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-muted text-muted-foreground">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div className="text-sm space-y-1">
                        <p className="font-semibold text-foreground">{address.line1}</p>
                        {address.line2 && <p className="text-muted-foreground">{address.line2}</p>}
                        <p className="text-muted-foreground">
                          {[address.city, address.district, address.postalCode]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                        <p className="text-muted-foreground font-medium">{address.country}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="p-3 bg-muted rounded-full mb-3">
                  <MapPin className="h-6 w-6 text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground font-medium">No addresses added yet.</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Add a delivery address to complete your profile.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
    );
}
