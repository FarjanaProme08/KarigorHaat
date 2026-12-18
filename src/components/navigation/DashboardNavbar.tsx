"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  ChevronRight,
  Home,
  LogOut,
  MessageCircle,
  UserPen,
  Settings,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import RoleSwitcher from "@/components/common/RoleSwitcher";
import NotificationBell from "@/components/notifications/NotificationBell";
import { useChatStore } from "@/lib/chatStore";
import { ThemeToggle } from "@/components/theme-toggle";

// ============================================================================
// Types
// ============================================================================

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
  badge?: React.ReactNode;
}

export interface DashboardNavbarConfig {
  role: "BUYER" | "ARTISAN";
  roleLabel: string;
  accentColor: "emerald" | "amber";
  navItems: NavItem[];
  messagesHref: string;
  editProfileHref: string;
  settingsHref: string;
}

// ============================================================================
// Accent Styles
// ============================================================================

const ACCENT = {
  emerald: {
    avatarBg: "bg-emerald-500",
    activeLink: "bg-emerald-500/10 text-emerald-600 border-l-emerald-500",
    activeIcon: "text-emerald-500",
    chevron: "text-emerald-500/50",
    roleText: "text-emerald-600",
    dropdownActive: "bg-emerald-500/10 text-emerald-600",
  },
  amber: {
    avatarBg: "bg-amber-500",
    activeLink: "bg-amber-500/10 text-amber-600 border-l-amber-500",
    activeIcon: "text-amber-500",
    chevron: "text-amber-500/50",
    roleText: "text-amber-600",
    dropdownActive: "bg-amber-500/10 text-amber-600",
  },

};

// ============================================================================
// DashboardNavbar
// ============================================================================

export default function DashboardNavbar({
  role,
  roleLabel,
  accentColor,
  navItems,
  messagesHref,
  editProfileHref,
  settingsHref,
}: DashboardNavbarConfig) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isAvatarOpen, setIsAvatarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const avatarRef = useRef<HTMLDivElement>(null);

  const userName = session?.user?.name || roleLabel;
  const userInitial = userName.charAt(0).toUpperCase();
  const styles = ACCENT[accentColor];
  const unreadCounts = useChatStore((state) => state.unreadCounts || {});
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  // Close drawer on route change
  useEffect(() => {
    setIsDrawerOpen(false);
    setIsAvatarOpen(false);
  }, [pathname]);

  // Lock body scroll when drawer open
  useEffect(() => {
    document.body.style.overflow = isDrawerOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isDrawerOpen]);

  // Close avatar dropdown on click outside
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target as Node)) {
        setIsAvatarOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const isActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(href + "/");
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut({ callbackUrl: "/login" });
    } catch (error) {
      console.error("Sign out failed:", error);
      setIsSigningOut(false);
    }
  };

  return (
    <>
      {/* ── Fixed Top Bar ─────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-background border-b border-border z-40 px-4 flex items-center justify-between shadow-sm">
        {/* Left: Hamburger (mobile) + Logo + Nav Links (desktop) */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => setIsDrawerOpen(true)}
            className="md:hidden p-2 rounded-lg text-muted-foreground hover:bg-accent transition-colors"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link href="/" className="flex items-center shrink-0">
            <img src="/logo.png" alt="Sampurna" className="h-8" />
          </Link>

          {/* Desktop nav links */}
          <nav className="hidden md:flex items-center gap-0.5 ml-2 overflow-x-auto">
            {navItems.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap transition-colors ${
                    active
                      ? `${styles.dropdownActive}`
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Messages + Notifications + Theme + Avatar */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Messages icon */}
          <Link
            href={messagesHref}
            className={`p-2 rounded-lg transition-colors relative ${
              isActive(messagesHref)
                ? styles.dropdownActive
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
            aria-label="Messages"
          >
            <MessageCircle className="h-5 w-5" />
            {totalUnread > 0 && (
              <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full border-2 border-background" />
            )}
          </Link>

          {/* Notification bell */}
          <NotificationBell role={role} />

          {/* Theme toggle */}
          <ThemeToggle />

          {/* Avatar dropdown */}
          <div className="relative" ref={avatarRef}>
            <button
              onClick={() => setIsAvatarOpen(!isAvatarOpen)}
              className="flex items-center gap-1.5 p-1.5 rounded-lg hover:bg-accent transition-colors ml-1"
            >
              <div
                className={`h-8 w-8 rounded-full ${styles.avatarBg} flex items-center justify-center text-white text-sm font-semibold`}
              >
                {userInitial}
              </div>
              <ChevronDown
                className={`h-3.5 w-3.5 text-muted-foreground transition-transform ${
                  isAvatarOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Dropdown */}
            {isAvatarOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-popover rounded-xl shadow-lg border border-border py-2 z-50">
                {/* User info */}
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {userName}
                  </p>
                  <p className={`text-xs font-medium ${styles.roleText}`}>
                    {roleLabel}
                  </p>
                </div>

                {/* Links */}
                <div className="py-1">
                  <Link
                    href={editProfileHref}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent transition-colors"
                  >
                    <UserPen className="h-4 w-4 text-muted-foreground" />
                    Edit Profile
                  </Link>
                  <Link
                    href={settingsHref}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent transition-colors"
                  >
                    <Settings className="h-4 w-4 text-muted-foreground" />
                    Settings
                  </Link>
                </div>

                {/* Role switcher */}
                <div className="px-4 py-2 border-t border-border">
                  <RoleSwitcher />
                </div>

                {/* Sign out */}
                <div className="border-t border-border pt-1">
                  <button
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                  >
                    <LogOut className="h-4 w-4" />
                    {isSigningOut ? "Signing out..." : "Sign Out"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Mobile Overlay ────────────────────────────────────────────── */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
          onClick={() => setIsDrawerOpen(false)}
        />
      )}

      {/* ── Slide-out Drawer ──────────────────────────────────────────── */}
      <aside
        className={`fixed top-0 left-0 h-full w-72 bg-background border-r border-border z-50 transform transition-transform duration-300 ${
          isDrawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Drawer header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-border">
          <Link href="/" className="flex items-center">
            <img src="/logo.png" alt="Sampurna" className="h-8" />
          </Link>
          <button
            onClick={() => setIsDrawerOpen(false)}
            className="p-2 rounded-lg text-muted-foreground hover:bg-accent"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation links */}
        <nav
          className="p-3 space-y-1 overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 130px)" }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? `${styles.activeLink} border-l-4`
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${
                    active ? styles.activeIcon : "text-muted-foreground/60"
                  }`}
                />
                {item.label}
                {item.badge}
                {active && !item.badge && (
                  <ChevronRight
                    className={`h-4 w-4 ml-auto ${styles.chevron}`}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom: Back to Home + Theme Toggle */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-border bg-muted/50">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <Home className="h-5 w-5 text-muted-foreground/60" />
              Back to Home
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </aside>
    </>
  );
}
