"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import DesignUploader from "@/components/custom-orders/DesignUploader";
import {
  ArrowLeft,
  Lock,
  Star,
  Clock,
  CheckCircle2,
  Upload,
  FileText,
  ListChecks,
  MessageSquare,
  Sparkles,
  ChevronRight,
  ImageIcon,
  Info,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface UploadedFile {
  url: string;
  publicId: string;
  originalFilename: string;
}

interface GigRequirement {
  question: string;
  type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
  required: boolean;
  options?: string[];
}

interface GigData {
  _id: string;
  title: string;
  description: string;
  images: { url: string; alt?: string }[];
  priceRange: {
    min: { amount: number; currency: string };
    max: { amount: number; currency: string };
  };
  deliveryDays: number;
  requirements: GigRequirement[];
  artisan: {
    _id: string;
    firstName: string;
    lastName: string;
    profile?: { avatar?: { url: string } };
    artisanMetadata?: {
      displayName?: string;
      averageRating?: number;
    };
  };
  category?: { name: string };
  completedOrders: number;
  reviewCount: number;
  averageRating: number;
}

interface RequirementAnswer {
  question: string;
  type: "TEXT" | "FILE" | "MULTIPLE_CHOICE";
  answer?: string;
  files?: UploadedFile[];
  required: boolean;
}

/* ------------------------------------------------------------------ */
/*  Sub-components                                                     */
/* ------------------------------------------------------------------ */

function GigInfoCard({ gig }: { gig: GigData }) {
  const artisanName =
    gig.artisan?.artisanMetadata?.displayName ||
    `${gig.artisan?.firstName || ""} ${gig.artisan?.lastName || ""}`.trim();

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Gig Image + Info */}
      <div className="flex gap-4 p-5">
        {gig.images?.[0] && (
          <div className="relative w-28 h-20 rounded-xl overflow-hidden border border-gray-100 flex-shrink-0">
            <Image
              src={gig.images[0].url}
              alt={gig.title}
              fill
              className="object-cover"
              unoptimized
            />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-gray-900 text-sm leading-tight line-clamp-2">
            {gig.title}
          </h3>
          <div className="flex items-center gap-2 mt-2">
            <div className="relative w-6 h-6 rounded-full overflow-hidden bg-indigo-100 flex-shrink-0">
              {gig.artisan?.profile?.avatar?.url ? (
                <Image
                  src={gig.artisan.profile.avatar.url}
                  alt={artisanName}
                  fill
                  className="object-cover"
                  unoptimized
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-indigo-700 text-xs font-bold">
                  {artisanName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <span className="text-sm text-gray-600 truncate">{artisanName}</span>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="flex items-center divide-x divide-gray-100 bg-gray-50 px-5 py-3 text-xs">
        <div className="flex items-center gap-1 pr-4">
          <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
          <span className="font-semibold text-gray-700">
            {gig.averageRating?.toFixed(1) || "New"}
          </span>
          {gig.reviewCount > 0 && (
            <span className="text-gray-400">({gig.reviewCount})</span>
          )}
        </div>
        <div className="flex items-center gap-1 px-4 text-gray-600">
          <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500" />
          <span>{gig.completedOrders || 0} orders</span>
        </div>
        <div className="flex items-center gap-1 pl-4 text-gray-600">
          <Clock className="h-3.5 w-3.5 text-blue-500" />
          <span>{gig.deliveryDays} day delivery</span>
        </div>
      </div>
    </div>
  );
}

function RequirementField({
  requirement,
  index,
  value,
  fileValue,
  onChange,
  onFileChange,
}: {
  requirement: GigRequirement;
  index: number;
  value: string;
  fileValue: UploadedFile[];
  onChange: (val: string) => void;
  onFileChange: (files: UploadedFile[]) => void;
}) {
  const typeIcon = {
    TEXT: <FileText className="h-4 w-4 text-blue-500" />,
    FILE: <Upload className="h-4 w-4 text-purple-500" />,
    MULTIPLE_CHOICE: <ListChecks className="h-4 w-4 text-indigo-500" />,
  };

  const typeLabel = {
    TEXT: "Text Response",
    FILE: "File Upload",
    MULTIPLE_CHOICE: "Choose One",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:border-indigo-200 transition-colors">
      {/* Question Header */}
      <div className="flex items-start gap-3 mb-3">
        <span className="flex items-center justify-center w-7 h-7 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex-shrink-0 mt-0.5">
          {index + 1}
        </span>
        <div className="flex-1">
          <h4 className="font-medium text-gray-900 text-sm leading-snug">
            {requirement.question}
            {requirement.required && (
              <span className="text-red-500 ml-1">*</span>
            )}
          </h4>
          <div className="flex items-center gap-1.5 mt-1">
            {typeIcon[requirement.type]}
            <span className="text-xs text-gray-400">{typeLabel[requirement.type]}</span>
          </div>
        </div>
      </div>

      {/* Input based on type */}
      {requirement.type === "TEXT" && (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
          placeholder="Type your answer here..."
        />
      )}

      {requirement.type === "FILE" && (
        <DesignUploader
          maxFiles={3}
          onFilesChange={onFileChange}
          initialFiles={fileValue}
        />
      )}

      {requirement.type === "MULTIPLE_CHOICE" && requirement.options && (
        <div className="space-y-2">
          {requirement.options.map((option, optIdx) => (
            <label
              key={optIdx}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all ${
                value === option
                  ? "border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500"
                  : "border-gray-200 bg-gray-50 hover:border-gray-300"
              }`}
            >
              <input
                type="radio"
                name={`requirement-${index}`}
                value={option}
                checked={value === option}
                onChange={() => onChange(option)}
                className="w-4 h-4 text-indigo-600 focus:ring-indigo-500 border-gray-300"
              />
              <span className="text-sm text-black">{option}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main Form                                                          */
/* ------------------------------------------------------------------ */

function CreateCustomOrderForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const artisanId = searchParams.get("artisanId");
  const productId = searchParams.get("productId");
  const gigId = searchParams.get("gigId");
  const budgetParam = searchParams.get("budget");

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Gig data
  const [gig, setGig] = useState<GigData | null>(null);
  const [gigLoading, setGigLoading] = useState(!!gigId);

  // Generic form state (non-gig mode)
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [categories, setCategories] = useState<{ _id: string; name: string }[]>([]);
  const [description, setDescription] = useState("");
  const [designFiles, setDesignFiles] = useState<UploadedFile[]>([]);
  const [budgetMin, setBudgetMin] = useState(budgetParam || "");
  const [budgetMax, setBudgetMax] = useState(budgetParam || "");
  const [desiredDeliveryDate, setDesiredDeliveryDate] = useState("");

  // Gig requirement answers
  const [requirementAnswers, setRequirementAnswers] = useState<RequirementAnswer[]>([]);

  // Additional notes (for gig mode)
  const [additionalNotes, setAdditionalNotes] = useState("");

  // Determine mode
  const isGigMode = !!gigId;
  const isProductMode = !!productId && !gigId;
  const isDirectMode = !gigId && !productId;

  // Fetch gig data
  useEffect(() => {
    if (!gigId) return;
    setGigLoading(true);

    (async () => {
      try {
        const res = await fetch(`/api/gigs/${gigId}`);
        const data = await res.json();
        if (data.gig) {
          const fetchedGig: GigData = data.gig;
          setGig(fetchedGig);

          // Initialize requirement answers
          if (fetchedGig.requirements?.length > 0) {
            setRequirementAnswers(
              fetchedGig.requirements.map((req) => ({
                question: req.question,
                type: req.type,
                answer: "",
                files: [],
                required: req.required,
              }))
            );
          }

          // Pre-fill budget from gig price range
          if (fetchedGig.priceRange?.min?.amount) {
            setBudgetMin(fetchedGig.priceRange.min.amount.toString());
          }
          if (fetchedGig.priceRange?.max?.amount) {
            setBudgetMax(fetchedGig.priceRange.max.amount.toString());
          }

          // Set category
          if (fetchedGig.category?.name) {
            setCategory(fetchedGig.category.name);
          }
        }
      } catch (err) {
        console.error("Failed to fetch gig:", err);
        setError("Failed to load gig details.");
      } finally {
        setGigLoading(false);
      }
    })();
  }, [gigId]);

  // Fetch product data for pre-fill
  useEffect(() => {
    if (!productId || gigId) return;

    (async () => {
      try {
        const res = await fetch(`/api/products/${productId}`);
        const data = await res.json();
        if (data.success && data.data) {
          const product = data.data;
          setTitle(`Custom order inspired by: ${product.title}`);
          if (product.category?.name) setCategory(product.category.name);
          else if (product.category) setCategory(product.category);
          setDescription(
            `I am interested in a custom version of your product "${product.title}".\n\nSpecific customizations I'm looking for:\n- `
          );
          if (product.images?.[0]) {
            setDesignFiles([
              {
                url: product.images[0].url,
                publicId: product.images[0].publicId || "",
                originalFilename: "Reference Product Image",
              },
            ]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch product:", err);
      }
    })();
  }, [productId, gigId]);

  // Fetch categories for non-gig mode
  useEffect(() => {
    if (isGigMode) return;
    (async () => {
      try {
        const res = await fetch("/api/categories?type=PRODUCT");
        const data = await res.json();
        if (data.categories) setCategories(data.categories);
      } catch (err) {
        console.error("Failed to fetch categories:", err);
      }
    })();
  }, [isGigMode]);

  // Update requirement answer
  const updateAnswer = (index: number, answer: string) => {
    setRequirementAnswers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], answer };
      return next;
    });
  };

  const updateAnswerFiles = (index: number, files: UploadedFile[]) => {
    setRequirementAnswers((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], files };
      return next;
    });
  };

  // Validation
  const isFormValid = () => {
    if (isGigMode) {
      // Check required requirement answers
      for (const ans of requirementAnswers) {
        if (!ans.required) continue;
        if (ans.type === "FILE" && (!ans.files || ans.files.length === 0)) return false;
        if (ans.type !== "FILE" && (!ans.answer || ans.answer.trim().length === 0)) return false;
      }
      return true;
    }
    // Non-gig mode
    return (
      title.trim().length > 0 &&
      description.trim().length >= 50 &&
      (designFiles.length > 0 || description.trim().length >= 100)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isFormValid()) {
      setError(
        isGigMode
          ? "Please fill all required fields marked with *."
          : "Please fill all required fields. Requirements must be at least 50 characters, or 100 characters if no images are uploaded."
      );
      return;
    }

    const effectiveArtisanId = artisanId || (gig?.artisan?._id);
    if (!effectiveArtisanId) {
      setError("No artisan selected. Please go back and select an artisan.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const orderTitle = isGigMode
        ? `Custom order for: ${gig?.title}`
        : title;

      const orderDescription = isGigMode
        ? (additionalNotes || `Custom order based on gig: ${gig?.title}`)
        : description;

      const sourceType = isGigMode ? "GIG" : isProductMode ? "PRODUCT" : "DIRECT";

      // Build gig requirement answers for API
      const gigReqAnswers = isGigMode
        ? requirementAnswers.map((ans) => ({
            question: ans.question,
            type: ans.type,
            answer: ans.answer || undefined,
            files:
              ans.type === "FILE" && ans.files?.length
                ? ans.files.map((f) => ({
                    url: f.url,
                    filename: f.originalFilename,
                  }))
                : undefined,
            required: ans.required,
          }))
        : undefined;

      const response = await fetch("/api/custom-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: orderTitle,
          description: orderDescription,
          referenceCategory: category || undefined,
          referenceProductId: productId || undefined,
          referenceGigId: gigId || undefined,
          sourceType,
          gigRequirementAnswers: gigReqAnswers,
          customization: {
            textDescription: orderDescription,
            designFiles: designFiles.map((f) => ({
              url: f.url,
              publicId: f.publicId,
              filename: f.originalFilename,
            })),
          },
          budgetMin: budgetMin
            ? { amount: parseFloat(budgetMin), currency: "BDT" }
            : undefined,
          budgetMax: budgetMax
            ? { amount: parseFloat(budgetMax), currency: "BDT" }
            : undefined,
          desiredDeliveryAt: desiredDeliveryDate || undefined,
          targetArtisanIds: [effectiveArtisanId],
          isBroadcast: false,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to create custom order");
      }

      const data = await response.json();
      if (data.customOrder?._id) {
        router.push(`/buyer/custom-orders/${data.customOrder._id}`);
      } else {
        router.push("/buyer/custom-orders");
      }
    } catch (err: any) {
      setError(err.message || "Failed to create custom order");
    } finally {
      setSubmitting(false);
    }
  };

  // Loading state
  if (gigLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex items-center justify-center">
        <div className="text-center">
          <div className="relative inline-flex">
            <div className="w-16 h-16 rounded-full border-4 border-indigo-100 animate-pulse" />
            <Sparkles className="h-6 w-6 text-indigo-600 absolute inset-0 m-auto animate-spin" />
          </div>
          <p className="text-gray-500 mt-4 text-sm">Loading gig details...</p>
        </div>
      </div>
    );
  }

  /* ====== GIG MODE ====== */
  if (isGigMode && gig) {
    const artisanName =
      gig.artisan?.artisanMetadata?.displayName ||
      `${gig.artisan?.firstName || ""} ${gig.artisan?.lastName || ""}`.trim();

    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30">
        {/* Header */}
        <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <Link
              href={`/gigs/${gigId}`}
              className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Gig
            </Link>
            <div className="flex items-center gap-2 text-xs text-gray-400">
              <span>Custom Order</span>
              <ChevronRight className="h-3 w-3" />
              <span className="text-indigo-600 font-medium">Fill Requirements</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Section 1: Gig Info */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">1</span>
                <h2 className="text-lg font-semibold text-gray-900">Selected Service</h2>
              </div>
              <GigInfoCard gig={gig} />
            </section>

            {/* Section 2: Requirements */}
            {gig.requirements && gig.requirements.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-1">
                  <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">2</span>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Requirements
                  </h2>
                </div>
                <p className="text-sm text-gray-500 mb-4 ml-8">
                  The artisan needs the following information to get started. Please fill out all required fields.
                </p>
                <div className="space-y-4">
                  {gig.requirements.map((req, idx) => (
                    <RequirementField
                      key={idx}
                      requirement={req}
                      index={idx}
                      value={requirementAnswers[idx]?.answer || ""}
                      fileValue={requirementAnswers[idx]?.files || []}
                      onChange={(val) => updateAnswer(idx, val)}
                      onFileChange={(files) => updateAnswerFiles(idx, files)}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Section 3: Budget & Delivery (locked from gig) */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">
                  {gig.requirements?.length > 0 ? 3 : 2}
                </span>
                <h2 className="text-lg font-semibold text-gray-900">
                  Budget & Delivery
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Budget Card */}
                <div className="bg-indigo-50/60 border border-indigo-200 rounded-xl p-5 relative">
                  <div className="absolute top-3 right-3">
                    <Lock className="h-4 w-4 text-indigo-400" />
                  </div>
                  <p className="text-xs font-medium text-indigo-600 uppercase tracking-wider mb-1">
                    Price Range
                  </p>
                  <p className="text-2xl font-bold text-indigo-700">
                    ৳{Number(budgetMin).toLocaleString()}
                    {budgetMax && budgetMax !== budgetMin && (
                      <span> - ৳{Number(budgetMax).toLocaleString()}</span>
                    )}
                  </p>
                  <p className="text-xs text-indigo-500 mt-1">
                    Based on gig pricing
                  </p>
                </div>

                {/* Delivery Card */}
                <div className="bg-blue-50/60 border border-blue-200 rounded-xl p-5 relative">
                  <div className="absolute top-3 right-3">
                    <Lock className="h-4 w-4 text-blue-400" />
                  </div>
                  <p className="text-xs font-medium text-blue-600 uppercase tracking-wider mb-1">
                    Estimated Delivery
                  </p>
                  <p className="text-2xl font-bold text-blue-700">
                    {gig.deliveryDays} days
                  </p>
                  <p className="text-xs text-blue-500 mt-1">
                    Final timeline set by artisan
                  </p>
                </div>
              </div>
            </section>

            {/* Section 4: Additional Notes & Design References */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">
                  {gig.requirements?.length > 0 ? 4 : 3}
                </span>
                <h2 className="text-lg font-semibold text-gray-900">
                  Additional Details
                  <span className="text-gray-400 text-sm font-normal ml-2">(Optional)</span>
                </h2>
              </div>

              <div className="space-y-4">
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <MessageSquare className="h-4 w-4 inline mr-1.5 text-gray-400" />
                    Additional Notes
                  </label>
                  <textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                    placeholder="Any additional information for the artisan..."
                  />
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <ImageIcon className="h-4 w-4 inline mr-1.5 text-gray-400" />
                    Extra Design References
                  </label>
                  <DesignUploader
                    maxFiles={5}
                    onFilesChange={setDesignFiles}
                    initialFiles={designFiles}
                  />
                </div>
              </div>
            </section>

            {/* Info Banner */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
              <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-700">
                <p className="font-medium mb-1">What happens next?</p>
                <p className="text-blue-600">
                  After submitting, a chat thread will be created with the artisan. You can negotiate details, share more references, and finalize the order through chat.
                </p>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
                {error}
              </div>
            )}

            {/* Submit */}
            <div className="flex items-center justify-end gap-4 pt-2 pb-6">
              <Link
                href={`/gigs/${gigId}`}
                className="px-6 py-2.5 text-gray-600 hover:text-gray-900 font-medium transition-colors text-sm"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting || !isFormValid()}
                className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-orange-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl text-sm"
              >
                {submitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Creating Order...
                  </span>
                ) : (
                  "Submit & Start Chat"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  /* ====== DIRECT / PRODUCT MODE ====== */
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-10">
        <div className="container mx-auto px-4 py-3">
          <Link
            href="/artisans"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors text-sm font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Artisans
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Create Custom Order
          </h1>
          <p className="text-gray-500">
            Share your requirements and let the artisan craft something unique for you.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Basic Info */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">1</span>
              <h2 className="text-lg font-semibold text-gray-900">Basic Information</h2>
            </div>

            <div className="space-y-4">
              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                  Order Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                  placeholder="e.g., Custom Handwoven Wall Tapestry"
                  required
                />
              </div>

              {/* Category */}
              <div>
                <label htmlFor="category" className="block text-sm font-medium text-gray-700 mb-1">
                  Category <span className="text-gray-400">(Optional)</span>
                </label>
                <select
                  id="category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                >
                  <option value="">Select a category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                  <option value="Other">Other</option>
                </select>
              </div>

              {/* Requirements */}
              <div>
                <label htmlFor="requirements" className="block text-sm font-medium text-gray-700 mb-1">
                  Detailed Requirements <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="requirements"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                  placeholder="Describe exactly what you need: size, colors, patterns, materials, intended use, etc. (minimum 50 characters)"
                  required
                />
                <p className="text-xs text-gray-400 mt-1">
                  {description.length} characters (minimum 50 required)
                </p>
              </div>
            </div>
          </section>

          {/* Section 2: Design References */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-1">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">2</span>
              <h2 className="text-lg font-semibold text-gray-900">
                Design References
              </h2>
            </div>
            <p className="text-sm text-gray-500 mb-4 ml-8">
              Upload images that show what you have in mind
            </p>
            <DesignUploader
              maxFiles={5}
              onFilesChange={setDesignFiles}
              initialFiles={designFiles}
            />
          </section>

          {/* Section 3: Budget & Timeline */}
          <section className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-bold">3</span>
              <h2 className="text-lg font-semibold text-gray-900">Budget & Timeline</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Budget Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Budget Range <span className="text-gray-400">(Optional)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={budgetMin}
                    onChange={(e) => setBudgetMin(e.target.value)}
                    min="0"
                    step="100"
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                    placeholder="Min (৳)"
                  />
                  <span className="text-gray-400">—</span>
                  <input
                    type="number"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(e.target.value)}
                    min="0"
                    step="100"
                    className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white placeholder:text-gray-500"
                    placeholder="Max (৳)"
                  />
                </div>
              </div>

              {/* Desired Delivery Date */}
              <div>
                <label htmlFor="delivery-date" className="block text-sm font-medium text-gray-700 mb-1">
                  Desired Delivery Date <span className="text-gray-400">(Optional)</span>
                </label>
                <input
                  type="date"
                  id="delivery-date"
                  value={desiredDeliveryDate}
                  onChange={(e) => setDesiredDeliveryDate(e.target.value)}
                  min={new Date().toISOString().split("T")[0]}
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-sm text-black focus:text-black bg-gray-50 focus:bg-white scheme-light"
                />
              </div>
            </div>
          </section>

          {/* Info Banner */}
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
            <Info className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-blue-700">
              <p className="font-medium mb-1">What happens next?</p>
              <p className="text-blue-600">
                After submitting, a chat thread will be created with the artisan. You can negotiate details, share more references, and finalize the order through chat.
              </p>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl text-sm">
              {error}
            </div>
          )}

          {/* Submit */}
          <div className="flex items-center justify-end gap-4 pt-2 pb-6">
            <Link
              href="/artisans"
              className="px-6 py-2.5 text-gray-600 hover:text-gray-900 font-medium transition-colors text-sm"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting || !isFormValid()}
              className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-orange-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-orange-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg hover:shadow-xl text-sm"
            >
              {submitting ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Creating Order...
                </span>
              ) : (
                "Submit Custom Order"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Page Export                                                         */
/* ------------------------------------------------------------------ */

export default function CreateCustomOrderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gradient-to-br from-gray-50 to-indigo-50/30 flex items-center justify-center">
          <div className="text-center">
            <div className="w-16 h-16 rounded-full border-4 border-indigo-100 animate-pulse mx-auto" />
            <p className="text-gray-500 mt-4 text-sm">Loading...</p>
          </div>
        </div>
      }
    >
      <CreateCustomOrderForm />
    </Suspense>
  );
}
