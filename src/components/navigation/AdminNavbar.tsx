"use client";

import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Palette,
  Package,
  ShoppingCart,
  CreditCard,
  Banknote,
  BarChart3,
  FileText,
  MessageSquare,
  Star,
  Truck,
  AlertTriangle,
  HeadphonesIcon,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  ChevronDown,
  Home,
  Shield,
  Ticket,
  Blocks,
  Activity,
  PieChart,
  Briefcase,
} from "lucide-react";
import { useState, useEffect } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import KarigorHaatLogo from "@/components/brand/KarigorHaatLogo";

// ============================================================================
// Navigation Structure
// ============================================================================

interface NavItem {
  href: string;
  label: string;
  icon: any;
  exact?: boolean;
  children?: { href: string; label: string }[];
}

const NAV_SECTIONS: { title: string; items: NavItem[] }[] = [
  {
    title: "Overview",
    items: [
      {
        href: "/admin",
        label: "Dashboard",
        icon: LayoutDashboard,
        exact: true,
      },
      {
        href: "/admin/sales-reports",
        label: "Sales Reports",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "User Management",
    items: [
      {
        href: "/admin/users",
        label: "Users",
        icon: Users,
        children: [
          { href: "/admin/users", label: "All Users" },
          { href: "/admin/users?role=BUYER", label: "Buyers" },
          { href: "/admin/users?role=ARTISAN", label: "Artisans" },
          { href: "/admin/users?role=ADMIN", label: "Admins" },
        ],
      },
      {
        href: "/admin/kyc-verification",
        label: "KYC Verification",
        icon: Shield,
      },
    ],
  },
  {
    title: "Catalog",
    items: [
      { href: "/admin/portfolios", label: "Portfolios", icon: Palette },
      { href: "/admin/products", label: "Products", icon: Package },
      {
        href: "/admin/gigs",
        label: "Gigs",
        icon: Briefcase,
        children: [
          { href: "/admin/gigs", label: "All Gigs" },
          { href: "/admin/categories?tab=GIG", label: "Gig Categories" },
        ],
      },
      {
        href: "/admin/categories",
        label: "Categories",
        icon: Package,
        children: [
          { href: "/admin/categories?tab=PRODUCT", label: "Product Categories" },
          { href: "/admin/categories?tab=ARTISAN", label: "Artisan Categories" },
          { href: "/admin/categories?tab=GIG", label: "Gig Categories" },
        ],
      },
    ],
  },
  {
    title: "Content",
    items: [
      {
        href: "/admin/content-management",
        label: "Content Management",
        icon: Blocks,
      },
    ],
  },
  {
    title: "Orders & Finance",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/custom-orders", label: "Custom Orders", icon: FileText },
      { href: "/admin/coupons", label: "Coupons", icon: Ticket },
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
      { href: "/admin/payouts", label: "Payouts", icon: Banknote },
      { href: "/admin/shipments", label: "Shipments", icon: Truck },
    ],
  },
  {
    title: "Engagement",
    items: [
      {
        href: "/admin/analytics/tracking",
        label: "User Tracking",
        icon: Activity,
      },
      {
        href: "/admin/analytics/users",
        label: "User Analytics",
        icon: PieChart,
      },
      { href: "/admin/reviews", label: "Review Moderation", icon: Star },
      { href: "/admin/chats", label: "Chat Threads", icon: MessageSquare },
    ],
  },
  {
    title: "Support & Security",
    items: [
      {
        href: "/admin/support-tickets",
        label: "Support Tickets",
        icon: HeadphonesIcon,
      },
      {
        href: "/admin/fraud-alerts",
        label: "Fraud Alerts",
        icon: AlertTriangle,
      },
    ],
  },
  {
    title: "System",
    items: [{ href: "/admin/settings", label: "Settings", icon: Settings }],
  },
];

// ============================================================================
// Main Component
// ============================================================================

export default function AdminNavbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);

  const userName = session?.user?.name || "Admin";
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

  const toggleExpanded = (href: string) => {
    setExpandedItems((prev) =>
      prev.includes(href) ? prev.filter((h) => h !== href) : [...prev, href],
    );
  };

  // Auto-expand parent if child is active
  useEffect(() => {
    NAV_SECTIONS.forEach((section) => {
      section.items.forEach((item) => {
        if (item.children) {
          const hasActiveChild = item.children.some(
            (child) =>
              pathname === child.href ||
              pathname.startsWith(child.href.split("?")[0]),
          );
          if (hasActiveChild && !expandedItems.includes(item.href)) {
            setExpandedItems((prev) => [...prev, item.href]);
          }
        }
      });
    });
  }, [pathname]);

  // Close sidebar on route change
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [pathname]);

  // Lock body scroll
  useEffect(() => {
    document.body.style.overflow = isSidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isSidebarOpen]);

  const isActive = (href: string, exact?: boolean) => {
    const basePath = href.split("?")[0];
    if (exact) return pathname === basePath;
    return pathname === basePath || pathname.startsWith(basePath + "/");
  };

  return (
    <>
      {/* Top Bar (Mobile) */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-sidebar border-b border-sidebar-border z-40 px-4 flex items-center justify-between">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 rounded-lg text-sidebar-foreground/70 hover:bg-sidebar-accent"
        >
          <Menu className="h-6 w-6" />
        </button>

        <span className="inline-flex items-center gap-2 text-sidebar-foreground font-semibold">
          <KarigorHaatLogo iconOnly size="sm" />
          <span>Admin</span>
        </span>

        <div className="flex items-center gap-1">
          <ThemeToggle className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent" />
          <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-semibold">
            {userInitial}
          </div>
        </div>
      </header>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-screen w-72 bg-sidebar border-r border-sidebar-border z-50 transform transition-transform duration-300 lg:translate-x-0 flex flex-col ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
      >
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-sidebar-border flex-shrink-0">
          <Link href="/admin" className="flex items-center gap-2 hover:opacity-90 transition-opacity">
            <KarigorHaatLogo size="sm" />
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
              Admin
            </span>
          </Link>
          <button
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden p-2 rounded-lg text-sidebar-foreground/60 hover:bg-sidebar-accent"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-sidebar-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-semibold">
              {userInitial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-sidebar-foreground truncate">
                {userName}
              </p>
              <p className="text-xs text-indigo-400 font-medium">
                Administrator
              </p>
            </div>
          </div>
        </div>

        {/* Navigation - Scrollable */}
        <nav className="flex-1 overflow-y-auto p-3">
          {NAV_SECTIONS.map((section, sectionIdx) => (
            <div key={section.title} className={sectionIdx > 0 ? "mt-6" : ""}>
              <p className="px-3 mb-2 text-xs font-semibold text-sidebar-foreground/40 uppercase tracking-wider">
                {section.title}
              </p>
              <div className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href, item.exact);
                  const hasChildren = item.children && item.children.length > 0;
                  const isExpanded = expandedItems.includes(item.href);

                  return (
                    <div key={item.href}>
                      {hasChildren ? (
                        <button
                          onClick={() => toggleExpanded(item.href)}
                          className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${active
                            ? "bg-indigo-500/20 text-indigo-400"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                            }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${active ? "text-indigo-400" : "text-sidebar-foreground/50"
                              }`}
                          />
                          {item.label}
                          <ChevronDown
                            className={`h-4 w-4 ml-auto transition-transform ${isExpanded ? "rotate-180" : ""
                              }`}
                          />
                        </button>
                      ) : (
                        <Link
                          href={item.href}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${active
                            ? "bg-indigo-500/20 text-indigo-400"
                            : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                            }`}
                        >
                          <Icon
                            className={`h-5 w-5 ${active ? "text-indigo-400" : "text-sidebar-foreground/50"
                              }`}
                          />
                          {item.label}
                          {active && (
                            <ChevronRight className="h-4 w-4 ml-auto text-indigo-400" />
                          )}
                        </Link>
                      )}

                      {/* Children */}
                      {hasChildren && isExpanded && (
                        <div className="ml-8 mt-1 space-y-1">
                          {item.children!.map((child) => {
                            const childActive =
                              pathname === child.href ||
                              (child.href.includes("?") &&
                                pathname === child.href.split("?")[0] &&
                                typeof window !== "undefined" &&
                                window.location.search ===
                                "?" + child.href.split("?")[1]);
                            return (
                              <Link
                                key={child.href}
                                href={child.href}
                                className={`block px-3 py-2 rounded-lg text-sm transition-all ${childActive
                                  ? "text-indigo-400 bg-indigo-500/10"
                                  : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
                                  }`}
                              >
                                {child.label}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Actions - Fixed at bottom */}
        <div className="p-3 border-t border-sidebar-border bg-sidebar space-y-1 flex-shrink-0">
          <div className="flex items-center justify-between px-1 py-1">
            <Link
              href="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
            >
              <Home className="h-5 w-5 text-sidebar-foreground/50" />
              Back to Site
            </Link>
            <ThemeToggle className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent" />
          </div>
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-500/10 disabled:opacity-50"
          >
            <LogOut className="h-5 w-5" />
            {isSigningOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </aside>
    </>
  );
}
