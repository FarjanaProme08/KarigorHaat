import { ProductModel } from "@/model/Product";
import { dbConnect } from "@/lib/db";

export async function batchReserveStock(items: { productId: string; quantity: number }[]) {
    await dbConnect();

    // Start a session for transaction if you have replica set enabled
    // simpler approach for now: update each product

    // Note: In a real production environment with high concurrency,
    // you would want to use MongoDB transactions.
    // For this implementation, we will iterate and update.

    for (const item of items) {
        // Find product first to check stock again (double check)
        const product = await ProductModel.findById(item.productId);

        if (!product) {
            throw new Error(`Product ${item.productId} not found`);
        }

        if (product.manageStock) {
            if (product.stockQuantity < item.quantity) {
                throw new Error(`Insufficient stock for product ${product.title}`);
            }

            // Decrement stock and increment reserved
            // adjusting reservedQuantity if you have it, or just reduce stock
            // Based on InventoryTable.tsx, there are stockQuantity, reservedQuantity, soldQuantity.
            // When an order is created (PENDING), we probably move stock to reserved.

            product.stockQuantity -= item.quantity;
            product.reservedQuantity = (product.reservedQuantity || 0) + item.quantity;

            await product.save();
        }
    }
}

/**
 * Release reserved stock back to available stock
 * Called when payment fails or order is cancelled
 */
export async function batchReleaseStock(items: { productId: string; quantity: number }[]) {
    await dbConnect();

    for (const item of items) {
        const product = await ProductModel.findById(item.productId);

        if (!product || !product.manageStock) continue;

        // Return reserved stock to available stock
        product.stockQuantity += item.quantity;
        product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - item.quantity);

        await product.save();
    }
}

/**
 * Convert reserved stock to sold stock
 * Called when payment is confirmed
 */
export async function batchConvertToSold(items: { productId: string; quantity: number }[]) {
    await dbConnect();

    for (const item of items) {
        const product = await ProductModel.findById(item.productId);

        if (!product || !product.manageStock) continue;

        // Move from reserved to sold
        product.reservedQuantity = Math.max(0, (product.reservedQuantity || 0) - item.quantity);
        product.soldQuantity = (product.soldQuantity || 0) + item.quantity;

        await product.save();
    }
}
