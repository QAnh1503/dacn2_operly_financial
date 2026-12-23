import axios, {
  AxiosHeaders,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'
import { Platform } from 'react-native'
import Constants from 'expo-constants'
import { useAuthStore } from '@/stores/authStore'

// Web: import.meta.env.VITE_API_URL
// Native: cấu hình trực tiếp, không cần file .env.
function resolveApiUrl() {
  const configured = (process.env.EXPO_PUBLIC_API_URL ?? '').trim()
  const fallback = Platform.select({
    web: 'http://localhost:3001/api/v1',
    android: 'http://10.0.2.2:3001/api/v1',
    default: 'http://localhost:3001/api/v1',
  })!
  if (!configured) return fallback
  if (Platform.OS === 'web') return configured.replace(/\/+$/, '')

  try {
    const api = new URL(configured)
    const isLoopback = api.hostname === 'localhost' || api.hostname === '127.0.0.1' || api.hostname === '::1'
    const devHostUri = Constants.expoConfig?.hostUri
    if (isLoopback && devHostUri) {
      const devHost = new URL(`http://${devHostUri}`).hostname
      api.hostname = devHost
    }
    return api.toString().replace(/\/+$/, '')
  } catch {
    return configured.replace(/\/+$/, '')
  }
}

const API_URL = resolveApiUrl()

export const API_BASE_URL = API_URL

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Tự động gắn access token vào request.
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

let refreshPromise: Promise<string> | null = null

export async function refreshAuthTokens(): Promise<string> {
  if (refreshPromise) return refreshPromise

  refreshPromise = (async () => {
    const { tokens, updateTokens, logout } = useAuthStore.getState()
    if (!tokens?.refreshToken) {
      logout()
      const authErr = new Error('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.') as Error & {
        isAuthExpired?: boolean
      }
      authErr.isAuthExpired = true
      throw authErr
    }

    try {
      // Dùng axios gốc để tránh interceptor lặp lại.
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

      const body = response.data?.data ?? response.data
      const accessToken = body?.accessToken
      const refreshToken = body?.refreshToken

      if (!accessToken || !refreshToken) {
        throw new Error('Invalid refresh token response')
      }

      updateTokens({ accessToken, refreshToken })
      return accessToken as string
    } catch (refreshError) {
      const axErr = refreshError as AxiosError | undefined
      const status = axErr?.response?.status
      if (!axErr?.response && (axErr?.code === 'ERR_NETWORK' || axErr?.message === 'Network Error')) {
        const netErr = new Error(
          `Không kết nối được tới máy chủ xác thực (${API_URL}) hoặc bị chặn CORS.`,
        ) as Error & { code?: string }
        netErr.code = 'ERR_NETWORK'
        throw netErr
      }
      logout()
      const authErr = new Error(
        status === 401 || status === 403
          ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'
          : 'Không thể làm mới phiên đăng nhập, vui lòng đăng nhập lại.',
      ) as Error & { isAuthExpired?: boolean; status?: number }
      authErr.isAuthExpired = true
      authErr.status = status ?? 401
      throw authErr
    }
  })().finally(() => {
    refreshPromise = null
  })

  return refreshPromise
}

// Xử lý response và refresh token khi nhận HTTP 401.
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

    if (!error.response) {
      const netErr = error as AxiosError & { friendlyMessage?: string }
      netErr.friendlyMessage = `Không kết nối được tới backend (${API_URL}) hoặc bị chặn CORS.`
      return Promise.reject(netErr)
    }

    if (!originalRequest || error.response.status !== 401) {
      return Promise.reject(error)
    }

    const requestUrl = originalRequest.url ?? ''

    // Không refresh khi chính login/register/refresh bị lỗi 401.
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

    originalRequest._retry = true

    try {
      const accessToken = await refreshAuthTokens()
      originalRequest.headers = AxiosHeaders.from(originalRequest.headers)
      originalRequest.headers.set('Authorization', `Bearer ${accessToken}`)
      return apiClient(originalRequest)
    } catch (refreshError) {
      // RootNavigator tự chuyển về màn hình đăng nhập khi logout() chạy.
      return Promise.reject(refreshError)
    }
  },
)

export default apiClient
