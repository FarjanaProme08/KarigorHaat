"use client";

import {
  BarChart3,
  LayoutList,
  ShoppingBag,
  Settings,
  MessageCircle,
} from "lucide-react";
import DashboardNavbar, { type NavItem } from "./DashboardNavbar";

export default function ArtisanNavbar() {
  const navItems: NavItem[] = [
    { href: "/artisan", label: "Dashboard", icon: BarChart3, exact: true },
    { href: "/artisan/products", label: "Products", icon: LayoutList },
    {
      href: "/artisan/custom-orders",
      label: "Custom Orders",
      icon: ShoppingBag,
    },
    { href: "/artisan/messages", label: "Messages", icon: MessageCircle },
    { href: "/artisan/profile", label: "Profile", icon: Settings },
  ];

  return (
    <DashboardNavbar
      role="ARTISAN"
      roleLabel="Artisan"
      accentColor="terracotta"
      navItems={navItems}
      messagesHref="/artisan/messages"
      editProfileHref="/artisan/profile/edit"
      settingsHref="/artisan"
    />
  );
}
