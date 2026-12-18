"use client";

import { useCallback } from "react";

type TrackActionType =
  | "SEARCH"
  | "VIEW_PRODUCT"
  | "VIEW_CATEGORY"
  | "VIEW_ARTISAN";

interface TrackEventProps {
  actionType: TrackActionType;
  targetId?: string;
  metadata?: Record<string, string | number | boolean>;
}

export function useTracking() {
  const trackEvent = useCallback(
    async ({ actionType, targetId, metadata }: TrackEventProps) => {
      try {
        // Send asynchronously without blocking the main UI thread
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // Important: Keepalive true ensures the request finishes even if the user navigates away quickly
          keepalive: true,
          body: JSON.stringify({
            actionType,
            targetId,
            metadata,
          }),
        }).catch((err) => {
          // Silently fail so analytical errors don't bother the user
          console.error("Tracking API failed silently", err);
        });
      } catch (error) {
        console.error("Tracking error", error);
      }
    },
    [],
  );

  return { trackEvent };
}
