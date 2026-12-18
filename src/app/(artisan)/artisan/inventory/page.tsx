"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, TrendingUp, AlertCircle, Loader2 } from "lucide-react";
import InventoryTable from "@/components/artisan/InventoryTable";

export default function InventoryPage() {
    const { data: session, status } = useSession();
    const router = useRouter();
    const [products, setProducts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState({
        totalProducts: 0,
        inStock: 0,
        lowStock: 0,
        outOfStock: 0,
        totalValue: 0,
    });

    useEffect(() => {
        if (status === "unauthenticated") {
            router.push("/login");
        } else if (status === "authenticated") {
            fetchInventoryData();
        }
    }, [status]);

    const fetchInventoryData = async () => {
        try {
            setLoading(true);
            const res = await fetch("/api/products?my=true");
            const data = await res.json();

            if (data.success) {
                const productList = data.data.products;
                setProducts(productList);
                calculateStats(productList);
            }
        } catch (error) {
            console.error("Failed to fetch inventory:", error);
        } finally {
            setLoading(false);
        }
    };

    const calculateStats = (productList: any[]) => {
        let inStock = 0;
        let lowStock = 0;
        let outOfStock = 0;
        let totalValue = 0;

        productList.forEach((product) => {
            const stock = product.stockQuantity;
            totalValue += product.price.amount * stock;

            if (stock === 0) {
                outOfStock++;
            } else if (stock <= 10) {
                lowStock++;
            } else {
                inStock++;
            }
        });

        setStats({
            totalProducts: productList.length,
            inStock,
            lowStock,
            outOfStock,
            totalValue,
        });
    };

    const handleProductUpdated = () => {
        fetchInventoryData();
    };

    if (status === "loading" || loading) {
        return (
            <div className="min-h-screen bg-background p-8">
                <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Inventory Management</h1>
                    <p className="text-muted-foreground mt-1">
                        Track and manage your product stock levels
                    </p>
                </div>

                {/* Stats Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        Total Products
                                    </p>
                                    <p className="text-2xl font-bold text-foreground mt-1">
                                        {stats.totalProducts}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-blue-500/10 dark:bg-blue-500/20 rounded-lg flex items-center justify-center">
                                    <Package className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        In Stock
                                    </p>
                                    <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                        {stats.inStock}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-emerald-500/10 dark:bg-emerald-500/20 rounded-lg flex items-center justify-center">
                                    <TrendingUp className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        Low Stock
                                    </p>
                                    <p className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1">
                                        {stats.lowStock}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-amber-500/10 dark:bg-amber-500/20 rounded-lg flex items-center justify-center">
                                    <AlertCircle className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-sm font-medium text-muted-foreground">
                                        Out of Stock
                                    </p>
                                    <p className="text-2xl font-bold text-red-600 dark:text-red-400 mt-1">
                                        {stats.outOfStock}
                                    </p>
                                </div>
                                <div className="w-12 h-12 bg-red-500/10 dark:bg-red-500/20 rounded-lg flex items-center justify-center">
                                    <Package className="w-6 h-6 text-red-600 dark:text-red-400" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Inventory Table */}
                <Card>
                    <CardHeader>
                        <CardTitle>All Products</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <InventoryTable
                            products={products}
                            onUpdate={handleProductUpdated}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
