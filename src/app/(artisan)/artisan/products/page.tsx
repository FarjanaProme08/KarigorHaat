"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, Package, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import ProductCard from "@/components/artisan/ProductCard";

export default function ArtisanProductsPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        } else if (status === "authenticated") {
            fetchProducts();
        }
    }, [status, statusFilter]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            const params = new URLSearchParams({ my: "true" });
            if (statusFilter !== "ALL") {
                params.append("status", statusFilter);
            }

            const res = await fetch(`/api/products?${params.toString()}`);
            const data = await res.json();

            if (data.success) {
                setProducts(data.data.products);
            }
        } catch (error) {
            console.error("Failed to fetch products:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleProductUpdated = () => {
        fetchProducts();
    };

    const filteredProducts = products.filter((product) =>
        searchTerm
            ? product.title.toLowerCase().includes(searchTerm.toLowerCase())
            : true
    );

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen bg-background p-8">
                <div className="max-w-7xl mx-auto">
                    <p className="text-muted-foreground">Loading products...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">My Products</h1>
                        <p className="text-muted-foreground mt-1">Manage your product listings</p>
                    </div>
                    <Link href="/artisan/products/new">
                        <Button className="bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white rounded-lg shadow-sm">
                            <Plus className="w-4 h-4 md:mr-2" />
                            <span className="hidden md:inline">Add New Product</span>
                        </Button>
                    </Link>
                </div>

                {/* Filters and Search */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="flex flex-col md:flex-row gap-4">
                            {/* Search */}
                            <div className="flex-1 relative">
                                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                                <Input
                                    placeholder="Search products..."
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-10 rounded-lg bg-background border-border"
                                />
                            </div>

                            {/* Status Filter */}
                            <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 scrollbar-hide -mx-2 px-2 md:mx-0 md:px-0">
                                {["ALL", "DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED"].map((s) => (
                                    <Button
                                        key={s}
                                        variant={statusFilter === s ? "default" : "outline"}
                                        onClick={() => setStatusFilter(s)}
                                        size="sm"
                                        className={`whitespace-nowrap ${statusFilter === s ? "bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-500 dark:hover:bg-emerald-600 text-white" : "border-border text-foreground hover:bg-muted"}`}
                                    >
                                        {s}
                                    </Button>
                                ))}
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Products Grid */}
                {filteredProducts.length === 0 ? (
                    <Card>
                        <CardContent className="py-12">
                            <div className="text-center text-muted-foreground">
                                <Package className="w-16 h-16 mx-auto mb-4 text-muted/30" />
                                <p className="text-lg font-medium mb-2">No products found</p>
                                <p className="text-sm">
                                    {searchTerm
                                        ? "Try adjusting your search or filters"
                                        : "Get started by adding your first product"}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredProducts.map((product) => (
                            <ProductCard
                                key={product._id}
                                product={product}
                                onUpdate={handleProductUpdated}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
