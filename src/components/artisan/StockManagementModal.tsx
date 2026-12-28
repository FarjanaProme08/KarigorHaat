"use client";

import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Package, Loader2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface StockManagementModalProps {
    isOpen: boolean;
    onClose: () => void;
    product: any;
    onSuccess: () => void;
}

export default function StockManagementModal({
    isOpen,
    onClose,
    product,
    onSuccess,
}: StockManagementModalProps) {
    const [quantity, setQuantity] = useState(0);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!product?._id) return;

        const currentStock = Number(product.stockQuantity || 0);
        if (quantity === 0) {
            toast.error("Please enter a quantity change");
            return;
        }
        const nextStock = currentStock + quantity;
        if (nextStock < 0) {
            toast.error("Resulting stock cannot be negative");
            return;
        }

        setLoading(true);
        try {
            const res = await fetch(`/api/products/${product._id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ stockQuantity: nextStock }),
            });
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.error || data.message || "Failed to update stock");
            }
            toast.success(`Stock updated to ${nextStock}`);
            setQuantity(0);
            onSuccess();
        } catch (err: any) {
            toast.error(err.message || "Failed to update stock");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-background border-border shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                        <Package className="w-5 h-5 text-indigo-500" />
                        Adjust Stock
                    </DialogTitle>
                    <p className="text-sm text-muted-foreground">
                        Updating inventory for <span className="font-medium text-foreground">{product?.title}</span>
                    </p>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-6 pt-4">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="stock" className="text-sm font-medium text-foreground">
                                Add Inventory Quantity
                            </Label>
                            <div className="relative">
                                <Input
                                    id="stock"
                                    type="number"
                                    placeholder="Enter amount to add..."
                                    value={quantity}
                                    onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                                    className="pl-4 py-6 bg-muted/30 border-border rounded-xl focus:ring-indigo-500 focus:border-indigo-500"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Current stock: <span className="font-medium text-foreground">{product?.stockQuantity || 0}</span>
                                {quantity !== 0 && (
                                    <> → New stock: <span className="font-medium text-indigo-600">{Math.max(0, (product?.stockQuantity || 0) + quantity)}</span></>
                                )}
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="ghost" onClick={onClose} disabled={loading} className="rounded-xl hover:bg-muted">
                            Cancel
                        </Button>
                        <Button type="submit" disabled={loading} className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-md shadow-indigo-600/20 px-6">
                            {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Update Stock
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
