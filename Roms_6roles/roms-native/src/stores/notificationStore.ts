import { create } from 'zustand';

export type NotificationType =
  | 'ORDER_NEW'
  | 'ORDER_READY'
  | 'ORDER_REJECTED'
  | 'RESERVATION_CONFIRMED'
  | 'RESERVATION_REJECTED'
  | 'RESERVATION_PAID'
  | 'BILL_PAID'
  | 'INVENTORY_LOW'
  | 'INFO'
  | 'ERROR';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  titleVi?: string;
  titleEn?: string;
  messageVi?: string;
  messageEn?: string;
  tableId?: string;
  orderId?: string;
  reservationId?: string;
  timestamp: Date;
  isRead: boolean;
}

interface NotificationState {
  notifications: AppNotification[];
  unreadCount: number;

  // Actions
  addNotification: (
    notification: Omit<
      AppNotification,
      'id' | 'timestamp' | 'isRead'
    >,
  ) => void;

  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

/**
 * Tạo ID cho notification.
 */
const generateNotificationId = (): string => {
  return `notification_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 9)}`;
};

export const useNotificationStore =
  create<NotificationState>()((set, get) => ({
    notifications: [],
    unreadCount: 0,

    /**
     * Thêm thông báo mới.
     * Giữ tối đa 50 thông báo gần nhất.
     */
    addNotification: (notification) => {
      const newNotification: AppNotification = {
        ...notification,
        id: generateNotificationId(),
        timestamp: new Date(),
        isRead: false,
      };

      const notifications = [
        newNotification,
        ...get().notifications,
      ].slice(0, 50);

      set({
        notifications,
        unreadCount: notifications.filter(
          (item) => !item.isRead,
        ).length,
      });
    },

    /**
     * Đánh dấu một thông báo đã đọc.
     */
    markAsRead: (id) => {
      const notifications = get().notifications.map(
        (notification) =>
          notification.id === id
            ? { ...notification, isRead: true }
            : notification,
      );

      set({
        notifications,
        unreadCount: notifications.filter(
          (item) => !item.isRead,
        ).length,
      });
    },

    /**
     * Đánh dấu toàn bộ thông báo đã đọc.
     */
    markAllAsRead: () => {
      set({
        notifications: get().notifications.map(
          (notification) => ({
            ...notification,
            isRead: true,
          }),
        ),
        unreadCount: 0,
      });
    },

    /**
     * Xóa một thông báo.
     */
    removeNotification: (id) => {
      const notifications = get().notifications.filter(
        (notification) => notification.id !== id,
      );

      set({
        notifications,
        unreadCount: notifications.filter(
          (item) => !item.isRead,
        ).length,
      });
    },

    /**
     * Xóa toàn bộ thông báo.
     */
    clearAll: () => {
      set({
        notifications: [],
        unreadCount: 0,
      });
    },
  }));