"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import EditProductForm from "@/components/artisan/EditProductForm";

export default function EditProductPage() {
    const params = useParams();
    const router = useRouter();
    const { data: session, status } = useSession();
    const [product, setProduct] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        } else if (status === "authenticated" && params.productId) {
            fetchProduct();
        }
    }, [status, params.productId]);

    const fetchProduct = async () => {
        try {
            setLoading(true);
            const res = await fetch(`/api/products/${params.productId}`);
            const data = await res.json();

            if (res.ok && data.success) {
                setProduct(data.data);
            } else {
                alert("Product not found or you don't have permission to edit it");
                router.push("/artisan/products");
            }
        } catch (error) {
            console.error("Failed to fetch product:", error);
            alert("Failed to load product");
            router.push("/artisan/products");
        } finally {
            setLoading(false);
        }
    };

    const handleSuccess = () => {
        router.push("/artisan/products");
    };

    const handleCancel = () => {
        router.push("/artisan/products");
    };

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen bg-background p-8">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                        <span className="ml-3 text-muted-foreground">Loading product...</span>
                    </div>
                </div>
            </div>
        );
    }

    if (!product) {
        return null;
    }

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        onClick={() => router.back()}
                        className="rounded-lg border-border"
                    >
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Edit Product</h1>
                        <p className="text-muted-foreground mt-1">Update your product details</p>
                    </div>
                </div>

                {/* Edit Form */}
                <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border/30">
                        <CardTitle className="text-foreground">{product.title}</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <EditProductForm
                            product={product}
                            onSuccess={handleSuccess}
                            onCancel={handleCancel}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
