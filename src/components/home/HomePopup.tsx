"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import type { IContentBlock } from "@/model/ContentBlock";

interface HomePopupProps {
  block: IContentBlock;
}

export default function HomePopup({ block }: HomePopupProps) {
  const [open, setOpen] = useState(false);
  const config = block.config || {};
  const slides = config.slides || [];
  const slide = slides[0]; // Popups usually have one slide main content

  useEffect(() => {
    if (!block.isActive || !slide) return;

    const storageKey = `karigorhaat_popup_${block.identifier}`;
    const frequency = config.frequency || "ONCE_PER_SESSION";

    if (frequency === "ONCE_EVER") {
      const seen = localStorage.getItem(storageKey);
      if (seen) return;
    } else if (frequency === "ONCE_PER_SESSION") {
      const seen = sessionStorage.getItem(storageKey);
      if (seen) return;
    }

    // Delay opening slightly for better UX
    const timer = setTimeout(() => {
      setOpen(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, [block, config, slide]);

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      const storageKey = `karigorhaat_popup_${block.identifier}`;
      const frequency = config.frequency || "ONCE_PER_SESSION";

      if (frequency === "ONCE_EVER") {
        localStorage.setItem(storageKey, "true");
      } else if (frequency === "ONCE_PER_SESSION") {
        sessionStorage.setItem(storageKey, "true");
      }
    }
  };

  if (!slide) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md md:max-w-lg lg:max-w-xl p-0 overflow-hidden bg-background border-border gap-0">
        {/* Close Button Override */}
        <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground z-50 bg-background/50 p-1">
          <X className="h-5 w-5" />
          <span className="sr-only">Close</span>
        </DialogClose>

        <div className="relative aspect-[4/3] w-full">
          {slide.image?.url && (
            <Image
              src={slide.image.url}
              alt={slide.title || "Popup"}
              fill
              className="object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-6 text-white">
            {slide.title && (
              <DialogTitle className="text-2xl font-bold mb-2">
                {slide.title}
              </DialogTitle>
            )}
            {slide.subtitle && (
              <DialogDescription className="text-gray-200 mb-4 text-base">
                {slide.subtitle}
              </DialogDescription>
            )}
            {slide.link && (
              <Link href={slide.link} onClick={() => setOpen(false)}>
                <Button className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2">
                  {slide.buttonText || "Learn More"}
                </Button>
              </Link>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
