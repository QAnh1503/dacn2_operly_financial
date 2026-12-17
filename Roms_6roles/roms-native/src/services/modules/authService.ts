import apiClient from '@/services/api.client'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '@/types/user.types'

export const authService = {
  login: (payload: LoginPayload) =>
    apiClient.post<AuthResponse>('/auth/login', payload).then((r) => r.data),

  register: (payload: RegisterPayload) =>
    apiClient.post<Pick<User, 'id'>>('/auth/register', payload).then((r) => r.data),

  logout: (refreshToken: string) =>
    // Backend cần refreshToken trong body để revoke đúng session
    apiClient.post('/auth/logout', { refreshToken }).then((r) => r.data),

  getMe: () =>
    apiClient.get<User>('/auth/me').then((r) => r.data),

  refreshToken: (refreshToken: string) =>
    apiClient
      .post<{ accessToken: string; refreshToken: string }>('/auth/refresh', { refreshToken })
      .then((r) => r.data),
}
