"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { RefreshCw, User, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function RoleSwitcher() {
    const { data: session, update } = useSession();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);

    if (!session?.user) return null;

    const currentRole = session.user.role;
    const availableRoles = session.user.roles || [currentRole];
    const hasBuyerRole = availableRoles.includes("BUYER");
    const hasArtisanRole = availableRoles.includes("ARTISAN");

    const handleActivateBuyer = async () => {
        setIsLoading(true);
        try {
            const response = await fetch("/api/user/role/add-buyer", {
                method: "POST",
            });

            const data = await response.json();

            if (!response.ok) {
                toast.error(data.message || "Failed to activate buyer profile");
                setIsLoading(false);
                return;
            }

            toast.success("Buyer profile activated! Refreshing...");

            // Trigger session refresh - NextAuth will fetch fresh roles from database
            await update();

            // Reload to ensure UI updates
            window.location.reload();
        } catch (error) {
            console.error("Activate buyer error:", error);
            toast.error("Something went wrong");
            setIsLoading(false);
        }
    };

    const handleSwitchRole = async (targetRole: string) => {
        setIsLoading(true);
        try {
            // Update session with new role
            await update({
                ...session,
                user: {
                    ...session.user,
                    role: targetRole,
                },
            });

            toast.success(`Switched to ${targetRole} mode`);

            // Redirect to appropriate dashboard
            if (targetRole === "BUYER") {
                router.push("/buyer");
            } else if (targetRole === "ARTISAN") {
                router.push("/artisan");
            }
        } catch (error) {
            console.error("Switch role error:", error);
            toast.error("Failed to switch role");
        } finally {
            setIsLoading(false);
        }
    };

    // Buyer viewing buyer dashboard OR Artisan viewing artisan dashboard
    if (currentRole === "BUYER") {
        if (!hasArtisanRole) {
            // Buyer without artisan role - show "Become an Artisan"
            return (
                <Button
                    onClick={() => router.push("/signup-artisan")}
                    variant="outline"
                    className="w-full justify-start gap-3 text-sm font-medium"
                    disabled={isLoading}
                >
                    <Briefcase className="h-4 w-4" />
                    Become an Artisan
                </Button>
            );
        } else {
            // Buyer with artisan role - show "Switch to Artisan"
            return (
                <Button
                    onClick={() => handleSwitchRole("ARTISAN")}
                    variant="outline"
                    className="w-full justify-start gap-3 text-sm font-medium"
                    disabled={isLoading}
                >
                    <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                    Switch to Artisan Mode
                </Button>
            );
        }
    } else if (currentRole === "ARTISAN") {
        if (!hasBuyerRole) {
            // Artisan without buyer role - show "Activate Buyer Profile"
            return (
                <Button
                    onClick={handleActivateBuyer}
                    variant="outline"
                    className="w-full justify-start gap-3 text-sm font-medium"
                    disabled={isLoading}
                >
                    <User className="h-4 w-4" />
                    Activate Buyer Profile
                </Button>
            );
        } else {
            // Artisan with buyer role - show "Switch to Buyer"
            return (
                <Button
                    onClick={() => handleSwitchRole("BUYER")}
                    variant="outline"
                    className="w-full justify-start gap-3 text-sm font-medium"
                    disabled={isLoading}
                >
                    <RefreshCw className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} />
                    Switch to Buyer Mode
                </Button>
            );
        }
    }

    return null;
}
