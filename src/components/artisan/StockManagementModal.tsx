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
import { Package } from "lucide-react";
import { useState } from "react";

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

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        // TODO: Implement stock update logic
        // This is a placeholder implementation
        onSuccess();
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-background border-border shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold text-foreground flex items-center gap-2">
                        <Package className="w-5 h-5 text-emerald-500" />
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
                                    className="pl-4 py-6 bg-muted/30 border-border rounded-xl focus:ring-emerald-500 focus:border-emerald-500"
                                />
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Current stock: <span className="font-medium text-foreground">{product?.stockQuantity || 0}</span>
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="gap-2 sm:gap-0">
                        <Button type="button" variant="ghost" onClick={onClose} className="rounded-xl hover:bg-muted">
                            Cancel
                        </Button>
                        <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-md shadow-emerald-600/20 px-6">
                            Update Stock
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
