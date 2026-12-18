import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string;
  productId: string;
  artisanId: string;
  artisanName?: string;
  title: string;
  price: number;
  currency: "BDT" | "USD" | string;
  image: string;
  quantity: number;
  maxQuantity?: number;
  category?: string;
  productType?: "REGULAR";
  color?: string;
  size?: string;
}

/** Build a unique cart key. */
function cartKey(item: {
  id?: string; // Added id to the type definition
  productId: string;
  productType?: string;
  color?: string;
  size?: string;
}): string {
  return item.id || item.productId;
}

interface CartStore {
  items: CartItem[];
  lastUpdated: number;
  addItem: (item: Omit<CartItem, "id"> & { id?: string }) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  getCartTotal: () => number;
  getItemCount: () => number;
  /** Returns true if the cart has items older than 24 hours */
  isStale: () => boolean;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      lastUpdated: Date.now(),

      addItem: (item) => {
        const items = get().items;
        const key = cartKey(item);
        const existingIndex = items.findIndex((i) => cartKey(i) === key);

        if (existingIndex >= 0) {
          // Update quantity
          const newItems = [...items];
          const newQuantity =
            newItems[existingIndex].quantity + (item.quantity || 1);
          // Cap at maxQuantity if provided
          newItems[existingIndex].quantity = item.maxQuantity
            ? Math.min(newQuantity, item.maxQuantity)
            : newQuantity;
          set({ items: newItems, lastUpdated: Date.now() });
        } else {
          // Add new item
          const itemId =
            item.id || item.productId;
          set({
            items: [
              ...items,
              {
                ...item,
                id: itemId,
                quantity: item.quantity || 1,
              } as CartItem,
            ],
            lastUpdated: Date.now(),
          });
        }
      },

      removeItem: (itemId) => {
        set({
          items: get().items.filter(
            (i) => i.id !== itemId && i.productId !== itemId,
          ),
          lastUpdated: Date.now(),
        });
      },

      updateQuantity: (itemId, quantity) => {
        const items = get().items;
        const item = items.find(
          (i) => i.id === itemId || i.productId === itemId,
        );
        if (!item) return;

        if (quantity <= 0) {
          set({
            items: items.filter(
              (i) => i.id !== itemId && i.productId !== itemId,
            ),
            lastUpdated: Date.now(),
          });
          return;
        }

        // Cap at maxQuantity if provided
        const finalQuantity = item.maxQuantity
          ? Math.min(quantity, item.maxQuantity)
          : quantity;

        set({
          items: items.map((i) =>
            i.id === itemId || i.productId === itemId
              ? { ...i, quantity: finalQuantity }
              : i,
          ),
          lastUpdated: Date.now(),
        });
      },

      clearCart: () => {
        set({ items: [] });
      },

      getTotalItems: () => {
        return get().items.reduce((acc, item) => acc + item.quantity, 0);
      },

      getTotalPrice: () => {
        return get().items.reduce(
          (acc, item) => acc + item.price * item.quantity,
          0,
        );
      },

      // Aliases for compatibility
      getCartTotal: () => {
        return get().getTotalPrice();
      },

      getItemCount: () => {
        return get().getTotalItems();
      },

      isStale: () => {
        const STALE_THRESHOLD = 24 * 60 * 60 * 1000; // 24 hours
        const { items, lastUpdated } = get();
        return items.length > 0 && Date.now() - lastUpdated > STALE_THRESHOLD;
      },
    }),
    {
      name: "sampurna-cart",
    },
  ),
);
