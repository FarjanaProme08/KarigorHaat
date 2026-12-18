"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, Edit, PackagePlus, Eye, MoreVertical } from "lucide-react";
import StockManagementModal from "./StockManagementModal";

interface InventoryTableProps {
    products: any[];
    onUpdate: () => void;
}

type SortField = "title" | "stockQuantity" | "reservedQuantity" | "soldQuantity";
type SortDirection = "asc" | "desc";

export default function InventoryTable({ products, onUpdate }: InventoryTableProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [stockFilter, setStockFilter] = useState("ALL");
    const [categoryFilter, setCategoryFilter] = useState("ALL");
    const [sortField, setSortField] = useState<SortField>("title");
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
    const [selectedProduct, setSelectedProduct] = useState<any | null>(null);
    const [showStockModal, setShowStockModal] = useState(false);

    const getStockStatus = (stock: number) => {
        if (stock === 0) return { text: "Out of Stock", class: "bg-red-500/10 text-red-700 dark:text-red-400" };
        if (stock <= 10) return { text: "Low Stock", class: "bg-amber-500/10 text-amber-700 dark:text-amber-400" };
        return { text: "In Stock", class: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400" };
    };

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortDirection(sortDirection === "asc" ? "desc" : "asc");
        } else {
            setSortField(field);
            setSortDirection("asc");
        }
    };

    const handleStockAdjustment = (product: any) => {
        setSelectedProduct(product);
        setShowStockModal(true);
    };

    const handleStockModalClose = () => {
        setShowStockModal(false);
        setSelectedProduct(null);
    };

    const handleStockUpdated = () => {
        onUpdate();
        handleStockModalClose();
    };

    // Get unique categories
    const categories = Array.from(new Set(products.map((p) => p.category)));

    // Filter products
    let filteredProducts = products.filter((product) => {
        const matchesSearch = searchTerm
            ? product.title.toLowerCase().includes(searchTerm.toLowerCase())
            : true;

        const matchesStock =
            stockFilter === "ALL"
                ? true
                : stockFilter === "IN_STOCK"
                    ? product.stockQuantity > 10
                    : stockFilter === "LOW_STOCK"
                        ? product.stockQuantity > 0 && product.stockQuantity <= 10
                        : product.stockQuantity === 0;

        const matchesCategory =
            categoryFilter === "ALL" ? true : product.category === categoryFilter;

        return matchesSearch && matchesStock && matchesCategory;
    });

    // Sort products
    filteredProducts = [...filteredProducts].sort((a, b) => {
        let aValue = a[sortField];
        let bValue = b[sortField];

        if (sortField === "title") {
            aValue = aValue.toLowerCase();
            bValue = bValue.toLowerCase();
        }

        if (sortDirection === "asc") {
            return aValue > bValue ? 1 : -1;
        } else {
            return aValue < bValue ? 1 : -1;
        }
    });

    return (
        <div className="space-y-4">
            {/* Filters */}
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

                {/* Stock Status Filter */}
                <Select value={stockFilter} onValueChange={setStockFilter}>
                    <SelectTrigger className="w-full md:w-48 rounded-lg bg-background border-border">
                        <SelectValue placeholder="Stock Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">All Stock Status</SelectItem>
                        <SelectItem value="IN_STOCK">In Stock</SelectItem>
                        <SelectItem value="LOW_STOCK">Low Stock</SelectItem>
                        <SelectItem value="OUT_OF_STOCK">Out of Stock</SelectItem>
                    </SelectContent>
                </Select>

                {/* Category Filter */}
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-full md:w-48 rounded-lg bg-background border-border">
                        <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="ALL">All Categories</SelectItem>
                        {categories.map((category) => (
                            <SelectItem key={category} value={category}>
                                {category}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* Results Count */}
            <div className="text-sm text-muted-foreground">
                Showing {filteredProducts.length} of {products.length} products
            </div>

            {/* Table */}
            <div className="border border-border rounded-lg overflow-hidden bg-card">
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-16">Image</TableHead>
                                <TableHead>
                                    <button
                                        onClick={() => handleSort("title")}
                                        className="hover:text-foreground transition-colors"
                                    >
                                        Product
                                    </button>
                                </TableHead>
                                <TableHead className="hidden md:table-cell">Category</TableHead>
                                <TableHead className="text-right">
                                    <button
                                        onClick={() => handleSort("stockQuantity")}
                                        className="hover:text-foreground transition-colors"
                                    >
                                        Available
                                    </button>
                                </TableHead>
                                <TableHead className="text-right hidden sm:table-cell">
                                    <button
                                        onClick={() => handleSort("reservedQuantity")}
                                        className="hover:text-foreground transition-colors"
                                    >
                                        Reserved
                                    </button>
                                </TableHead>
                                <TableHead className="text-right hidden sm:table-cell">
                                    <button
                                        onClick={() => handleSort("soldQuantity")}
                                        className="hover:text-foreground transition-colors"
                                    >
                                        Sold
                                    </button>
                                </TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredProducts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                        No products found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredProducts.map((product) => {
                                    const stockStatus = getStockStatus(product.stockQuantity);
                                    const coverImage = product.images?.[0];

                                    return (
                                        <TableRow key={product._id}>
                                            <TableCell>
                                                <div className="w-12 h-12 bg-muted rounded overflow-hidden">
                                                    {coverImage ? (
                                                        <Image
                                                            src={coverImage.thumbnailUrl || coverImage.url}
                                                            alt={product.title}
                                                            width={48}
                                                            height={48}
                                                            className="object-cover"
                                                            unoptimized
                                                        />
                                                    ) : (
                                                        <div className="w-full h-full flex items-center justify-center text-muted-foreground/30 text-xs">
                                                            No img
                                                        </div>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-medium">
                                                <div className="max-w-xs">
                                                    <p className="truncate text-foreground">{product.title}</p>
                                                    <p className="text-xs text-muted-foreground mt-1">
                                                        {product.price.currency === "BDT" ? "৳" : "$"}
                                                        {product.price.amount.toLocaleString()}
                                                    </p>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                                                {product.category}
                                            </TableCell>
                                            <TableCell className="text-right font-semibold text-foreground">
                                                {product.stockQuantity}
                                            </TableCell>
                                            <TableCell className="text-right text-amber-600 dark:text-amber-400 hidden sm:table-cell">
                                                {product.reservedQuantity}
                                            </TableCell>
                                            <TableCell className="text-right text-emerald-600 dark:text-emerald-400 hidden sm:table-cell">
                                                {product.soldQuantity}
                                            </TableCell>
                                            <TableCell>
                                                <span
                                                    className={`text-xs font-medium px-2 py-1 rounded-md ${stockStatus.class}`}
                                                >
                                                    {stockStatus.text}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex justify-end">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 w-8 p-0"
                                                            >
                                                                <MoreVertical className="w-4 h-4" />
                                                                <span className="sr-only">Open menu</span>
                                                            </Button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end">
                                                            <DropdownMenuItem
                                                                onClick={() => handleStockAdjustment(product)}
                                                            >
                                                                <PackagePlus className="w-4 h-4 mr-2" />
                                                                Adjust Stock
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/artisan/products/${product._id}/edit`}>
                                                                    <Edit className="w-4 h-4 mr-2" />
                                                                    Edit Product
                                                                </Link>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuItem asChild>
                                                                <Link href={`/products/${product._id}`}>
                                                                    <Eye className="w-4 h-4 mr-2" />
                                                                    View Product
                                                                </Link>
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Stock Management Modal */}
            {selectedProduct && (
                <StockManagementModal
                    isOpen={showStockModal}
                    onClose={handleStockModalClose}
                    product={selectedProduct}
                    onSuccess={handleStockUpdated}
                />
            )}
        </div>
    );
}
