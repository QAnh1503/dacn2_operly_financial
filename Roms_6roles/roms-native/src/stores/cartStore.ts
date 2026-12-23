import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { MenuItem } from '@/types/menu.types';

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface SelectedDineInTable {
  id: string;
  tableNumber: string;
  floor?: number;
  sessionId?: string | null;
}

interface CartStore {
  items: CartItem[];
  selectedDineInTable: SelectedDineInTable | null;
  updatedAt: number;

  addItem: (menuItem: MenuItem, quantity?: number) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  clearCart: () => void;
  setSelectedDineInTable: (table: SelectedDineInTable | null) => void;
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_QUANTITY_PER_ITEM = 50;

/**
 * Hỗ trợ thêm giới hạn tồn kho nếu Backend trả về
 * stockQuantity hoặc availableQuantity.
 */
type MenuItemWithStock = MenuItem & {
  stockQuantity?: number;
  availableQuantity?: number;
};

const getMaxLimit = (menuItem: MenuItem): number => {
  const item = menuItem as MenuItemWithStock;

  const stock =
    item.stockQuantity ??
    item.availableQuantity ??
    MAX_QUANTITY_PER_ITEM;

  return Math.max(0, Math.floor(stock));
};

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      selectedDineInTable: null,
      updatedAt: Date.now(),

      setSelectedDineInTable: (table) => {
        set({
          selectedDineInTable: table,
          updatedAt: Date.now(),
        });
      },

      /**
       * Thêm món vào giỏ hàng.
       * Nếu món đã tồn tại thì cộng số lượng.
       */
      addItem: (menuItem, quantity = 1) => {
        const requestedQuantity = Math.floor(quantity);

        if (requestedQuantity <= 0) return;

        const currentItems = get().items;
        const maxLimit = getMaxLimit(menuItem);

        if (maxLimit <= 0) return;

        const existingIndex = currentItems.findIndex(
          (item) => item.menuItem.id === menuItem.id,
        );

        if (existingIndex >= 0) {
          const updatedItems = [...currentItems];
          const currentQuantity = updatedItems[existingIndex].quantity;

          updatedItems[existingIndex] = {
            ...updatedItems[existingIndex],
            menuItem,
            quantity: Math.min(
              currentQuantity + requestedQuantity,
              maxLimit,
            ),
          };

          set({
            items: updatedItems,
            updatedAt: Date.now(),
          });

          return;
        }

        set({
          items: [
            ...currentItems,
            {
              menuItem,
              quantity: Math.min(requestedQuantity, maxLimit),
            },
          ],
          updatedAt: Date.now(),
        });
      },

      /**
       * Xóa một món khỏi giỏ.
       */
      removeItem: (menuItemId) => {
        set({
          items: get().items.filter(
            (item) => item.menuItem.id !== menuItemId,
          ),
          updatedAt: Date.now(),
        });
      },

      /**
       * Cập nhật số lượng món.
       * Nếu quantity <= 0 thì xóa món.
       */
      updateQuantity: (menuItemId, quantity) => {
        const targetItem = get().items.find(
          (item) => item.menuItem.id === menuItemId,
        );

        if (!targetItem) return;

        if (quantity <= 0) {
          get().removeItem(menuItemId);
          return;
        }

        const maxLimit = getMaxLimit(targetItem.menuItem);

        if (maxLimit <= 0) {
          get().removeItem(menuItemId);
          return;
        }

        const finalQuantity = Math.min(
          Math.floor(quantity),
          maxLimit,
        );

        set({
          items: get().items.map((item) =>
            item.menuItem.id === menuItemId
              ? { ...item, quantity: finalQuantity }
              : item,
          ),
          updatedAt: Date.now(),
        });
      },

      /**
       * Xóa toàn bộ giỏ hàng.
       */
      clearCart: () => {
        set({
          items: [],
          updatedAt: Date.now(),
        });
      },
    }),

    {
      name: 'restaurant_cart_storage',

      storage: createJSONStorage(() => AsyncStorage),

      /**
       * Kiểm tra thời gian lưu giỏ hàng sau khi hydrate.
       * Nếu quá một tuần thì xóa giỏ hàng.
       */
      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.warn('Failed to restore cart:', error);
          return;
        }

        if (!state) return;

        const updatedAt = state.updatedAt || Date.now();

        if (Date.now() - updatedAt > ONE_WEEK_MS) {
          state.clearCart();
        }
      },
    },
  ),
);