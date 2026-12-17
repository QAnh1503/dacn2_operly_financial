import { RoleName } from '../generated/prisma/enums.js';

export const UNRESOLVED_PERMISSION_CODES: ReadonlySet<string> = new Set<string>();

export const MIGRATION_ROLE_PERMISSIONS: Record<RoleName, readonly string[]> = {
  [RoleName.ADMIN]: [
    'ROLE_MANAGE', 'PERMISSION_MANAGE', 'ADMIN_USER_MANAGE',
  ],
  [RoleName.MANAGER]: [
    'WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE', 'REFUND_APPROVE', 'PAYMENT_VERIFY_TRANSFER',
    'SESSION_VIEW', 'SESSION_MANAGE', 'ATTENDANCE_CORRECT',
    'MENU_AVAILABILITY_MANAGE',
    'SHIFT_VIEW', 'SHIFT_MANAGE', 'ATTENDANCE_SELF', 'ATTENDANCE_VIEW',
  ],
  [RoleName.CASHIER]: [
    'SESSION_VIEW', 'REFUND_REQUEST', 'SHIFT_VIEW', 'ATTENDANCE_SELF', 'BILL_CLOSE', 'REFUND_EXECUTE',
  ],
  [RoleName.CHEF]: [
    'SESSION_VIEW', 'MENU_AVAILABILITY_MANAGE', 'SHIFT_VIEW', 'ATTENDANCE_SELF',
  ],
  [RoleName.WAITER]: [
    'SESSION_VIEW', 'SESSION_MANAGE', 'SHIFT_VIEW', 'ATTENDANCE_SELF', 'ORDER_SERVE',
  ],
  [RoleName.CUSTOMER]: ['ORDER_CREATE_CUSTOMER', 'ORDER_CANCEL_OWN', 'RESERVATION_CANCEL_OWN'],
};

export const baseRolePermissions: Record<RoleName, string[]> = {
  [RoleName.ADMIN]: [],
  [RoleName.MANAGER]: [
    'STAFF_VIEW',
    'TABLE_VIEW', 'TABLE_MANAGE', 'TABLE_STATUS_UPDATE',
    'MENU_VIEW', 'MENU_MANAGE',
    'INVENTORY_VIEW', 'INVENTORY_MANAGE', 'RECIPE_MANAGE',
    'ORDER_VIEW', 'ORDER_CREATE', 'ORDER_CANCEL',
    'KITCHEN_VIEW', 'KITCHEN_MANAGE',
    'BILL_VIEW', 'REFUND_PROCESS', 'PROMOTION_MANAGE',
    'ATTENDANCE_CHECKIN', 'SHIFT_VIEW', 'LEAVE_REQUEST', 'LEAVE_APPROVE',
    'RESERVATION_VIEW', 'RESERVATION_MANAGE',
    'REPORT_VIEW', 'ANALYTICS_VIEW',
  ],
  [RoleName.CASHIER]: [
    'TABLE_VIEW', 'MENU_VIEW', 'ORDER_VIEW',
    'BILL_VIEW', 'BILL_CREATE', 'PAYMENT_PROCESS',
    'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
  ],
  [RoleName.CHEF]: [
    'MENU_VIEW', 'INVENTORY_VIEW',
    'ORDER_VIEW', 'KITCHEN_VIEW', 'KITCHEN_MANAGE',
    'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
  ],
  [RoleName.WAITER]: [
    'TABLE_VIEW', 'TABLE_STATUS_UPDATE', 'MENU_VIEW',
    'ORDER_VIEW', 'ORDER_CREATE',
    'RESERVATION_VIEW',
    'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
  ],
  [RoleName.CUSTOMER]: [
    'MENU_VIEW', 'RESERVATION_VIEW', 'RESERVATION_CREATE', 'ORDER_VIEW',
  ],
};

// One upper bound for seed intent, the editor, live guards and profiles.
// Eligibility alone never grants access. The stored mapping must exist too.
export function permissionAllowedForRole(code: string, role: RoleName): boolean {
  return Object.values(RoleName).includes(role) && !UNRESOLVED_PERMISSION_CODES.has(code) &&
    (baseRolePermissions[role].includes(code) || MIGRATION_ROLE_PERMISSIONS[role].includes(code));
}
