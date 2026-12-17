// @ts-nocheck
import axios from 'axios'
import { apiClient } from '@/services/api.client'
import { authService } from '@/services/modules/authService'
import { useAuthStore } from '@/stores/authStore'
import type { User } from '@/types/user.types'

const API_BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message)
    this.name = 'ApiError'
  }
}

export function getAccessToken(): string | null {
  return useAuthStore.getState().tokens?.accessToken ?? null
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = path.startsWith('http') ? path : path.replace(/^\/api\/v1/, '')
  let data: unknown
  if (typeof init.body === 'string') {
    try { data = JSON.parse(init.body) } catch { data = init.body }
  }
  try {
    const response = await apiClient.request({ url, method: init.method ?? 'GET', data, headers: init.headers })
    return response.data as T
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const message = error.response?.data?.message
      throw new ApiError(error.response?.status ?? 0, Array.isArray(message) ? message.join(', ') : message ?? error.message, error.response?.data)
    }
    throw error
  }
}

export async function loginWithCredentials(identifier: string, password: string) {
  const value = identifier.trim()
  const response = await authService.login(value.includes('@') ? { email: value, password } : { phone: value, password })
  useAuthStore.getState().setAuth(response.user as User, {
    accessToken: response.accessToken,
    refreshToken: response.refreshToken,
  })
  return response
}

export async function logoutSession(): Promise<void> {
  const refreshToken = useAuthStore.getState().tokens?.refreshToken
  if (refreshToken) await authService.logout(refreshToken)
  useAuthStore.getState().logout()
}
