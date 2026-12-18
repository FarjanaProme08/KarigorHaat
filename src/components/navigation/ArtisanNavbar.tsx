"use client";

import {
  BarChart3,
  Palette,
  LayoutList,
  Package,
  PackageOpen,
  Wallet,
  Banknote,
  ShoppingBag,
  HeadphonesIcon,
  Settings,
  MessageCircle,
  ClipboardList,
  Ticket,
  Shirt,
  Star,
  Briefcase,
} from "lucide-react";
import DashboardNavbar, { type NavItem } from "./DashboardNavbar";

export default function ArtisanNavbar() {
  const navItems: NavItem[] = [
    { href: "/artisan", label: "Dashboard", icon: BarChart3, exact: true },
    { href: "/artisan/gigs", label: "Gigs", icon: Briefcase },
    { href: "/artisan/products", label: "Products", icon: LayoutList },

    { href: "/artisan/orders", label: "Orders", icon: ClipboardList },
    {
      href: "/artisan/custom-orders",
      label: "Custom Orders",
      icon: ShoppingBag,
    },
    { href: "/artisan/inventory", label: "Inventory", icon: PackageOpen },
    { href: "/artisan/coupons", label: "Coupons", icon: Ticket },
    { href: "/artisan/earnings", label: "My Earnings", icon: Wallet },

    { href: "/artisan/messages", label: "Messages", icon: MessageCircle },
    { href: "/artisan/reviews", label: "Reviews", icon: Star },
    { href: "/artisan/portfolio", label: "My Portfolio", icon: Palette },
    { href: "/artisan/support", label: "Support", icon: HeadphonesIcon },
    { href: "/artisan/profile", label: "Profile", icon: Settings },
  ];

  return (
    <DashboardNavbar
      role="ARTISAN"
      roleLabel="Artisan"
      accentColor="amber"
      navItems={navItems}
      messagesHref="/artisan/messages"
      editProfileHref="/artisan/profile/edit"
      settingsHref="/artisan"
    />
  );
}
