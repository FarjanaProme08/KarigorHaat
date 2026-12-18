"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Save, X, Loader2, ArrowLeft, Lock, Phone, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import ProfileBasicInfo from "@/components/profile/ProfileBasicInfo";
import AddressForm from "@/components/profile/AddressForm";
import type { ImageAsset, Address } from "@/model/shared";

interface UserProfile {
    firstName: string;
    lastName: string;
    email?: string;
    mobile?: string;
    profile?: {
        avatar?: ImageAsset;
        bio?: string;
        addresses?: Address[];
    };
    isEmailVerified: boolean;
    isMobileVerified: boolean;
}

export default function BuyerProfileEditPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // Form state
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [bio, setBio] = useState("");
    const [avatar, setAvatar] = useState<ImageAsset | undefined>();
    const [addresses, setAddresses] = useState<Address[]>([]);

    // Phone number
    const [mobile, setMobile] = useState("");
    const [phoneError, setPhoneError] = useState("");

    // Read-only state (for display)
    const [email, setEmail] = useState("");
    const [isEmailVerified, setIsEmailVerified] = useState(false);
    const [isMobileVerified, setIsMobileVerified] = useState(false);

    // Password change
    const [showPasswordSection, setShowPasswordSection] = useState(false);
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordSaving, setPasswordSaving] = useState(false);
    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [passwordError, setPasswordError] = useState("");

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

            const data: UserProfile = result.data;
            setFirstName(data.firstName);
            setLastName(data.lastName);
            setBio(data.profile?.bio || "");
            setAvatar(data.profile?.avatar);
            setAddresses(data.profile?.addresses || []);
            setEmail(data.email || "");
            setMobile(data.mobile || "");
            setIsEmailVerified(data.isEmailVerified);
            setIsMobileVerified(data.isMobileVerified);
        } catch (error: any) {
            console.error("Profile fetch error:", error);
            toast.error(error.message || "Failed to load profile");
            router.push("/buyer/profile");
        } finally {
            setLoading(false);
        }
    };

    const validatePhone = (phone: string): boolean => {
        if (!phone.trim()) return true; // optional
        const cleaned = phone.trim().replace(/\s/g, "");
        return /^(\+?880|0)?1[3-9]\d{8}$/.test(cleaned);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validate required fields
        if (!firstName.trim() || !lastName.trim()) {
            toast.error("First name and last name are required");
            return;
        }

        // Validate phone
        if (mobile && !validatePhone(mobile)) {
            setPhoneError("Enter a valid Bangladesh number (01XXXXXXXXX)");
            return;
        }

        // Validate addresses have required fields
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
            const response = await fetch("/api/profile", {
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
                    mobile: mobile.trim() || undefined,
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to update profile");
            }

            toast.success("Profile updated successfully!");
            router.push("/buyer/profile");
        } catch (error: any) {
            console.error("Profile update error:", error);
            toast.error(error.message || "Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const handlePasswordChange = async () => {
        setPasswordError("");

        if (!currentPassword) {
            setPasswordError("Current password is required");
            return;
        }
        if (!newPassword || newPassword.length < 6) {
            setPasswordError("New password must be at least 6 characters");
            return;
        }
        if (newPassword !== confirmPassword) {
            setPasswordError("Passwords do not match");
            return;
        }

        setPasswordSaving(true);
        try {
            const response = await fetch("/api/profile", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    changePassword: {
                        currentPassword,
                        newPassword,
                    },
                }),
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to change password");
            }

            toast.success("Password changed successfully!");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");
            setShowPasswordSection(false);
        } catch (error: any) {
            setPasswordError(error.message || "Failed to change password");
        } finally {
            setPasswordSaving(false);
        }
    };

    const handleCancel = () => {
        router.push("/buyer/profile");
    };

    const handleAvatarRemove = () => {
        setAvatar(undefined);
    };

    if (loading || status === "loading") {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background py-8">
      <div className="max-w-4xl mx-auto px-4">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={handleCancel}
            className="mb-4 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Profile
          </Button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Edit Profile</h1>
              <p className="text-muted-foreground mt-1">Update your personal information and preferences</p>
            </div>
            <div className="hidden md:flex gap-3">
              <Button
                variant="outline"
                onClick={handleCancel}
                disabled={saving}
                className="border-border/50"
              >
                Cancel
              </Button>
              <Button onClick={(e) => handleSubmit(e as any)} disabled={saving} className="bg-primary shadow-lg shadow-primary/20">
                {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                Save All Changes
              </Button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="text-xl">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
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

          {/* Phone Number */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="flex items-center gap-2 text-xl">
                <Phone className="h-5 w-5 text-emerald-500" />
                Phone Number
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="max-w-md space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="mobile" className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Mobile Number</Label>
                  <div className="relative">
                    <Input
                      id="mobile"
                      value={mobile}
                      onChange={(e) => {
                        setMobile(e.target.value);
                        setPhoneError("");
                      }}
                      placeholder="01XXXXXXXXX"
                      className={`h-11 ${phoneError ? "border-red-500 focus-visible:ring-red-500" : "border-border/50 bg-background/50"}`}
                    />
                    {isMobileVerified && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-500">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                </div>
                {phoneError && (
                  <p className="text-sm text-red-500 font-medium flex items-center gap-1.5">
                    <X className="h-3.5 w-3.5" />
                    {phoneError}
                  </p>
                )}
                <p className="text-xs text-muted-foreground/80 leading-relaxed italic">
                  Format: 01XXXXXXXXX or +8801XXXXXXXXX. Verified numbers are used for secure communications.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Addresses */}
          <Card className="border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
            <CardHeader className="border-b border-border/30 pb-4">
              <CardTitle className="text-xl">Addresses</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <AddressForm addresses={addresses} onChange={setAddresses} />
            </CardContent>
          </Card>

          {/* Mobile Footer Buttons */}
          <div className="flex flex-col md:hidden gap-3 pb-8">
            <Button type="submit" disabled={saving} className="w-full h-11 bg-primary">
              {saving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
              Save Changes
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={saving}
              className="w-full h-11 border-border/50"
            >
              Cancel
            </Button>
          </div>
        </form>

        {/* Change Password */}
        <Card className="mb-12 border-border/50 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="border-b border-border/30 pb-4">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xl">
                <Lock className="h-5 w-5 text-muted-foreground" />
                Security Settings
              </span>
              {!showPasswordSection && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPasswordSection(true)}
                  className="text-primary hover:bg-primary/10"
                >
                  Change Password
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          {showPasswordSection && (
            <CardContent className="pt-6 space-y-6">
              <div className="max-w-md space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">Current Password</Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      type={showCurrentPassword ? "text" : "password"}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="bg-background/50 border-border/50 pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                    >
                      {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="newPassword">New Password</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="bg-background/50 border-border/50 pr-10"
                      minLength={6}
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm New Password</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="bg-background/50 border-border/50"
                  />
                </div>
                {passwordError && (
                  <p className="text-sm font-medium text-red-500 bg-red-500/10 p-3 rounded-lg border border-red-500/20">{passwordError}</p>
                )}
                <div className="flex gap-3 pt-2">
                  <Button
                    type="button"
                    onClick={handlePasswordChange}
                    disabled={passwordSaving}
                    className="flex-1 md:flex-none shadow-md"
                  >
                    {passwordSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    ) : (
                      <Lock className="h-4 w-4 mr-2" />
                    )}
                    Update Password
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setShowPasswordSection(false);
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setPasswordError("");
                    }}
                    className="flex-1 md:flex-none"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
    );
}
