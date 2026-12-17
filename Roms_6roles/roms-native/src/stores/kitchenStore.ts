import { create } from 'zustand';

import type { KitchenOrderItem } from '@/types/order.types';

export type KitchenFilter =
  | 'ALL'
  | 'PENDING'
  | 'COOKING'
  | 'READY';

interface KitchenState {
  queue: KitchenOrderItem[];
  filter: KitchenFilter;
  soundEnabled: boolean;

  // Actions
  setQueue: (items: KitchenOrderItem[]) => void;
  addToQueue: (item: KitchenOrderItem) => void;
  updateItemStatus: (
    itemId: string,
    status: KitchenOrderItem['status'],
  ) => void;
  removeFromQueue: (itemId: string) => void;
  prioritizeItem: (itemId: string) => void;
  setFilter: (filter: KitchenFilter) => void;
  toggleSound: () => void;

  // Computed
  getFilteredQueue: () => KitchenOrderItem[];
}

export const useKitchenStore = create<KitchenState>()(
  (set, get) => ({
    queue: [],
    filter: 'ALL',
    soundEnabled: true,

    /**
     * Thay thế toàn bộ hàng đợi.
     * Thường sử dụng khi tải dữ liệu từ API.
     */
    setQueue: (items) => {
      set({ queue: items });
    },

    /**
     * Thêm món mới vào hàng đợi bếp.
     */
    addToQueue: (item) => {
      set({
        queue: [...get().queue, item],
      });
    },

    /**
     * Cập nhật trạng thái món.
     */
    updateItemStatus: (itemId, status) => {
      set({
        queue: get().queue.map((item) =>
          item.id === itemId
            ? { ...item, status }
            : item,
        ),
      });
    },

    /**
     * Xóa món khỏi hàng đợi.
     */
    removeFromQueue: (itemId) => {
      set({
        queue: get().queue.filter(
          (item) => item.id !== itemId,
        ),
      });
    },

    /**
     * Đưa món được ưu tiên lên đầu hàng đợi.
     */
    prioritizeItem: (itemId) => {
      const { queue } = get();

      const targetItem = queue.find(
        (item) => item.id === itemId,
      );

      if (!targetItem) return;

      const remainingItems = queue.filter(
        (item) => item.id !== itemId,
      );

      set({
        queue: [
          { ...targetItem, isPriority: true },
          ...remainingItems,
        ],
      });
    },

    /**
     * Thay đổi bộ lọc hàng đợi.
     */
    setFilter: (filter) => {
      set({ filter });
    },

    /**
     * Bật/tắt âm thanh thông báo.
     */
    toggleSound: () => {
      set({
        soundEnabled: !get().soundEnabled,
      });
    },

    /**
     * Lấy danh sách món theo bộ lọc hiện tại.
     */
    getFilteredQueue: () => {
      const { queue, filter } = get();

      if (filter === 'ALL') {
        return queue;
      }

      return queue.filter(
        (item) => item.status === filter,
      );
    },
  }),
);