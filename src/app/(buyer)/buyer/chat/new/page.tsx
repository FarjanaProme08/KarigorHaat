"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Loader2, MessageCircle, User } from "lucide-react";
import { toast } from "sonner";

interface ArtisanInfo {
  _id: string;
  firstName: string;
  lastName: string;
  displayName?: string;
  avatar?: { url: string };
}

function NewChatContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [artisan, setArtisan] = useState<ArtisanInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const artisanId = searchParams.get("artisan");

  useEffect(() => {
    if (!artisanId) {
      toast.error("No artisan specified");
      router.push("/artisans");
      return;
    }

    // Fetch artisan info
    fetch(`/api/users/${artisanId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          setArtisan({
            _id: data.data._id,
            firstName: data.data.firstName,
            lastName: data.data.lastName,
            displayName: data.data.artisanMetadata?.displayName,
            avatar: data.data.profile?.avatar,
          });
        } else {
          toast.error("Artisan not found");
          router.push("/artisans");
        }
      })
      .catch(() => {
        toast.error("Failed to load artisan");
        router.push("/artisans");
      })
      .finally(() => setLoading(false));
  }, [artisanId, router]);

  useEffect(() => {
    // Auto-create chat thread and redirect
    if (artisan && !creating) {
      setCreating(true);

      fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "GENERAL",
          participantId: artisan._id,
        }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.success && data.data.thread) {
            router.replace(`/buyer/messages?thread=${data.data.thread._id}`);
          } else {
            toast.error(data.error || "Failed to start chat");
            router.push("/buyer/messages");
          }
        })
        .catch(() => {
          toast.error("Failed to start chat");
          router.push("/buyer/messages");
        });
    }
  }, [artisan, creating, router]);

  const artisanName =
    artisan?.displayName ||
    (artisan ? `${artisan.firstName} ${artisan.lastName}` : "Artisan");

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center p-8">
        {loading ? (
          <>
            <Loader2 className="h-12 w-12 animate-spin text-emerald-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading artisan info...</p>
          </>
        ) : (
          <>
            <div className="mb-6">
              <div className="h-20 w-20 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-4">
                {artisan?.avatar?.url ? (
                  <img
                    src={artisan.avatar.url}
                    alt=""
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <User className="h-10 w-10 text-emerald-600" />
                )}
              </div>
              <h2 className="text-xl font-semibold text-gray-900">
                {artisanName}
              </h2>
            </div>
            <div className="flex items-center justify-center gap-2 text-emerald-600">
              <MessageCircle className="h-5 w-5 animate-pulse" />
              <span>Starting conversation...</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function NewChatPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
      }
    >
      <NewChatContent />
    </Suspense>
  );
}
