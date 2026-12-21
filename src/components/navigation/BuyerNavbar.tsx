"use client";

import {
  ShoppingBag,
  HeadphonesIcon,
  Palette,
  ShoppingCart,
  User,
} from "lucide-react";
import { useCartStore } from "@/lib/store";
import { useState, useEffect } from "react";
import DashboardNavbar, { type NavItem } from "./DashboardNavbar";

export default function BuyerNavbar() {
  const itemCount = useCartStore((state) => state.getItemCount());
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems: NavItem[] = [
    { href: "/buyer/profile", label: "Profile", icon: User, exact: true },
    { href: "/buyer/orders", label: "My Orders", icon: ShoppingBag },
    {
      href: "/cart",
      label: "My Cart",
      icon: ShoppingCart,
      badge:
        mounted && itemCount > 0 ? (
          <span className="ml-auto bg-orange-600 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {itemCount}
          </span>
        ) : undefined,
    },
    { href: "/artisans", label: "Browse Artisans", icon: Palette },
    {
      href: "/buyer/custom-orders",
      label: "Custom Orders",
      icon: Palette,
    },
    { href: "/buyer/support", label: "Support", icon: HeadphonesIcon },
  ];

  return (
    <DashboardNavbar
      role="BUYER"
      roleLabel="Buyer"
      accentColor="indigo"
      navItems={navItems}
      messagesHref="/buyer/messages"
      editProfileHref="/buyer/profile/edit"
      settingsHref="/buyer/profile"
    />
  );
}
