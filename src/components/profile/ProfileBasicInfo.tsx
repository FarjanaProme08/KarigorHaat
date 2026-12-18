"use client";

import { CheckCircle2, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import AvatarUpload from "./AvatarUpload";
import type { ImageAsset } from "@/model/shared";

interface ProfileBasicInfoProps {
    firstName: string;
    lastName: string;
    bio: string;
    email?: string;
    mobile?: string;
    avatar?: ImageAsset;
    isEmailVerified?: boolean;
    isMobileVerified?: boolean;
    onFirstNameChange: (value: string) => void;
    onLastNameChange: (value: string) => void;
    onBioChange: (value: string) => void;
    onAvatarChange: (avatar: ImageAsset) => void;
    onAvatarRemove?: () => void;
}

export default function ProfileBasicInfo({
    firstName,
    lastName,
    bio,
    email,
    mobile,
    avatar,
    isEmailVerified,
    isMobileVerified,
    onFirstNameChange,
    onLastNameChange,
    onBioChange,
    onAvatarChange,
    onAvatarRemove,
}: ProfileBasicInfoProps) {
    return (
        <div className="space-y-6">
            {/* Avatar Upload */}
            <div className="flex justify-center pb-6 border-b">
                <AvatarUpload
                    currentAvatar={avatar}
                    userName={`${firstName} ${lastName}`}
                    onUploadComplete={onAvatarChange}
                    onRemove={onAvatarRemove}
                />
            </div>

            {/* Name Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <Label htmlFor="firstName">
                        First Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="firstName"
                        value={firstName}
                        onChange={(e) => onFirstNameChange(e.target.value)}
                        placeholder="Enter your first name"
                        required
                    />
                </div>

                <div>
                    <Label htmlFor="lastName">
                        Last Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                        id="lastName"
                        value={lastName}
                        onChange={(e) => onLastNameChange(e.target.value)}
                        placeholder="Enter your last name"
                        required
                    />
                </div>
            </div>

            {/* Bio */}
            <div>
                <Label htmlFor="bio">Bio (Optional)</Label>
                <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => onBioChange(e.target.value)}
                    placeholder="Tell us about yourself..."
                    rows={4}
                    maxLength={500}
                />
                <p className="text-xs text-muted-foreground mt-1">
                    {bio.length}/500 characters
                </p>
            </div>

            {/* Contact Info (Read-only) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
                {email && (
                    <div>
                        <Label htmlFor="email">Email</Label>
                        <div className="relative">
                            <Input
                                id="email"
                                value={email}
                                disabled
                                className="pr-24 bg-muted/50 border-border text-muted-foreground cursor-not-allowed"
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                {isEmailVerified ? (
                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                                        <CheckCircle2 className="mr-1 h-3 w-3" />
                                        Verified
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                                        <XCircle className="mr-1 h-3 w-3" />
                                        Unverified
                                    </Badge>
                                )}
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 italic">
                            Email cannot be changed here
                        </p>
                    </div>
                )}

                {mobile && (
                    <div>
                        <Label htmlFor="mobile">Mobile</Label>
                        <div className="relative">
                            <Input
                                id="mobile"
                                value={mobile}
                                disabled
                                className="pr-24 bg-muted/50 border-border text-muted-foreground cursor-not-allowed"
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                {isMobileVerified ? (
                                    <Badge variant="outline" className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20">
                                        <CheckCircle2 className="mr-1 h-3 w-3" />
                                        Verified
                                    </Badge>
                                ) : (
                                    <Badge variant="outline" className="bg-red-500/10 text-red-700 dark:text-red-400 border-red-500/20">
                                        <XCircle className="mr-1 h-3 w-3" />
                                        Unverified
                                    </Badge>
                                )}
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 italic">
                            Mobile cannot be changed here
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
