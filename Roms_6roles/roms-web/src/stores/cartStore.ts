import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { MenuItem } from '@/types/menu.types'

export interface CartItem {
  menuItem: MenuItem
  quantity: number
}

interface CartStore {
  items: CartItem[]
  addItem: (menuItem: MenuItem, quantity?: number) => void
  removeItem: (menuItem_id: string) => void
  updateQuantity: (menuItem_id: string, quantity: number) => void
  clearCart: () => void
}

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000 // 1 tuần tính theo milliseconds
const MAX_QUANTITY_PER_ITEM = 50 // Giới hạn tối đa mặc định cho 1 món trong giỏ hàng

// Helper xác định giới hạn tối đa của món (ưu tiên stock từ backend nếu có)
const getMaxLimit = (menuItem: MenuItem): number => {
  // Nếu kiểu MenuItem của bạn có trường stockQuantity hoặc availableQuantity
  return (menuItem as any).stockQuantity ?? (menuItem as any).availableQuantity ?? MAX_QUANTITY_PER_ITEM
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],

      // Thêm món vào giỏ hàng (có kiểm tra giới hạn tối đa)
      addItem: (menuItem, quantity = 1) => {
        const currentItems = get().items
        const existingIndex = currentItems.findIndex(
          (item) => item.menuItem.id === menuItem.id
        )
        const maxLimit = getMaxLimit(menuItem)

        if (existingIndex > -1) {
          const updatedItems = [...currentItems]
          const currentQty = updatedItems[existingIndex].quantity
          // Đảm bảo tổng số lượng sau khi cộng không vượt quá giới hạn tối đa
          const newQuantity = Math.min(currentQty + quantity, maxLimit)
          
          updatedItems[existingIndex].quantity = newQuantity
          set({ items: updatedItems })
        } else {
          // Đảm bảo số lượng thêm mới không vượt quá giới hạn tối đa
          const initialQuantity = Math.min(quantity, maxLimit)
          set({ items: [...currentItems, { menuItem, quantity: initialQuantity }] })
        }
      },

      // Xóa món khỏi giỏ
      removeItem: (menuItem_id) => {
        set({ items: get().items.filter((item) => item.menuItem.id !== menuItem_id) })
      },

      // Cập nhật số lượng (có kiểm tra giới hạn tối đa và số lượng âm)
      updateQuantity: (menuItem_id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(menuItem_id)
          return
        }

        const targetItem = get().items.find((item) => item.menuItem.id === menuItem_id)
        if (!targetItem) return

        const maxLimit = getMaxLimit(targetItem.menuItem)
        // Giới hạn số lượng không vượt quá giới hạn cho phép
        const finalQuantity = Math.min(quantity, maxLimit)

        set({
          items: get().items.map((item) =>
            item.menuItem.id === menuItem_id ? { ...item, quantity: finalQuantity } : item
          ),
        })
      },

      // Xóa sạch giỏ hàng (Gọi hàm này sau khi đặt bàn / thanh toán thành công)
      clearCart: () => set({ items: [] }),
    }),
    {
      name: 'restaurant_cart_storage',
      storage: createJSONStorage(() => localStorage),
      
      // Xử lý tự động xóa giỏ hàng sau 1 tuần
      onRehydrateStorage: () => (state) => {
        if (!state) return

        const storedData = localStorage.getItem('restaurant_cart_storage')
        if (storedData) {
          try {
            const parsed = JSON.parse(storedData)
            const updatedAt = parsed?.state?.updatedAt || Date.now()
            
            // Kiểm tra xem đã quá 1 tuần chưa
            if (Date.now() - updatedAt > ONE_WEEK_MS) {
              state.clearCart()
              localStorage.removeItem('restaurant_cart_storage')
            }
          } catch (e) {
            console.error('Error parsing cart expiration:', e)
          }
        }
      },
    }
  )
)