import { io, type Socket } from 'socket.io-client';
import { API_BASE_URL, refreshAuthTokens } from '@/services/api.client';
import { useAuthStore } from '@/stores/authStore';

/**
 * Socket.IO server URL.
 *
 * Ưu tiên EXPO_PUBLIC_SOCKET_URL; nếu không cấu hình sẽ tự suy ra từ API_BASE_URL.
 */
function resolveSocketUrl(): string {
  const configured = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return API_BASE_URL.replace(/\/api\/v1\/?$/i, '');
}

const SOCKET_URL = resolveSocketUrl();
const seenEventIds = new Set<string>();

let socket: Socket | null = null;
let activeToken: string | null = null;
let attemptedRefreshForToken: string | null = null;
let authStoreSubscribed = false;

function ensureAuthSubscription(): void {
  if (authStoreSubscribed) return;
  authStoreSubscribed = true;

  useAuthStore.subscribe((state, prevState) => {
    const nextToken = state.tokens?.accessToken?.trim() || null;
    const prevToken = prevState.tokens?.accessToken?.trim() || null;

    if (!state.isAuthenticated || !nextToken) {
      disconnectSocket();
      return;
    }

    if (nextToken !== prevToken && socket && activeToken !== nextToken) {
      connectSocket(nextToken);
    }
  });
}

/**
 * Deduplicate Socket.IO events by eventId across reconnect replays.
 */
export function isDuplicateSocketEvent(payload: unknown): boolean {
  if (!payload || typeof payload !== 'object') return false;
  const eventId = (payload as { eventId?: unknown }).eventId;
  if (typeof eventId !== 'string' || !eventId) return false;
  if (seenEventIds.has(eventId)) return true;
  seenEventIds.add(eventId);
  if (seenEventIds.size > 400) {
    const first = seenEventIds.values().next().value;
    if (first) seenEventIds.delete(first);
  }
  return false;
}

/**
 * Lấy Socket.IO singleton.
 */
export function getSocket(): Socket {
  ensureAuthSubscription();

  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,

      transports: ['websocket', 'polling'],

      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,

      auth: {},
    });

    socket.on('auth:error', (payload?: { code?: string }) => {
      if (payload?.code !== 'TOKEN_EXPIRED') return;
      const currentToken = activeToken;
      if (!currentToken || attemptedRefreshForToken === currentToken) return;
      attemptedRefreshForToken = currentToken;
      void refreshAuthTokens()
        .then((newToken) => {
          if (newToken && newToken !== activeToken) {
            connectSocket(newToken);
          }
        })
        .catch(() => {
          // refreshAuthTokens logs out cleanly on expired refresh token without breaking REST UI.
        });
    });
  }

  return socket;
}

/**
 * Kết nối Socket.IO bằng JWT.
 *
 * Nếu token thay đổi trong khi socket đang kết nối,
 * socket sẽ được ngắt và kết nối lại với token mới.
 */
export function connectSocket(token: string): void {
  const normalizedToken = token.trim();

  if (!normalizedToken) {
    throw new Error('Cannot connect Socket.IO without an authentication token.');
  }

  const currentSocket = getSocket();

  // Không kết nối lại nếu đang sử dụng đúng token và đang kết nối/chờ kết nối.
  if (activeToken === normalizedToken && (currentSocket.connected || currentSocket.active)) {
    return;
  }

  activeToken = normalizedToken;
  attemptedRefreshForToken = null;

  // Cập nhật JWT cho quá trình handshake tiếp theo.
  currentSocket.auth = {
    token: normalizedToken,
  };

  // Nếu đang kết nối bằng token cũ, kết nối lại.
  if (currentSocket.connected) {
    currentSocket.disconnect();
  }

  currentSocket.connect();
}

/**
 * Ngắt kết nối Socket.IO.
 *
 * Nên gọi khi người dùng đăng xuất.
 * Đồng thời xóa token khỏi cấu hình xác thực của socket.
 */
export function disconnectSocket(): void {
  if (!socket) {
    return;
  }

  activeToken = null;
  socket.auth = {};

  if (socket.connected) {
    socket.disconnect();
  }
}