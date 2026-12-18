"use client";

import { usePathname } from "next/navigation";
import PublicNavbar from "@/components/navigation/PublicNavbar";

export default function BuyerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isMessagesPage = pathname?.startsWith("/buyer/messages");
  const isCustomOrderDetailPage = /^\/buyer\/custom-orders\/[a-f\d]{24}$/i.test(pathname || "");
  const isFocusMode = isMessagesPage || isCustomOrderDetailPage;

  return (
    <div className="min-h-screen bg-background">
      <PublicNavbar />
      <main className="pt-16 min-h-screen">
        {isFocusMode ? (
          <div className="h-[calc(100vh-4rem)] overflow-hidden">
            {children}
          </div>
        ) : (
          <div className="p-4 md:p-6 lg:p-8">{children}</div>
        )}
      </main>
    </div>
  );
}
