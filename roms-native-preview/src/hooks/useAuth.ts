import { useAuthStore } from '@/stores/authStore'
import type { UserRole } from '@/constants/roles'
import { authService } from '@/services/modules/authService'

export function useAuth() {
  const user = useAuthStore((state) => state.user)
  const tokens = useAuthStore((state) => state.tokens)
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const setAuth = useAuthStore((state) => state.setAuth)
  const clearAuth = useAuthStore((state) => state.logout)

  const login = async (payload: {
    phone?: string
    email?: string
    password: string
  }) => {
    const response = await authService.login(payload)

    const authTokens = {
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
    }

    setAuth(response.user, authTokens)

    return response.user
  }

  const register = async (payload: {
    fullName: string
    phone: string
    password: string
  }) => {
    const response = await authService.register(payload)

    const authTokens = {
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
    }

    setAuth(response.user, authTokens)

    return response.user
  }

  const doLogout = async () => {
    const currentTokens = useAuthStore.getState().tokens

    if (currentTokens?.refreshToken) {
      try {
        await authService.logout(currentTokens.refreshToken)
      } catch {
        // Luôn xóa trạng thái đăng nhập ở local,
        // kể cả khi backend không phản hồi.
      }
    }

    clearAuth()
  }

  const hasRole = (role: UserRole | UserRole[]): boolean => {
    if (!user) return false

    if (Array.isArray(role)) {
      return role.includes(user.role as UserRole)
    }

    return user.role === role
  }

  return {
    user,
    tokens,
    isAuthenticated,
    login,
    register,
    logout: doLogout,
    hasRole,
    role: user?.role as UserRole | undefined,
  }
}
