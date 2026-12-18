"use client";

import { useEffect, useRef } from "react";
import { useTracking } from "@/hooks/useTracking";

interface ArtisanViewTrackerProps {
    artisanId: string;
    artisanName: string;
}

/**
 * Invisible client component that fires a VIEW_ARTISAN tracking event
 * on mount. Drop it into any server-rendered artisan page.
 */
export default function ArtisanViewTracker({
    artisanId,
    artisanName,
}: ArtisanViewTrackerProps) {
    const { trackEvent } = useTracking();
    const tracked = useRef(false);

    useEffect(() => {
        if (tracked.current) return;
        tracked.current = true;

        trackEvent({
            actionType: "VIEW_ARTISAN",
            targetId: artisanId,
            metadata: { artisanName },
        });
    }, [artisanId, artisanName, trackEvent]);

    return null;
}
