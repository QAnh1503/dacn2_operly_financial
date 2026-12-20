/**
 * Centralized navigation route names for ROMS Native.
 *
 * Unlike ROMS Web, React Native uses screen names instead of URL paths.
 * Every route used with navigation.navigate() must be registered
 * in the corresponding React Navigation navigator.
 */

export const ROUTES = {
  // ==========================================
  // PUBLIC / AUTH
  // ==========================================
  AUTH: {
    LOGIN: 'Login',
    REGISTER: 'Register',
    FORGOT_PASSWORD: 'ForgotPassword',
  },

  // ==========================================
  // CUSTOMER (QR)
  // ==========================================
  CLIENT: {
    ROOT: 'ClientHome',
    MENU: 'ClientMenu',
    CART: 'ClientCart',
    ORDER_STATUS: 'ClientOrderStatus',
  },

  RESERVATION: 'Reservation',

  // ==========================================
  // KITCHEN DASHBOARD (CHEF)
  // ==========================================
  KITCHEN: {
    ROOT: 'KitchenDashboard',
  },

  // ==========================================
  // CASHIER POS
  // ==========================================
  CASHIER: {
    ROOT: 'CashierDashboard',
    BILL: 'CashierBill',
    END_OF_DAY: 'CashierEndOfDay',
    HISTORY: 'CashierHistory',

    TABLE_STATUS: 'CashierTableStatus',
    REVENUE_AUDIT: 'CashierRevenueAudit',
  },
  // ==========================================
  // MANAGER / ADMIN
  // ==========================================
  MANAGER: {
    // Dashboard
    ROOT: 'ManagerHome',
    OVERVIEW: 'Overview',

    // Operations
    FLOOR_MAP: 'FloorMap',
    MENU: 'Menu',
    ORDERS: 'Orders',

    // HR
    HR: 'HR',
    EMPLOYEE_RECORDS: 'Employees',
    ATTENDANCE: 'Attendance',
    LEAVE_REQUESTS: 'LeaveRequests',
    SCHEDULING: 'Schedule',

    // Inventory
    INVENTORY: 'Inventory',
    SUPPLIERS: 'Suppliers',

    // Business
    PROMOTIONS: 'Promotions',
    LOYALTY: 'Loyalty',

    // Analytics
    ANALYTICS: 'Analytics',

    // Administration
    AUDIT_LOGS: 'AuditLogs',
    SETTINGS: 'Settings',
    USERS: 'Users',
  },
} as const;

/**
 * Route name types
 */
export type AuthRouteName =
  (typeof ROUTES.AUTH)[keyof typeof ROUTES.AUTH];

export type ClientRouteName =
  (typeof ROUTES.CLIENT)[keyof typeof ROUTES.CLIENT];

export type KitchenRouteName =
  (typeof ROUTES.KITCHEN)[keyof typeof ROUTES.KITCHEN];

export type CashierRouteName =
  (typeof ROUTES.CASHIER)[keyof typeof ROUTES.CASHIER];

export type ManagerRouteName =
  (typeof ROUTES.MANAGER)[keyof typeof ROUTES.MANAGER];
