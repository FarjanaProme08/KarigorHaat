// components/portfolio/ReviewForm.tsx
"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession } from "next-auth/react";

interface ReviewFormProps {
    artisanId: string;
    onSuccess: () => void;
    onCancel: () => void;
}

export default function ReviewForm({
    artisanId,
    onSuccess,
    onCancel,
}: ReviewFormProps) {
    const { data: session } = useSession();
    const [rating, setRating] = useState(5);
    const [hoveredRating, setHoveredRating] = useState(0);
    const [titleEn, setTitleEn] = useState("");
    const [titleBn, setTitleBn] = useState("");
    const [commentEn, setCommentEn] = useState("");
    const [commentBn, setCommentBn] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    if (!session) {
        return (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-6 text-center">
                <p className="text-amber-700 dark:text-amber-400 mb-4">
                    Please login to write a review
                </p>
                <Button onClick={() => window.location.href = "/auth/login"} className="bg-amber-600 hover:bg-amber-700 text-white">
                    Login
                </Button>
            </div>
        );
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!commentEn && !commentBn) {
            setError("Please write a review in at least one language");
            return;
        }

        if (commentEn && commentEn.length < 10) {
            setError("English review must be at least 10 characters");
            return;
        }

        if (commentBn && commentBn.length > 0 && commentBn.length < 10) {
            setError("Bengali review must be at least 10 characters if provided");
            return;
        }

        setSubmitting(true);

        try {
            const res = await fetch("/api/reviews", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    subjectId: artisanId,
                    subjectType: "ARTISAN",
                    rating,
                    title: {
                        en: titleEn || undefined,
                        bn: titleBn || undefined,
                    },
                    comment: {
                        en: commentEn || undefined,
                        bn: commentBn || undefined,
                    },
                }),
            });

            const data = await res.json();

            if (res.ok) {
                onSuccess();
            } else {
                setError(data.error || "Failed to submit review");
            }
        } catch (err) {
            setError("An error occurred. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-card border border-border rounded-lg p-6 shadow-sm"
        >
            <h3 className="text-xl font-semibold text-foreground mb-4">
                Write Your Review
            </h3>

            {error && (
                <div className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 px-4 py-3 rounded mb-4">
                    {error}
                </div>
            )}

            {/* Rating */}
            <div className="mb-6">
                <Label className="text-sm font-medium text-foreground mb-2 block">
                    Rating
                </Label>
                <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setRating(star)}
                            onMouseEnter={() => setHoveredRating(star)}
                            onMouseLeave={() => setHoveredRating(0)}
                            className="transition-transform hover:scale-110"
                        >
                            <Star
                                className={`w-8 h-8 ${star <= (hoveredRating || rating)
                                        ? "fill-yellow-400 text-yellow-400"
                                        : "text-muted-foreground/20"
                                    }`}
                            />
                        </button>
                    ))}
                </div>
            </div>

            {/* Bilingual Input */}
            <Tabs defaultValue="en" className="mb-4">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="en">English</TabsTrigger>
                    <TabsTrigger value="bn">বাংলা (Optional)</TabsTrigger>
                </TabsList>

                <TabsContent value="en" className="space-y-4 mt-4">
                    <div>
                        <Label htmlFor="title-en" className="text-foreground">Title (Optional)</Label>
                        <Input
                            id="title-en"
                            placeholder="Sum up your experience"
                            value={titleEn}
                            onChange={(e) => setTitleEn(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    <div>
                        <Label htmlFor="comment-en" className="text-foreground">
                            Review <span className="text-red-500">*</span>
                        </Label>
                        <Textarea
                            id="comment-en"
                            placeholder="Share your experience working with this artisan..."
                            value={commentEn}
                            onChange={(e) => setCommentEn(e.target.value)}
                            rows={6}
                            required
                            minLength={10}
                        />
                        <p className="text-sm text-muted-foreground mt-1">
                            Minimum 10 characters ({commentEn.length}/10)
                        </p>
                    </div>
                </TabsContent>

                <TabsContent value="bn" className="space-y-4 mt-4">
                    <div>
                        <Label htmlFor="title-bn" className="text-foreground">শিরোনাম (ঐচ্ছিক)</Label>
                        <Input
                            id="title-bn"
                            placeholder="আপনার অভিজ্ঞতা সংক্ষেপে লিখুন"
                            value={titleBn}
                            onChange={(e) => setTitleBn(e.target.value)}
                            maxLength={100}
                        />
                    </div>

                    <div>
                        <Label htmlFor="comment-bn" className="text-foreground">পর্যালোচনা</Label>
                        <Textarea
                            id="comment-bn"
                            placeholder="এই কারিগরের সাথে আপনার অভিজ্ঞতা শেয়ার করুন..."
                            value={commentBn}
                            onChange={(e) => setCommentBn(e.target.value)}
                            rows={6}
                        />
                    </div>
                </TabsContent>
            </Tabs>

            {/* Actions */}
            <div className="flex gap-3 justify-end">
                <Button type="button" variant="outline" onClick={onCancel}>
                    Cancel
                </Button>
                <Button type="submit" disabled={submitting}>
                    {submitting ? "Submitting..." : "Submit Review"}
                </Button>
            </div>
        </form>
    );
}