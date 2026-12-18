"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    Package,
    Search,
    ChevronLeft,
    ChevronRight,
    Eye,
    CheckCircle2,
    XCircle,
    Archive,
    AlertCircle,
    Image as ImageIcon,
    MapPin,
    Tag,
    X,
    Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import Image from "next/image";

// ============================================================================
// Types
// ============================================================================

interface Product {
    _id: string;
    title: string;
    description: string;
    category: string;
    price: { amount: number; currency: string };
    stockQuantity: number;
    status: "DRAFT" | "ACTIVE" | "INACTIVE" | "ARCHIVED";
    artisan: { firstName: string; lastName: string; email: string };
    images: { url: string }[];
    location: { district: string; city?: string };
    createdAt: string;
}

interface ProductsData {
    products: Product[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

// ============================================================================
// Constants
// ============================================================================

const STATUS_CONFIG: Record<string, { color: string; icon: any; label: string }> = {
    DRAFT: { color: "bg-muted text-muted-foreground border-border", icon: CheckCircle2, label: "Draft" },
    ACTIVE: { color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20", icon: CheckCircle2, label: "Active" },
    INACTIVE: { color: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20", icon: XCircle, label: "Inactive" },
    ARCHIVED: { color: "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20", icon: Archive, label: "Archived" },
};

// ============================================================================
// Main Component
// ============================================================================

function ProductsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [data, setData] = useState<ProductsData | null>(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [actionLoading, setActionLoading] = useState<string | null>(null);
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

    // Fetch products
    const fetchProducts = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams(searchParams.toString());
            const res = await fetch(`/api/admin/products?${params.toString()}`);
            const json = await res.json();
            if (json.success) {
                setData(json.data);
            } else {
                toast.error(json.error || "Failed to fetch products");
            }
        } catch (error) {
            toast.error("Failed to fetch products");
        } finally {
            setLoading(false);
        }
    }, [searchParams]);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    // Debounced search
    useEffect(() => {
        const timer = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            if (search) {
                params.set("search", search);
            } else {
                params.delete("search");
            }
            params.delete("page");
            router.push(`/admin/products?${params.toString()}`);
        }, 400);
        return () => clearTimeout(timer);
    }, [search]);

    // Update filter
    const updateFilter = (key: string, value: string | null) => {
        const params = new URLSearchParams(searchParams.toString());
        if (value && value !== "all") {
            params.set(key, value);
        } else {
            params.delete(key);
        }
        params.delete("page");
        router.push(`/admin/products?${params.toString()}`);
    };

    // Handle status update
    const handleStatusUpdate = async (productId: string, action: string) => {
        setActionLoading(productId);
        try {
            const res = await fetch("/api/admin/products", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId, action }),
            });
            const json = await res.json();
            if (json.success) {
                toast.success(json.message);
                fetchProducts();
                if (selectedProduct?._id === productId) {
                    setSelectedProduct(json.data.product);
                }
            } else {
                toast.error(json.error);
            }
        } catch (error) {
            toast.error("Update failed");
        } finally {
            setActionLoading(null);
        }
    };

    // Pagination
    const goToPage = (page: number) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("page", page.toString());
        router.push(`/admin/products?${params.toString()}`);
    };

    const clearFilters = () => {
        setSearch("");
        router.push("/admin/products");
    };

    const hasFilters = searchParams.get("search") || searchParams.get("status");

    const formatCurrency = (amount: number, currency = "BDT") => {
        return new Intl.NumberFormat("en-BD", {
            style: "currency",
            currency: currency,
            minimumFractionDigits: 0,
        }).format(amount);
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-foreground">Products</h1>
                <p className="text-muted-foreground mt-1">
                    Manage and moderate artisan product listings
                </p>
            </div>

            {/* Filters */}
            <div className="bg-card rounded-xl border border-border p-4 shadow-sm">
                <div className="flex flex-col lg:flex-row gap-4">
                    {/* Search */}
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                            type="text"
                            placeholder="Search by title or category..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-background border border-border text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary transition-all"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </div>

                    {/* Status Filter */}
                    <Select
                        value={searchParams.get("status") || "all"}
                        onValueChange={(v) => updateFilter("status", v)}
                    >
                        <SelectTrigger className="w-[180px] bg-background border-border text-foreground">
                            <SelectValue placeholder="All Statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Statuses</SelectItem>
                            <SelectItem value="ACTIVE">Active</SelectItem>
                            <SelectItem value="DRAFT">Draft</SelectItem>
                            <SelectItem value="INACTIVE">Inactive</SelectItem>
                            <SelectItem value="ARCHIVED">Archived</SelectItem>
                        </SelectContent>
                    </Select>

                    {hasFilters && (
                        <Button
                            variant="ghost"
                            onClick={clearFilters}
                            className="text-muted-foreground hover:text-foreground"
                        >
                            <X className="h-4 w-4 mr-1" />
                            Clear
                        </Button>
                    )}
                </div>

                {data && (
                    <p className="mt-4 text-sm text-muted-foreground">
                        Showing{" "}
                        <span className="text-foreground font-medium">{data.products.length}</span>{" "}
                        of{" "}
                        <span className="text-foreground font-medium">
                            {data.pagination.total}
                        </span>{" "}
                        products
                    </p>
                )}
            </div>

            {/* Table */}
            <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-8 flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : data?.products.length === 0 ? (
                    <div className="p-8 text-center">
                        <Package className="h-12 w-12 mx-auto text-muted/30 mb-4" />
                        <p className="text-muted-foreground">No products found</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-muted/50 border-b border-border">
                                <tr>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Product
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Category
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Price
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Stock
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Status
                                    </th>
                                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Artisan
                                    </th>
                                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {data?.products.map((product) => {
                                    const statusConfig =
                                        STATUS_CONFIG[product.status] || STATUS_CONFIG.DRAFT;
                                    const StatusIcon = statusConfig.icon;

                                    return (
                                        <tr
                                            key={product._id}
                                            className="hover:bg-muted/30 transition-colors cursor-pointer"
                                            onClick={() => setSelectedProduct(product)}
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-lg bg-muted overflow-hidden shrink-0 relative">
                                                        {product.images[0] ? (
                                                            <Image
                                                                src={product.images[0].url}
                                                                alt={product.title}
                                                                fill
                                                                className="object-cover"
                                                            />
                                                        ) : (
                                                            <div className="h-full w-full flex items-center justify-center">
                                                                <ImageIcon className="h-4 w-4 text-muted-foreground/30" />
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <p className="text-foreground font-medium text-sm line-clamp-1">
                                                            {product.title}
                                                        </p>
                                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                                            <MapPin className="h-3 w-3" />
                                                            {product.location.district}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant="outline" className="text-xs border-border text-foreground/80">
                                                    {product.category}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className="text-foreground font-medium text-sm">
                                                    {formatCurrency(product.price.amount, product.price.currency)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <span className={`text-sm ${product.stockQuantity === 0 ? "text-red-500" : "text-foreground/80"}`}>
                                                    {product.stockQuantity}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge variant="outline" className={`text-[10px] uppercase font-bold tracking-wider ${statusConfig.color}`}>
                                                    {statusConfig.label}
                                                </Badge>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-sm">
                                                    <p className="text-foreground/80">{product.artisan.firstName} {product.artisan.lastName}</p>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="text-muted-foreground hover:text-foreground"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedProduct(product);
                                                    }}
                                                >
                                                    <Eye className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {data && data.pagination.totalPages > 1 && (
                    <div className="px-4 py-3 border-t border-border flex items-center justify-between">
                        <p className="text-sm text-muted-foreground">
                            Page {data.pagination.page} of {data.pagination.totalPages}
                        </p>
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page - 1)}
                                disabled={data.pagination.page === 1}
                                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => goToPage(data.pagination.page + 1)}
                                disabled={data.pagination.page >= data.pagination.totalPages}
                                className="text-muted-foreground hover:text-foreground disabled:opacity-50"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* Details Dialog */}
            <Dialog
                open={!!selectedProduct}
                onOpenChange={(o) => {
                    if (!o) setSelectedProduct(null);
                }}
            >
                <DialogContent className="bg-card border-border max-w-2xl text-foreground">
                    <DialogHeader>
                        <DialogTitle className="flex items-center justify-between text-foreground">
                            <span>Product Details</span>
                            {selectedProduct && (
                                <Badge variant="outline" className={`text-[10px] uppercase font-bold tracking-wider ${STATUS_CONFIG[selectedProduct.status]?.color}`}>
                                    {STATUS_CONFIG[selectedProduct.status]?.label}
                                </Badge>
                            )}
                        </DialogTitle>
                    </DialogHeader>

                    {selectedProduct && (
                        <div className="space-y-6">
                            <div className="flex gap-4">
                                <div className="h-24 w-24 rounded-lg bg-muted overflow-hidden relative shrink-0">
                                    {selectedProduct.images[0] ? (
                                        <Image
                                            src={selectedProduct.images[0].url}
                                            alt={selectedProduct.title}
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="h-full w-full flex items-center justify-center">
                                            <ImageIcon className="h-6 w-6 text-muted-foreground/30" />
                                        </div>
                                    )}
                                </div>
                                <div>
                                    <h3 className="text-lg font-medium text-foreground">{selectedProduct.title}</h3>
                                    <p className="text-primary font-medium text-xl">
                                        {formatCurrency(selectedProduct.price.amount, selectedProduct.price.currency)}
                                    </p>
                                    <div className="flex items-center gap-2 mt-2">
                                        <Badge variant="outline" className="border-border text-foreground/70">
                                            {selectedProduct.category}
                                        </Badge>
                                        <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                            <MapPin className="h-3 w-3" />
                                            {selectedProduct.location.district}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Info Grid */}
                            <div className="grid grid-cols-2 gap-4 text-sm bg-muted/30 p-4 rounded-lg border border-border">
                                <div>
                                    <p className="text-muted-foreground mb-1">Artisan</p>
                                    <p className="text-foreground font-medium">
                                        {selectedProduct.artisan.firstName} {selectedProduct.artisan.lastName}
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        {selectedProduct.artisan.email}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground mb-1">Inventory</p>
                                    <p className="text-foreground font-medium">
                                        {selectedProduct.stockQuantity} units available
                                    </p>
                                </div>
                            </div>

                            {/* Description */}
                            <div>
                                <p className="text-muted-foreground text-sm mb-2 font-medium">Description</p>
                                <p className="text-foreground/80 text-sm whitespace-pre-wrap max-h-40 overflow-y-auto bg-muted/10 p-3 rounded-md border border-border/50">
                                    {selectedProduct.description}
                                </p>
                            </div>

                            {/* Actions */}
                            <div className="flex gap-2 justify-end pt-4 border-t border-border">
                                <Button
                                    variant="ghost"
                                    onClick={() => setSelectedProduct(null)}
                                    className="text-muted-foreground hover:text-foreground"
                                >
                                    Close
                                </Button>

                                {selectedProduct.status !== "ACTIVE" && (
                                    <Button
                                        className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-500/20 shadow-lg"
                                        onClick={() => handleStatusUpdate(selectedProduct._id, "activate")}
                                        disabled={actionLoading === selectedProduct._id}
                                    >
                                        <CheckCircle2 className="h-4 w-4 mr-2" />
                                        Activate
                                    </Button>
                                )}

                                {selectedProduct.status === "ACTIVE" && (
                                    <Button
                                        variant="destructive"
                                        onClick={() => handleStatusUpdate(selectedProduct._id, "deactivate")}
                                        disabled={actionLoading === selectedProduct._id}
                                    >
                                        <XCircle className="h-4 w-4 mr-2" />
                                        Deactivate
                                    </Button>
                                )}

                                {selectedProduct.status !== "ARCHIVED" && (
                                    <Button
                                        variant="outline"
                                        className="border-border text-muted-foreground hover:text-foreground"
                                        onClick={() => handleStatusUpdate(selectedProduct._id, "archive")}
                                        disabled={actionLoading === selectedProduct._id}
                                    >
                                        <Archive className="h-4 w-4 mr-2" />
                                        Archive
                                    </Button>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

// Wrap in Suspense for useSearchParams()
export default function ProductsPageWrapper() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-screen">
                    <Loader2 className="animate-spin h-8 w-8 text-primary" />
                </div>
            }
        >
            <ProductsPage />
        </Suspense>
    );
}
