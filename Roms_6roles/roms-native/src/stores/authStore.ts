import AsyncStorage from '@react-native-async-storage/async-storage'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { User, AuthTokens } from '@/types/user.types'

interface AuthState {
  user: User | null
  tokens: AuthTokens | null
  isAuthenticated: boolean
  hasHydrated: boolean

  setAuth: (user: User, tokens: AuthTokens) => void
  updateTokens: (tokens: AuthTokens) => void
  logout: () => void
  setHasHydrated: (value: boolean) => void
}

// Xóa phiên đăng nhập đã lưu trên thiết bị
export const clearAuthStorage = async () => {
  await AsyncStorage.removeItem('roms-auth')
  useAuthStore.getState().logout()
}
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      hasHydrated: false,

      setAuth: (user, tokens) =>
        set({
          user,
          tokens,
          isAuthenticated: true,
        }),

      updateTokens: (tokens) =>
        set({ tokens }),

      logout: () =>
        set({
          user: null,
          tokens: null,
          isAuthenticated: false,
        }),

      setHasHydrated: (value) =>
        set({ hasHydrated: value }),
    }),
    {
      name: 'roms-auth',
      storage: createJSONStorage(() => AsyncStorage),

      // Chỉ lưu thông tin đăng nhập, không lưu trạng thái hydration.
      partialize: (state) => ({
        user: state.user,
        tokens: state.tokens,
        isAuthenticated: state.isAuthenticated,
      }),

      onRehydrateStorage: () => (state, error) => {
        if (error) {
          console.warn('Failed to restore authentication:', error)
        }

        state?.setHasHydrated(true)

        // Đảm bảo hydration kết thúc kể cả khi không khôi phục được state.
        if (!state) {
          useAuthStore.setState({ hasHydrated: true })
        }
      },
    },
  ),
)
