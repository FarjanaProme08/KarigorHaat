"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import ArtisanSidebar from "@/components/navigation/ArtisanSidebar";
import ArtisanHeader from "@/components/navigation/ArtisanHeader";

export default function ArtisanLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isMessagesPage = pathname?.startsWith("/artisan/messages");
  const isCustomOrderDetailPage = /^\/artisan\/custom-orders\/[a-f\d]{24}$/i.test(pathname || "");
  const isFocusMode = isMessagesPage || isCustomOrderDetailPage;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <ArtisanSidebar 
        isOpen={isSidebarOpen} 
        onClose={() => setIsSidebarOpen(false)} 
        isHidden={isFocusMode && !isSidebarOpen}
      />
      
      <ArtisanHeader 
        onOpenSidebar={() => setIsSidebarOpen(true)} 
        isFocusMode={isFocusMode}
      />

      <main className={`min-h-screen pt-16 transition-all duration-300 ${isFocusMode ? "lg:pl-0" : "lg:pl-72"}`}>
        {isFocusMode ? (
          <div className="h-[calc(100vh-4rem)] overflow-hidden">
            {children}
          </div>
        ) : (
          <div className="p-4 md:p-6 lg:p-10 max-w-[1600px] mx-auto">
            {children}
          </div>
        )}
      </main>
    </div>
  );
}
