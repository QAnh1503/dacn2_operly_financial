import axios, {
  AxiosHeaders,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useAuthStore } from '@/stores/authStore'

// Web: import.meta.env.VITE_API_URL
// Native: cáº¥u hÃ¬nh trá»±c tiáº¿p, khÃ´ng cáº§n file .env.
const API_URL = 'http://127.0.0.1:3001/api/v1'

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Tá»± Ä‘á»™ng gáº¯n access token vÃ o request.
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const { tokens } = useAuthStore.getState()

    if (tokens?.accessToken) {
      config.headers.Authorization = `Bearer ${tokens.accessToken}`
    }

    return config
  },
  (error) => Promise.reject(error),
)

let isRefreshing = false

let failedQueue: Array<{
  resolve: (token: string) => void
  reject: (error: unknown) => void
}> = []

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((request) => {
    if (error || !token) {
      request.reject(error ?? new Error('Unable to refresh access token'))
    } else {
      request.resolve(token)
    }
  })

  failedQueue = []
}

// Xá»­ lÃ½ response vÃ  refresh token khi nháº­n HTTP 401.
apiClient.interceptors.response.use(
  (response) => {
    const body: unknown = response.data

    // NestJS response wrapper:
    // { success, statusCode, message, data }
    if (
      body !== null &&
      typeof body === 'object' &&
      'success' in body &&
      'data' in body
    ) {
      response.data = body.data
    }

    return response
  },

  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined

    if (!originalRequest || error.response?.status !== 401) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url ?? ''

    // KhÃ´ng refresh khi chÃ­nh login/register/refresh bá»‹ lá»—i 401.
    if (
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/register') ||
      requestUrl.includes('/auth/refresh')
    ) {
      return Promise.reject(error)
    }

    if (originalRequest._retry) {
      return Promise.reject(error)
    }

    // Náº¿u Ä‘ang refresh, Ä‘Æ°a request vÃ o hÃ ng Ä‘á»£i.
    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject })
      }).then((token) => {
        originalRequest.headers = AxiosHeaders.from(
          originalRequest.headers,
        )
        originalRequest.headers.set('Authorization', `Bearer ${token}`)

        return apiClient(originalRequest)
      })
    }

    originalRequest._retry = true
    isRefreshing = true

    const { tokens, updateTokens, logout } = useAuthStore.getState()

    try {
      if (!tokens?.refreshToken) {
        throw new Error('Refresh token is unavailable')
      }

      // DÃ¹ng axios gá»‘c Ä‘á»ƒ trÃ¡nh interceptor láº·p láº¡i.
      const response = await axios.post(
        `${API_URL}/auth/refresh`,
        {
          refreshToken: tokens.refreshToken,
        },
        {
          timeout: 10000,
          headers: {
            'Content-Type': 'application/json',
          },
        },
      )

      // Há»— trá»£ cáº£ response cÃ³ wrapper vÃ  response dáº¡ng flat.
      const body = response.data?.data ?? response.data

      const accessToken = body?.accessToken
      const refreshToken = body?.refreshToken

      if (!accessToken || !refreshToken) {
        throw new Error('Invalid refresh token response')
      }

      updateTokens({ accessToken, refreshToken })
      processQueue(null, accessToken)

      originalRequest.headers = AxiosHeaders.from(
        originalRequest.headers,
      )
      originalRequest.headers.set(
        'Authorization',
        `Bearer ${accessToken}`,
      )

      return apiClient(originalRequest)
    } catch (refreshError) {
      processQueue(refreshError)
      logout()

      // KhÃ´ng Ä‘iá»u hÆ°á»›ng á»Ÿ Ä‘Ã¢y.
      // RootNavigator sáº½ tá»± chuyá»ƒn vá» mÃ n hÃ¬nh Ä‘Äƒng nháº­p.
      return Promise.reject(refreshError)
    } finally {
      isRefreshing = false
    }
  },
)

export default apiClient

