"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Palette,
  LayoutList,
  ClipboardList,
  ShoppingBag,
  PackageOpen,
  Ticket,
  Wallet,
  MessageCircle,
  Star,
  HeadphonesIcon,
  Settings,
  Briefcase,
  LogOut,
  X,
  ChevronRight,
  Home,
} from "lucide-react";
import { useState, useEffect } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import RoleSwitcher from "@/components/common/RoleSwitcher";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  href: string;
  label: string;
  icon: any;
  exact?: boolean;
  badge?: React.ReactNode;
}

interface ArtisanSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  isHidden?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/artisan", label: "Dashboard", icon: BarChart3, exact: true },
  { href: "/artisan/gigs", label: "Gigs", icon: Briefcase },
  { href: "/artisan/products", label: "Products", icon: LayoutList },
  { href: "/artisan/orders", label: "Orders", icon: ClipboardList },
  { href: "/artisan/custom-orders", label: "Custom Orders", icon: ShoppingBag },
  { href: "/artisan/inventory", label: "Inventory", icon: PackageOpen },
  { href: "/artisan/coupons", label: "Coupons", icon: Ticket },
  { href: "/artisan/earnings", label: "My Earnings", icon: Wallet },
  { href: "/artisan/messages", label: "Messages", icon: MessageCircle },
  { href: "/artisan/reviews", label: "Reviews", icon: Star },
  { href: "/artisan/portfolio", label: "My Portfolio", icon: Palette },
  { href: "/artisan/support", label: "Support", icon: HeadphonesIcon },
  { href: "/artisan/profile", label: "Profile", icon: Settings },
];

export default function ArtisanSidebar({ isOpen, onClose, isHidden }: ArtisanSidebarProps) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const userName = session?.user?.name || "Artisan";
  const userInitial = userName.charAt(0).toUpperCase();

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/login" });
    } catch (error) {
      console.error("Sign out failed:", error);
      setIsSigningOut(false);
    }
  };

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen w-72 bg-card border-r border-border z-50 transform transition-transform duration-300 flex flex-col ${
          isOpen ? "translate-x-0" : isHidden ? "-translate-x-full" : "lg:translate-x-0 -translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-border shrink-0">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-orange-600 text-white shadow-sm">
              <Palette className="h-4 w-4" />
            </span>
            <span className="text-lg font-bold tracking-tight text-foreground">
              Karigor<span className="text-indigo-600 dark:text-indigo-400">Haat</span>
            </span>
          </Link>
          <button
            onClick={onClose}
            className="lg:hidden p-2 rounded-lg text-muted-foreground hover:bg-accent transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Role Switcher (Mobile/Tablet) */}
        <div className="px-4 py-2 border-b border-border lg:hidden">
          <RoleSwitcher />
        </div>

        {/* User Profile Summary */}
        <div className="p-4 border-b border-border bg-muted/30">
          <div className="flex items-center gap-3 p-2 rounded-xl bg-background border border-border shadow-sm">
            <div className="h-10 w-10 rounded-full bg-orange-600 flex items-center justify-center text-white font-bold shadow-inner">
              {userInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-foreground truncate">
                {userName}
              </p>
              <p className="text-xs text-orange-600 dark:text-orange-400 font-medium tracking-wide uppercase">
                Artisan
              </p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-4 space-y-1 custom-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => onClose()}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${
                  active
                    ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 shadow-sm border border-orange-500/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon
                  className={`h-5 w-5 transition-colors ${
                    active ? "text-orange-600 dark:text-orange-400" : "text-muted-foreground/60 group-hover:text-foreground"
                  }`}
                />
                <span className="flex-1">{item.label}</span>
                {item.badge}
                {active && (
                  <ChevronRight className="h-4 w-4 text-orange-500/50" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-muted/20 space-y-2">
          <div className="flex items-center justify-between px-2">
             <Link
              href="/"
              className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <Home className="h-4 w-4" />
              Main Site
            </Link>
            <ThemeToggle />
          </div>
          
          <div className="h-px bg-border mx-2" />
          
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-500/10 transition-all disabled:opacity-50"
          >
            <LogOut className="h-5 w-5" />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </aside>
    </>
  );
}
