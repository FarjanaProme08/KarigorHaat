"use client";

import { useState, useEffect } from "react";
import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ShareButtonProps {
    title: string;
    text?: string;
    url?: string;
}

export function ShareButton({ title, text, url }: ShareButtonProps) {
    const [isNativeShareSupported, setNativeShareSupported] = useState(false);
    const shareUrl = url || (typeof window !== "undefined" ? window.location.href : "");

    useEffect(() => {
        if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
            setNativeShareSupported(true);
        }
    }, []);

    const handleNativeShare = async () => {
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({ title, text, url: shareUrl });
            } catch (err) {
                console.log("Share cancelled");
            }
        }
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(shareUrl);
        // You might want to add a toast notification here
        alert("Link copied to clipboard!");
    };

    const shareOnFacebook = () => {
        window.open(
            `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
            "_blank"
        );
    };

    const shareOnWhatsApp = () => {
        window.open(
            `https://wa.me/?text=${encodeURIComponent(`${title} - ${shareUrl}`)}`,
            "_blank"
        );
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                    <Share2 className="w-4 h-4 mr-2" />
                    Share
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {isNativeShareSupported && (
                    <DropdownMenuItem onClick={handleNativeShare}>
                        Native Share
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={copyToClipboard}>
                    Copy Link
                </DropdownMenuItem>
                <DropdownMenuItem onClick={shareOnFacebook}>
                    Share on Facebook
                </DropdownMenuItem>
                <DropdownMenuItem onClick={shareOnWhatsApp}>
                    Share on WhatsApp
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}