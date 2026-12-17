import { useAuth } from '@/hooks/useAuth'
import {
  UserRole,
  MANAGER_ROLES,
  STAFF_ROLES,
} from '@/constants/roles'

export function usePermission() {
  const { user, hasRole } = useAuth()

  return {
    isAdmin: hasRole(UserRole.ADMIN),
    isManager: hasRole(UserRole.MANAGER),
    isChef: hasRole(UserRole.CHEF),
    isWaiter: hasRole(UserRole.WAITER),
    isCashier: hasRole(UserRole.CASHIER),
    isCustomer: hasRole(UserRole.CUSTOMER),

    isManagerOrAbove: hasRole(MANAGER_ROLES),
    isStaff: hasRole(STAFF_ROLES),

    canManageMenu: hasRole(MANAGER_ROLES),
    canManageInventory: hasRole(MANAGER_ROLES),
    canManageHR: hasRole(MANAGER_ROLES),
    canViewAnalytics: hasRole(MANAGER_ROLES),
    canRefundOrder: hasRole(MANAGER_ROLES),
    canProcessPayment: hasRole([
      UserRole.CASHIER,
      ...MANAGER_ROLES,
    ]),
    canUpdateKitchenStatus: hasRole([
      UserRole.CHEF,
      ...MANAGER_ROLES,
    ]),
    canManageTables: hasRole([
      UserRole.WAITER,
      ...MANAGER_ROLES,
    ]),
    canViewAuditLogs: hasRole([UserRole.ADMIN]),
    canManageAccounts: hasRole([UserRole.ADMIN]),

    user,
    hasRole,
  }
}
