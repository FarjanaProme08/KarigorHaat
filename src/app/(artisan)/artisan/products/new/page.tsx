"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import AddProductForm from "@/components/artisan/AddProductForm";

export default function NewProductPage() {
    const { status } = useSession();
    const router = useRouter();

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        }
    }, [status, router]);

    const handleSuccess = () => {
        router.push("/artisan/products");
    };

    const handleCancel = () => {
        router.push("/artisan/products");
    };

    if (status === "loading") {
        return (
            <div className="min-h-screen bg-background p-8">
                <div className="max-w-4xl mx-auto">
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                        <span className="ml-3 text-muted-foreground">Loading...</span>
                    </div>
                </div>
            </div>
        );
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
                        <h1 className="text-3xl font-bold text-foreground">Add New Product</h1>
                        <p className="text-muted-foreground mt-1">Create a new product listing</p>
                    </div>
                </div>

                {/* Add Product Form */}
                <Card className="border-border bg-card">
                    <CardHeader className="border-b border-border/30">
                        <CardTitle className="text-foreground">Product Details</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <AddProductForm
                            onSuccess={handleSuccess}
                            onCancel={handleCancel}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
