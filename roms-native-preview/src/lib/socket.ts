import { io, type Socket } from 'socket.io-client';

/**
 * Socket.IO server URL.
 *
 * Được cấu hình bằng EXPO_PUBLIC_SOCKET_URL trong file .env
 */
const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();

let socket: Socket | null = null;
let activeToken: string | null = null;

/**
 * Lấy Socket.IO singleton.
 *
 * Lazy connection:
 * - Chỉ khởi tạo socket khi getSocket() được gọi.
 * - Không tự kết nối khi khởi tạo ứng dụng.
 * - Dùng chung một socket trong toàn bộ ứng dụng.
 */
export function getSocket(): Socket {
  if (!SOCKET_URL) {
    throw new Error(
      'Missing EXPO_PUBLIC_SOCKET_URL. Please configure it in roms-native/.env',
    );
  }

  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,

      transports: ['websocket', 'polling'],

      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,

      auth: {},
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

  // Không kết nối lại nếu đang sử dụng đúng token.
  if (currentSocket.connected && activeToken === normalizedToken) {
    return;
  }

  activeToken = normalizedToken;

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