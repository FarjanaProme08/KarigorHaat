"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Edit, Archive, Eye, Loader2, Trash2 } from "lucide-react";

interface ProductCardProps {
    product: any;
    onUpdate: () => void;
}

export default function ProductCard({ product, onUpdate }: ProductCardProps) {
    const [loading, setLoading] = useState(false);

    const getStatusBadgeClass = (status: string) => {
        switch (status) {
            case "ACTIVE":
                return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
            case "DRAFT":
                return "bg-muted text-muted-foreground";
            case "INACTIVE":
                return "bg-amber-500/10 text-amber-700 dark:text-amber-400";
            case "ARCHIVED":
                return "bg-red-500/10 text-red-700 dark:text-red-400";
            default:
                return "bg-muted text-muted-foreground";
        }
    };

    const getStockStatus = (stock: number) => {
        if (stock === 0) return { text: "Out of Stock", class: "text-red-600 dark:text-red-400" };
        if (stock <= 5) return { text: "Low Stock", class: "text-amber-600 dark:text-amber-400" };
        return { text: "In Stock", class: "text-emerald-600 dark:text-emerald-400" };
    };

    const handleStatusToggle = async () => {
        setLoading(true);
        try {
            const newStatus = product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
            const res = await fetch(`/api/products/${product._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ status: newStatus }),
            });

            if (res.ok) {
                onUpdate();
            }
        } catch (error) {
            console.error("Failed to update status:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleArchive = async () => {
        const isDraft = product.status === "DRAFT";
        const message = isDraft 
            ? "Are you sure you want to delete this draft? This action cannot be undone." 
            : "Are you sure you want to archive this product?";
            
        if (!confirm(message)) return;

        setLoading(true);
        try {
            const res = await fetch(`/api/products/${product._id}`, {
                method: "DELETE",
            });

            if (res.ok) {
                onUpdate();
            }
        } catch (error) {
            console.error(`Failed to ${isDraft ? 'delete' : 'archive'} product:`, error);
        } finally {
            setLoading(false);
        }
    };

    const stockStatus = getStockStatus(product.stockQuantity);
    const coverImage = product.images?.[0];

    return (
        <Card className="overflow-hidden">
            {/* Product Image */}
            <div className="relative h-48 bg-muted">
                {coverImage ? (
                    <Image
                        src={coverImage.thumbnailUrl || coverImage.url}
                        alt={product.title}
                        fill
                        className="object-cover"
                        unoptimized
                    />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground/50">
                        No Image
                    </div>
                )}
                {/* Status Badge */}
                <div className="absolute top-2 right-2">
                    <span className={`text-xs font-medium px-2 py-1 rounded-md ${getStatusBadgeClass(product.status)}`}>
                        {product.status}
                    </span>
                </div>
            </div>

            <CardContent className="pt-4">
                {/* Title & Category */}
                <h3 className="font-semibold text-foreground mb-1 line-clamp-2">{product.title}</h3>
                <p className="text-sm text-muted-foreground mb-3">{product.category}</p>

                {/* Price & Stock */}
                <div className="flex justify-between items-center mb-3">
                    <div>
                        <p className="text-lg font-bold text-foreground">
                            {product.price.currency === "BDT" ? "৳" : "$"}
                            {product.price.amount.toLocaleString()}
                        </p>
                    </div>
                    <div className="text-sm">
                        <p className={`font-medium ${stockStatus.class}`}>{stockStatus.text}</p>
                        <p className="text-muted-foreground text-xs">{product.stockQuantity} units</p>
                    </div>
                </div>

                {/* Location */}
                <p className="text-sm text-muted-foreground">
                    📍 {product.location.city ? `${product.location.city}, ` : ""}
                    {product.location.district}
                </p>
            </CardContent>

            <CardFooter className="grid grid-cols-2 sm:flex gap-2 border-t pt-4">
                <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-lg"
                    asChild
                >
                    <Link href={`/products/${product._id}`}>
                        <Eye className="w-4 h-4 mr-1" />
                        View
                    </Link>
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-lg"
                    onClick={handleStatusToggle}
                    disabled={loading}
                >
                    {loading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                    ) : product.status === "ACTIVE" ? (
                        "Deactivate"
                    ) : (
                        "Activate"
                    )}
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-lg"
                    asChild
                >
                    <Link href={`/artisan/products/${product._id}/edit`}>
                        <Edit className="w-4 h-4 mr-1" />
                        Edit
                    </Link>
                </Button>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleArchive}
                    disabled={loading}
                    className={`rounded-lg ${product.status === "DRAFT" ? "text-red-500 hover:text-red-600 hover:bg-red-50 shadow-sm transition-colors border-red-100" : ""}`}
                >
                    {product.status === "DRAFT" ? (
                        <Trash2 className="w-4 h-4" />
                    ) : (
                        <Archive className="w-4 h-4" />
                    )}
                </Button>
            </CardFooter>
        </Card>
    );
}
