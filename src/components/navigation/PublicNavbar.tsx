"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Menu,
  X,
  ShoppingBag,
  Palette,
  Home,
  Info,
  ShoppingCart,
  MessageCircle,
  HeadphonesIcon,
  Package,
  Briefcase,
  User,
} from "lucide-react";
import { useChatStore } from "@/lib/chatStore";
import { useCartStore } from "@/lib/store";
import { useState, useRef, useEffect, useCallback } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { ThemeToggle } from "@/components/theme-toggle";

// ============================================================================
// Types & Constants
// ============================================================================

interface NavLink {
  href: string;
  label: string;
  icon?: React.ReactNode;
}

const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home", icon: <Home className="h-4 w-4" /> },
  {
    href: "/gigs",
    label: "Services",
    icon: <Briefcase className="h-4 w-4" />,
  },
  {
    href: "/artisans",
    label: "Artisans",
    icon: <Palette className="h-4 w-4" />,
  },
  {
    href: "/products",
    label: "Products",
    icon: <ShoppingBag className="h-4 w-4" />,
  },
  { href: "/about", label: "About", icon: <Info className="h-4 w-4" /> },
];

const ROLE_CONFIG: Record<
  string,
  { label: string; color: string; dashboardPath: string }
> = {
  admin: { label: "Admin", color: "bg-indigo-700", dashboardPath: "/admin" },
  artisan: {
    label: "Artisan",
    color: "bg-orange-600",
    dashboardPath: "/artisan",
  },
  buyer: { label: "Buyer", color: "bg-indigo-600", dashboardPath: "/buyer" },
};

// ============================================================================
// Main Component
// ============================================================================

export default function PublicNavbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const itemCount = useCartStore((state) => state.getItemCount());
  const unreadCounts = useChatStore((state) => state.unreadCounts || {});
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  const isLoading = status === "loading";
  const isAuthenticated = status === "authenticated" && session?.user;
  const userRole = session?.user?.role?.toLowerCase() || "buyer";

  const getDashboardLink = useCallback(() => {
    return ROLE_CONFIG[userRole]?.dashboardPath || "/buyer";
  }, [userRole]);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    setIsDropdownOpen(false);
    try {
      await signOut({ callbackUrl: "/login" });
    } catch (error) {
      console.error("Sign out failed:", error);
      setIsSigningOut(false);
    }
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle escape key
  useEffect(() => {
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsDropdownOpen(false);
        setIsMobileMenuOpen(false);
      }
    }
    document.addEventListener("keydown", handleEscapeKey);
    return () => document.removeEventListener("keydown", handleEscapeKey);
  }, []);

  // Lock body scroll when mobile menu open
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <nav className="fixed top-0 w-full bg-background/95 backdrop-blur-md z-50 border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2 hover:opacity-85 transition-opacity"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-orange-600 text-white shadow-sm">
              <Palette className="h-5 w-5" />
            </span>
            <span className="text-xl font-bold tracking-tight text-foreground">
              Karigor<span className="text-indigo-600 dark:text-indigo-400">Haat</span>
            </span>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== "/" &&
                  pathname.startsWith(link.href.replace("/#", "/")));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                    isActive
                      ? "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Messages & Notifications for logged in users */}
            {/* Messages & Notifications for logged in users */}
            {status === "authenticated" && session?.user && (
              <>
                <Link
                  href={
                    userRole === "artisan"
                      ? "/artisan/messages"
                      : "/buyer/messages"
                  }
                  className="p-2 text-muted-foreground hover:text-indigo-600 hover:bg-accent rounded-full transition-colors relative"
                >
                  <MessageCircle className="h-5 w-5" />
                  {/* Badge */}
                  {totalUnread > 0 && (
                    <span className="absolute top-1 right-1 h-2.5 w-2.5 bg-red-500 rounded-full border-2 border-background" />
                  )}
                </Link>
                <NotificationBell role={userRole.toUpperCase() as any} />
                <div className="w-px h-6 bg-border mx-1" />
              </>
            )}

            {userRole !== "artisan" && userRole !== "ngo" && (
              <div className="flex items-center gap-2 mr-2">
                <Link
                  href="/cart"
                  className="relative p-2 text-muted-foreground hover:text-indigo-600 transition-colors"
                >
                  <ShoppingCart className="h-5 w-5" />
                  {mounted && itemCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 flex items-center justify-center text-[10px] font-bold text-white bg-red-500 rounded-full">
                      {itemCount}
                    </span>
                  )}
                </Link>
              </div>
            )}

            {/* Theme Toggle */}
            <ThemeToggle />

            {/* Auth Section */}
            {isLoading ? (
              <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
            ) : isAuthenticated ? (
              <div className="relative" ref={dropdownRef}>
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/50 hover:bg-muted border border-border transition-all"
                  disabled={isSigningOut}
                >
                  <div
                    className={`h-8 w-8 rounded-full ${
                      ROLE_CONFIG[userRole]?.color || "bg-gray-500"
                    } flex items-center justify-center text-white text-sm font-semibold`}
                  >
                    {session.user?.name?.charAt(0).toUpperCase() || "U"}
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-foreground max-w-[100px] truncate">
                    {session.user?.name?.split(" ")[0] || "User"}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-muted-foreground transition-transform ${
                      isDropdownOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-0 mt-2 w-64 bg-popover rounded-xl shadow-lg border border-border py-2 z-50">
                    <div className="px-4 py-2 border-b border-border">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {session.user?.name}
                      </p>
                      <span
                        className={`inline-flex mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold text-white ${
                          ROLE_CONFIG[userRole]?.color
                        }`}
                      >
                        {ROLE_CONFIG[userRole]?.label}
                      </span>
                    </div>

                    <div className="py-1">
                      <Link
                        href={getDashboardLink()}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                        onClick={() => setIsDropdownOpen(false)}
                      >
                        <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
                        Dashboard
                      </Link>

                      {userRole === "buyer" && (
                        <>
                          <Link
                            href="/buyer/profile"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <User className="h-4 w-4 text-muted-foreground" />
                            Profile
                          </Link>
                          <Link
                            href="/buyer/orders"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <Package className="h-4 w-4 text-muted-foreground" />
                            My Orders
                          </Link>
                          <Link
                            href="/cart"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                            My Cart
                          </Link>
                          <Link
                            href="/gigs"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <Briefcase className="h-4 w-4 text-muted-foreground" />
                            Browse Services
                          </Link>
                          <Link
                            href="/buyer/custom-orders"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <Palette className="h-4 w-4 text-muted-foreground" />
                            Custom Orders
                          </Link>
                          <Link
                            href="/buyer/messages"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <MessageCircle className="h-4 w-4 text-muted-foreground" />
                            Messages
                          </Link>
                          <Link
                            href="/buyer/support"
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-accent"
                            onClick={() => setIsDropdownOpen(false)}
                          >
                            <HeadphonesIcon className="h-4 w-4 text-muted-foreground" />
                            Support
                          </Link>
                        </>
                      )}
                    </div>

                    <button
                      onClick={handleSignOut}
                      disabled={isSigningOut}
                      className="flex items-center gap-3 w-full px-4 py-2.5 text-sm text-destructive hover:bg-destructive/10 border-t border-border"
                    >
                      <LogOut className="h-4 w-4" />
                      {isSigningOut ? "Signing out..." : "Sign Out"}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href="/login"
                  className="text-sm font-medium text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg hover:bg-accent"
                >
                  Login
                </Link>
                <Link
                  href="/signup"
                  className="bg-indigo-600 text-white px-4 sm:px-5 py-2 rounded-full text-sm font-medium hover:bg-indigo-700 shadow-sm"
                >
                  Sign up
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-lg text-muted-foreground hover:bg-accent"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Menu */}
      <div
        ref={mobileMenuRef}
        className={`fixed top-0 right-0 h-full w-72 bg-background z-50 shadow-2xl md:hidden transform transition-transform duration-300 ${
          isMobileMenuOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <span className="font-semibold text-foreground">Menu</span>
          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-2 rounded-lg text-muted-foreground hover:bg-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                pathname === link.href
                  ? "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10"
                  : "text-foreground hover:bg-accent"
              }`}
            >
              {link.icon}
              {link.label}
            </Link>
          ))}
        </nav>

        {isAuthenticated ? (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border bg-muted/50">
            <Link
              href={getDashboardLink()}
              onClick={() => setIsMobileMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-foreground hover:bg-background"
            >
              <LayoutDashboard className="h-4 w-4 text-muted-foreground" />
              Dashboard
            </Link>
            <button
              onClick={handleSignOut}
              disabled={isSigningOut}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-lg text-sm font-medium text-destructive hover:bg-background mt-1"
            >
              <LogOut className="h-4 w-4" />
              {isSigningOut ? "Signing out..." : "Sign Out"}
            </button>
          </div>
        ) : (
          <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border bg-muted/50 space-y-2">
            <Link
              href="/login"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block w-full text-center px-4 py-3 rounded-lg text-sm font-medium text-foreground hover:bg-background border border-border"
            >
              Login
            </Link>
            <Link
              href="/signup"
              onClick={() => setIsMobileMenuOpen(false)}
              className="block w-full text-center px-4 py-3 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
