export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'
).replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'roms_access_token';
const REFRESH_TOKEN_KEY = 'roms_refresh_token';
const USER_KEY = 'roms_auth_user';

export interface AuthUser {
  id: string;
  email: string | null;
  phone: string;
  fullName: string;
  avatarUrl: string | null;
  role: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  user: AuthUser;
}

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(auth: AuthResponse): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, auth.accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, auth.refreshToken);
    window.localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    window.localStorage.removeItem(USER_KEY);
  } catch {
    // Ignore storage errors
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });
        if (!res.ok) {
          clearAuthSession();
          return null;
        }
        const data = (await res.json()) as AuthResponse;
        setAuthSession(data);
        return data.accessToken;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function parseErrorMessage(response: Response): Promise<{ message: string; details?: unknown }> {
  try {
    const data = (await response.json()) as {
      message?: string | string[];
      error?: string;
    };
    const msg = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || data.error || `Request failed (${response.status})`;
    return { message: msg, details: data };
  } catch {
    return { message: response.statusText || `Request failed (${response.status})` };
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE_URL}${path}`;
  const buildHeaders = (token: string | null): HeadersInit => {
    const headers: Record<string, string> = {};
    if (init.headers) {
      const provided = new Headers(init.headers);
      provided.forEach((value, key) => {
        headers[key] = value;
      });
    }
    if (init.body && !(init.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  };

  let token = getAccessToken();
  let response = await fetch(url, { ...init, headers: buildHeaders(token) });

  if (response.status === 401 && !path.includes('/api/v1/auth/')) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      token = refreshed;
      response = await fetch(url, { ...init, headers: buildHeaders(token) });
    }
  }

  if (!response.ok) {
    const { message, details } = await parseErrorMessage(response);
    throw new ApiError(response.status, message, details);
  }

  return (await response.json()) as T;
}

export async function loginWithCredentials(
  identifier: string,
  password: string,
): Promise<AuthResponse> {
  const trimmed = identifier.trim();
  const payload = trimmed.includes('@')
    ? { email: trimmed, password }
    : { phone: trimmed, password };

  const auth = await apiFetch<AuthResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setAuthSession(auth);
  return auth;
}

export async function logoutSession(): Promise<void> {
  const token = getAccessToken();
  const refreshToken = getRefreshToken();
  try {
    if (token) {
      await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
    }
  } catch {
    // Ignore network errors on logout
  } finally {
    clearAuthSession();
  }
}
