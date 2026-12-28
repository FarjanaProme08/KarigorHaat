"use client";

import { Menu, MessageCircle } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import NotificationBell from "@/components/notifications/NotificationBell";
import { useChatStore } from "@/lib/chatStore";
import RoleSwitcher from "@/components/common/RoleSwitcher";
import { Button } from "@/components/ui/button";
import KarigorHaatLogo from "@/components/brand/KarigorHaatLogo";

interface ArtisanHeaderProps {
  onOpenSidebar: () => void;
  isFocusMode?: boolean;
}

export default function ArtisanHeader({ onOpenSidebar, isFocusMode }: ArtisanHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const unreadCounts = useChatStore((state) => state.unreadCounts || {});
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <header className={`fixed top-0 left-0 right-0 h-16 bg-background/80 backdrop-blur-md border-b border-border z-40 px-4 md:px-8 lg:px-10 flex items-center justify-between transition-all duration-300 ${isFocusMode ? "lg:left-0" : "lg:left-72"}`}>
      {/* Mobile Menu Toggle & Brand */}
      <div className="flex items-center gap-4">
        <button
          onClick={onOpenSidebar}
          className={`p-2 -ml-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground transition-colors ${!isFocusMode ? "lg:hidden" : ""}`}
        >
          <Menu className="h-6 w-6" />
        </button>

        <Link href="/" className="flex items-center hover:opacity-90 transition-opacity">
          <KarigorHaatLogo size="sm" />
        </Link>
      </div>

      {/* Page Title or Breadcrumb (Optional) */}
      <div className="flex-1" />

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        <div className="hidden sm:block mr-2">
            <RoleSwitcher />
        </div>
        
        <Link
          href="/artisan/messages"
          className={`p-2 rounded-xl transition-all relative ${
            isActive("/artisan/messages")
              ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
              : "text-muted-foreground hover:bg-accent hover:text-foreground"
          }`}
          aria-label="Messages"
        >
          <MessageCircle className="h-5 w-5" />
          {totalUnread > 0 && (
            <span className="absolute top-2 right-2 h-2.5 w-2.5 bg-red-500 rounded-full border-2 border-background animate-pulse" />
          )}
        </Link>

        <NotificationBell role="ARTISAN" />
      </div>
    </header>
  );
}
