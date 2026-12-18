"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Save, X, Loader2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import ProfileBasicInfo from "@/components/profile/ProfileBasicInfo";
import AddressForm from "@/components/profile/AddressForm";
import ArtisanMetadataForm from "@/components/profile/ArtisanMetadataForm";
import type { ImageAsset, Address } from "@/model/shared";

interface ArtisanProfile {
    firstName: string;
    lastName: string;
    email?: string;
    mobile?: string;
    profile?: {
        avatar?: ImageAsset;
        bio?: string;
        addresses?: Address[];
    };
    artisanMetadata?: {
        displayName?: string;
        headline?: string;
        craftsmanshipCategories: string[];
        craftsmanshipSubCategories?: string[];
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

export default function ArtisanProfileEditPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Basic profile state
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [bio, setBio] = useState("");
    const [avatar, setAvatar] = useState<ImageAsset | undefined>();
    const [addresses, setAddresses] = useState<Address[]>([]);

    // Artisan metadata state
    const [displayName, setDisplayName] = useState("");
    const [headline, setHeadline] = useState("");
    const [craftsmanshipCategories, setCraftsmanshipCategories] = useState<string[]>([]);
    const [craftsmanshipSubCategories, setCraftsmanshipSubCategories] = useState<string[]>([]);
    const [yearsOfExperience, setYearsOfExperience] = useState(0);
    const [isCustomOrderAvailable, setIsCustomOrderAvailable] = useState(false);
    const [customOrderMinBudget, setCustomOrderMinBudget] = useState<{ amount: number; currency: string }>({
        amount: 0,
        currency: "BDT",
    });
    const [availabilityStatus, setAvailabilityStatus] = useState<"AVAILABLE" | "UNAVAILABLE" | "AVAILABLE_SOON">("AVAILABLE");
    const [availableFrom, setAvailableFrom] = useState<string>("");

    // Read-only state
    const [email, setEmail] = useState("");
    const [mobile, setMobile] = useState("");
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [isMobileVerified, setIsMobileVerified] = useState(false);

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

            const data: ArtisanProfile = result.data;

            // Basic profile
            setFirstName(data.firstName);
            setLastName(data.lastName);
            setBio(data.profile?.bio || "");
            setAvatar(data.profile?.avatar);
            setAddresses(data.profile?.addresses || []);
            setEmail(data.email || "");
            setMobile(data.mobile || "");
            setIsEmailVerified(data.isEmailVerified);
            setIsMobileVerified(data.isMobileVerified);

            // Artisan metadata
            setDisplayName(data.artisanMetadata?.displayName || "");
            setHeadline(data.artisanMetadata?.headline || "");
            setCraftsmanshipCategories(data.artisanMetadata?.craftsmanshipCategories || []);
            setCraftsmanshipSubCategories(data.artisanMetadata?.craftsmanshipSubCategories || []);
            setYearsOfExperience(data.artisanMetadata?.yearsOfExperience || 0);
            setIsCustomOrderAvailable(data.artisanMetadata?.isCustomOrderAvailable || false);
            setCustomOrderMinBudget(data.artisanMetadata?.customOrderMinBudget || { amount: 0, currency: "BDT" });
            setAvailabilityStatus(data.artisanMetadata?.availabilityStatus || "AVAILABLE");
            setAvailableFrom(data.artisanMetadata?.availableFrom || "");
        } catch (error: any) {
            console.error("Profile fetch error:", error);
            toast.error(error.message || "Failed to load profile");
            router.push("/artisan/profile");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!firstName.trim() || !lastName.trim()) {
            toast.error("First name and last name are required");
            return;
        }

        if (!displayName.trim()) {
            toast.error("Display name is required");
            return;
        }

        if (craftsmanshipCategories.length === 0) {
            toast.error("Please select at least one craftsmanship category");
            return;
        }

        // Validate addresses
        for (const address of addresses) {
            if (!address.line1.trim()) {
                toast.error("Address Line 1 is required for all addresses");
                return;
            }
            if (!address.district.trim()) {
                toast.error("District is required for all addresses");
                return;
            }
        }

        setSaving(true);
        try {
            // Update basic profile
            const basicResponse = await fetch("/api/profile", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    firstName,
                    lastName,
                    bio,
                    avatar,
                    addresses,
                }),
            });

            const basicResult = await basicResponse.json();

            if (!basicResponse.ok) {
                throw new Error(basicResult.error || "Failed to update basic profile");
            }

            // Update artisan metadata
            const artisanResponse = await fetch("/api/profile/artisan", {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    displayName,
                    headline,
                    craftsmanshipCategories,
                    craftsmanshipSubCategories,
                    yearsOfExperience,
                    isCustomOrderAvailable,
                    customOrderMinBudget: isCustomOrderAvailable ? customOrderMinBudget : undefined,
                    availabilityStatus,
                    availableFrom: availabilityStatus === "AVAILABLE_SOON" ? availableFrom : undefined,
                }),
            });

            const artisanResult = await artisanResponse.json();

            if (!artisanResponse.ok) {
                throw new Error(artisanResult.error || "Failed to update artisan profile");
            }

            toast.success("Profile updated successfully!");
            router.push("/artisan/profile");
        } catch (error: any) {
            console.error("Profile update error:", error);
            toast.error(error.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const handleCancel = () => {
        router.push("/artisan/profile");
    };

    const handleAvatarRemove = () => {
        setAvatar(undefined);
    };

    if (loading || status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Loader2 className="h-8 w-8 animate-spin text-amber-600" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background py-8">
            <div className="max-w-4xl mx-auto px-4">
                {/* Header */}
                <div className="mb-6">
                    <Button
                        variant="ghost"
                        onClick={handleCancel}
                        className="mb-4 text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Back to Profile
                    </Button>
                    <h1 className="text-3xl font-bold text-foreground">Edit Artisan Profile</h1>
                </div>

                <form onSubmit={handleSubmit}>
                    {/* Basic Information */}
                    <Card className="mb-6 bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground">Basic Information</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ProfileBasicInfo
                                firstName={firstName}
                                lastName={lastName}
                                bio={bio}
                                email={email}
                                mobile={mobile}
                                avatar={avatar}
                                isEmailVerified={isEmailVerified}
                                isMobileVerified={isMobileVerified}
                                onFirstNameChange={setFirstName}
                                onLastNameChange={setLastName}
                                onBioChange={setBio}
                                onAvatarChange={setAvatar}
                                onAvatarRemove={handleAvatarRemove}
                            />
                        </CardContent>
                    </Card>

                    {/* Artisan Metadata */}
                    <Card className="mb-6 bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground">Artisan Information</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ArtisanMetadataForm
                                displayName={displayName}
                                headline={headline}
                                craftsmanshipCategories={craftsmanshipCategories}
                                craftsmanshipSubCategories={craftsmanshipSubCategories}
                                yearsOfExperience={yearsOfExperience}
                                isCustomOrderAvailable={isCustomOrderAvailable}
                                customOrderMinBudget={customOrderMinBudget}
                                availabilityStatus={availabilityStatus}
                                availableFrom={availableFrom}
                                onDisplayNameChange={setDisplayName}
                                onHeadlineChange={setHeadline}
                                onCategoriesChange={setCraftsmanshipCategories}
                                onSubCategoriesChange={setCraftsmanshipSubCategories}
                                onExperienceChange={setYearsOfExperience}
                                onCustomOrderToggle={setIsCustomOrderAvailable}
                                onMinBudgetChange={setCustomOrderMinBudget}
                                onAvailabilityStatusChange={setAvailabilityStatus}
                                onAvailableFromChange={setAvailableFrom}
                            />
                        </CardContent>
                    </Card>

                    {/* Addresses */}
                    <Card className="mb-6 bg-card border-border">
                        <CardHeader>
                            <CardTitle className="text-foreground">Addresses</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <AddressForm addresses={addresses} onChange={setAddresses} />
                        </CardContent>
                    </Card>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-end mt-8">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleCancel}
                            disabled={saving}
                            className="border-border w-full sm:w-auto order-2 sm:order-1"
                        >
                            <X className="mr-2 h-4 w-4" />
                            Cancel
                        </Button>
                        <Button 
                            type="submit" 
                            disabled={saving} 
                            className="bg-amber-600 hover:bg-amber-700 text-white w-full sm:w-auto order-1 sm:order-2"
                        >
                            {saving ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Changes
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
