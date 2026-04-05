"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { CartItem, MenuItem } from "@/types";

interface CartStore {
  items: CartItem[];
  addItem: (item: MenuItem) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  isInCart: (id: string) => boolean;
  getItemQuantity: (id: string) => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (menuItem: MenuItem) => {
        const existing = get().items.find((i) => i.id === menuItem.id);
        if (existing) {
          set((state) => ({
            items: state.items.map((i) =>
              i.id === menuItem.id ? { ...i, quantity: i.quantity + 1 } : i
            ),
          }));
        } else {
          set((state) => ({
            items: [
              ...state.items,
              {
                id: menuItem.id,
                name: menuItem.name,
                price: menuItem.price,
                quantity: 1,
                imageUrl: menuItem.imageUrl,
                isVeg: menuItem.isVeg,
              },
            ],
          }));
        }
      },

      removeItem: (id: string) => {
        set((state) => ({
          items: state.items.filter((i) => i.id !== id),
        }));
      },

      updateQuantity: (id: string, quantity: number) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set((state) => ({
          items: state.items.map((i) =>
            i.id === id ? { ...i, quantity } : i
          ),
        }));
      },

      clearCart: () => set({ items: [] }),

      getTotalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        ),

      isInCart: (id: string) => get().items.some((i) => i.id === id),

      getItemQuantity: (id: string) =>
        get().items.find((i) => i.id === id)?.quantity || 0,
    }),
    {
      name: "sgg-cart",
    }
  )
);
