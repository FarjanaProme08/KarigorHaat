import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import {
  Bell,
  Package,
  Check,
  CheckCheck,
  Loader2,
  X,
  DollarSign,
  Truck,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { useNotificationStore } from "@/lib/notificationStore";

// ============================================================================
// Role-aware link mapping
// ============================================================================

const ORDER_LINKS: Record<string, string> = {
  BUYER: "/buyer/orders",
  ARTISAN: "/artisan/orders",
  ADMIN: "/admin/orders",
};

const FOOTER_LINKS: Record<string, { href: string; label: string }> = {
  BUYER: { href: "/buyer/orders", label: "View all orders" },
  ARTISAN: { href: "/artisan/orders", label: "View all orders" },
  ADMIN: { href: "/admin", label: "View admin dashboard" },
};

// ============================================================================
// Notification icon by type
// ============================================================================

function getNotificationIcon(type: string) {
  switch (type) {
    case "ORDER_PLACED":
      return {
        icon: ShoppingCart,
        color: "text-emerald-500",
        bg: "bg-emerald-100",
      };
    case "ORDER_SHIPPED":
      return { icon: Truck, color: "text-blue-500", bg: "bg-blue-100" };
    case "ORDER_DELIVERED":
      return { icon: Package, color: "text-green-500", bg: "bg-green-100" };
    case "PAYMENT_RECEIVED":
      return { icon: DollarSign, color: "text-green-600", bg: "bg-green-100" };
    case "PAYOUT_REQUESTED":
    case "PAYOUT_COMPLETED":
      return { icon: DollarSign, color: "text-amber-500", bg: "bg-amber-100" };
    case "STATUS_UPDATED":
      return { icon: Package, color: "text-purple-500", bg: "bg-purple-100" };
    default:
      return { icon: Bell, color: "text-amber-500", bg: "bg-amber-100" };
  }
}

// ============================================================================
// NotificationBell Component
// ============================================================================

interface NotificationBellProps {
  role?: "BUYER" | "ARTISAN" | "ADMIN";
}

export default function NotificationBell({
  role = "ARTISAN",
}: NotificationBellProps) {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [markingRead, setMarkingRead] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    notifications,
    unreadCount,
    markAsRead: storeMarkAsRead,
    markAllAsRead: storeMarkAllAsRead,
  } = useNotificationStore();

  const orderLink = ORDER_LINKS[role] || "/buyer/orders";
  const footerLink = FOOTER_LINKS[role] || FOOTER_LINKS.BUYER;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    // Optimistic update
    storeMarkAsRead(notificationId);

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId }),
      });
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    setMarkingRead(true);
    // Optimistic
    storeMarkAllAsRead();

    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllRead: true }),
      });
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    } finally {
      setMarkingRead(false);
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
        aria-label="Notifications"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 h-4 w-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="fixed top-16 lg:top-auto lg:mt-2 right-4 lg:right-auto w-80 max-w-[calc(100vw-2rem)] bg-white rounded-xl shadow-xl border border-gray-200 z-100 overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                disabled={markingRead}
                className="text-xs text-amber-600 hover:text-amber-700 font-medium flex items-center gap-1"
              >
                {markingRead ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <CheckCheck className="h-3 w-3" />
                )}
                Mark all read
              </button>
            )}
          </div>

          {/* Notification List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <Bell className="h-10 w-10 mx-auto mb-2 text-gray-300" />
                <p className="text-sm">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notification) => {
                const {
                  icon: TypeIcon,
                  color,
                  bg,
                } = getNotificationIcon(notification.type);
                return (
                  <div
                    key={notification._id}
                    className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${
                      !notification.isRead ? "bg-amber-50/50" : ""
                    }`}
                  >
                    <div className="flex gap-3">
                      <div
                        className={`mt-0.5 h-8 w-8 rounded-full ${bg} flex items-center justify-center shrink-0`}
                      >
                        <TypeIcon className={`h-4 w-4 ${color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-gray-900">
                            {notification.title}
                          </p>
                          {!notification.isRead && (
                            <button
                              onClick={() => markAsRead(notification._id)}
                              className="text-gray-400 hover:text-amber-600 shrink-0"
                              title="Mark as read"
                            >
                              <Check className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-0.5">
                          {notification.message}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-xs text-gray-400">
                            {formatDistanceToNow(
                              new Date(notification.createdAt),
                              {
                                addSuffix: true,
                              },
                            )}
                          </span>
                          {notification.orderId && (
                            <Link
                              href={orderLink}
                              onClick={() => {
                                markAsRead(notification._id);
                                setIsOpen(false);
                              }}
                              className="text-xs text-amber-600 hover:text-amber-700 font-medium"
                            >
                              View Order →
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
              <Link
                href={footerLink.href}
                onClick={() => setIsOpen(false)}
                className="text-sm text-amber-600 hover:text-amber-700 font-medium"
              >
                {footerLink.label}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
