"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Mail, Phone, MapPin, Edit, Loader2, CheckCircle2, XCircle, Award, Briefcase, DollarSign, Clock, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ArtisanProfile {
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
    artisanMetadata?: {
        displayName?: string;
        headline?: string;
        craftsmanshipCategories: string[];
        yearsOfExperience?: number;
        isCustomOrderAvailable: boolean;
        customOrderMinBudget?: {
            amount: number;
            currency: string;
        };
        availabilityStatus?: "AVAILABLE" | "UNAVAILABLE" | "AVAILABLE_SOON";
        availableFrom?: string;
    };
    isEmailVerified: boolean;
    isMobileVerified: boolean;
}

export default function ArtisanProfilePage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [profile, setProfile] = useState<ArtisanProfile | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
            return;
        }

        if (status === "authenticated") {
            // Verify user has artisan role
            if (session.user.role !== "ARTISAN") {
                toast.error("Access denied: Artisan role required");
                router.push("/buyer/profile");
                return;
            }
            fetchProfile();
        }
    }, [status, session, router]);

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

    const formatCurrency = (amount: number, currency: string) => {
        return currency === "BDT" ? `৳${amount.toLocaleString()}` : `$${amount.toLocaleString()}`;
    };

    if (loading || status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <p className="text-muted-foreground">Failed to load profile</p>
            </div>
        );
    }

    const fullName = `${profile.firstName} ${profile.lastName}`;
    const displayName = profile.artisanMetadata?.displayName || fullName;
    const avatarUrl = profile.profile?.avatar?.thumbnailUrl || profile.profile?.avatar?.url;

    return (
        <div className="min-h-screen bg-background py-4 md:py-8">
            <div className="max-w-4xl mx-auto px-4">
                {/* Header */}
                <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <h1 className="text-2xl md:text-3xl font-bold text-foreground">Artisan Profile</h1>
                    <Button 
                        onClick={() => router.push("/artisan/profile/edit")}
                        className="w-full sm:w-auto"
                    >
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Profile
                    </Button>
                </div>

                {/* Profile Card */}
                <Card className="mb-6">
                    <CardContent className="pt-6">
                        <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
                            {/* Avatar */}
                            <Avatar className="h-32 w-32 border-4 border-background shadow-xl ring-2 ring-border">
                                {avatarUrl ? (
                                    <AvatarImage src={avatarUrl} alt={displayName} />
                                ) : (
                                    <AvatarFallback className="bg-linear-to-br from-amber-500 to-orange-600 text-white text-3xl">
                                        {getInitials(profile.firstName, profile.lastName)}
                                    </AvatarFallback>
                                )}
                            </Avatar>

                            {/* Basic Info */}
                            <div className="flex-1 text-center md:text-left">
                                <h2 className="text-2xl font-bold text-foreground mb-1">
                                    {displayName}
                                </h2>
                                {profile.artisanMetadata?.headline && (
                                    <p className="text-lg text-muted-foreground mb-3">
                                        {profile.artisanMetadata.headline}
                                    </p>
                                )}

                                {/* Availability Status Badge */}
                                <div className="mb-4">
                                    {(!profile.artisanMetadata?.availabilityStatus || profile.artisanMetadata?.availabilityStatus === "AVAILABLE") && (
                                        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 px-4 py-1">
                                            <CheckCircle2 className="mr-2 h-4 w-4" />
                                            Available Now
                                        </Badge>
                                    )}
                                    {profile.artisanMetadata?.availabilityStatus === "UNAVAILABLE" && (
                                        <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 px-4 py-1">
                                            <XCircle className="mr-2 h-4 w-4" />
                                            Currently Unavailable
                                        </Badge>
                                    )}
                                    {profile.artisanMetadata?.availabilityStatus === "AVAILABLE_SOON" && (
                                        <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 px-4 py-1">
                                            <Calendar className="mr-2 h-4 w-4" />
                                            Available from {profile.artisanMetadata.availableFrom
                                                ? new Date(profile.artisanMetadata.availableFrom).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric'
                                                })
                                                : 'TBD'
                                            }
                                        </Badge>
                                    )}
                                </div>
                                {profile.profile?.bio && (
                                    <p className="text-muted-foreground mb-4">{profile.profile.bio}</p>
                                )}

                                {/* Contact Info */}
                                <div className="space-y-2">
                                    {profile.email && (
                                        <div className="flex items-center gap-2 text-foreground">
                                            <Mail className="h-4 w-4 text-muted-foreground" />
                                            <span>{profile.email}</span>
                                             {profile.isEmailVerified ? (
                                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 ml-2">
                                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                                    Verified
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 ml-2">
                                                    <XCircle className="mr-1 h-3 w-3" />
                                                    Unverified
                                                </Badge>
                                            )}
                                        </div>
                                    )}

                                    {profile.mobile && (
                                        <div className="flex items-center gap-2 text-foreground">
                                            <Phone className="h-4 w-4 text-muted-foreground" />
                                            <span>{profile.mobile}</span>
                                             {profile.isMobileVerified ? (
                                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20 ml-2">
                                                    <CheckCircle2 className="mr-1 h-3 w-3" />
                                                    Verified
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20 ml-2">
                                                    <XCircle className="mr-1 h-3 w-3" />
                                                    Unverified
                                                </Badge>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Artisan Metadata Card */}
                <Card className="mb-6">
                    <CardHeader>
                        <CardTitle>Artisan Information</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            {/* Craftsmanship Categories */}
                            {profile.artisanMetadata?.craftsmanshipCategories && profile.artisanMetadata.craftsmanshipCategories.length > 0 && (
                                <div>
                                    <div className="flex items-center gap-2 mb-3">
                                        <Award className="h-5 w-5 text-muted-foreground" />
                                        <h3 className="font-semibold text-foreground">Specialties</h3>
                                    </div>
                                     <div className="flex flex-wrap gap-2">
                                         {profile.artisanMetadata.craftsmanshipCategories.map((category) => (
                                             <Badge key={category} variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20 px-3 py-1">
                                                 {category}
                                             </Badge>
                                         ))}
                                     </div>
                                </div>
                            )}

                            {/* Years of Experience */}
                            {profile.artisanMetadata?.yearsOfExperience !== undefined && (
                                <div className="flex items-center gap-3">
                                    <Briefcase className="h-5 w-5 text-muted-foreground" />
                                    <div>
                                        <span className="font-semibold text-foreground">Experience:</span>{" "}
                                        <span className="text-muted-foreground">
                                            {profile.artisanMetadata.yearsOfExperience} years
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Custom Orders */}
                            <div className="pt-4 border-t border-border">
                                <h3 className="font-semibold text-foreground mb-3">Custom Orders</h3>
                                {profile.artisanMetadata?.isCustomOrderAvailable ? (
                                    <div className="space-y-2">
                                         <div className="flex items-center gap-2">
                                             <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                                                 <CheckCircle2 className="mr-1 h-3 w-3" />
                                                 Available for Custom Orders
                                             </Badge>
                                         </div>
                                        {profile.artisanMetadata.customOrderMinBudget && (
                                            <div className="flex items-center gap-2 text-foreground">
                                                <DollarSign className="h-4 w-4 text-muted-foreground" />
                                                <span>Minimum Budget:</span>
                                                <span className="font-semibold">
                                                    {formatCurrency(
                                                        profile.artisanMetadata.customOrderMinBudget.amount,
                                                        profile.artisanMetadata.customOrderMinBudget.currency
                                                    )}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                     <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                                         <XCircle className="mr-1 h-3 w-3" />
                                         Not accepting custom orders at this time
                                     </Badge>
                                )}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Addresses Card */}
                <Card>
                    <CardHeader>
                        <CardTitle>Addresses</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {profile.profile?.addresses && profile.profile.addresses.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {profile.profile.addresses.map((address, index) => (
                                    <div
                                        key={index}
                                        className="border border-border rounded-lg p-4 bg-muted/30 space-y-1"
                                    >
                                        {address.label && (
                                            <div className="flex items-center gap-2 mb-2">
                                                <Badge variant="outline">{address.label}</Badge>
                                            </div>
                                        )}
                                        <div className="flex items-start gap-2">
                                            <MapPin className="h-4 w-4 mt-0.5 text-muted-foreground shrink-0" />
                                            <div className="text-sm text-foreground">
                                                <p>{address.line1}</p>
                                                {address.line2 && <p>{address.line2}</p>}
                                                <p>
                                                    {[address.city, address.district, address.postalCode]
                                                        .filter(Boolean)
                                                        .join(", ")}
                                                </p>
                                                <p>{address.country}</p>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-center py-4">
                                No addresses added yet. Click "Edit Profile" to add addresses.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
