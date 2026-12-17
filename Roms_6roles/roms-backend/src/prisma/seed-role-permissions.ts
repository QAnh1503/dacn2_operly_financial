import { RoleName } from '../generated/prisma/enums.js';
import { baseRolePermissions, MIGRATION_ROLE_PERMISSIONS, permissionAllowedForRole } from '../auth/permission-policy.js';
export { UNRESOLVED_PERMISSION_CODES } from '../auth/permission-policy.js';

export const MIGRATION_PERMISSION_DEFINITIONS: Array<{
  code: string;
  name: string;
  description: string;
}> = [
  { code: 'ROLE_MANAGE', name: 'Manage Roles', description: 'Create and update role assignments through administrative APIs' },
  { code: 'PERMISSION_MANAGE', name: 'Manage Permissions', description: 'Manage role permission assignments through administrative APIs' },
  { code: 'WAITER_ASSIGNMENT_VIEW', name: 'View Waiter Assignments', description: 'View waiter to table assignments within authorized scope' },
  { code: 'WAITER_ASSIGNMENT_MANAGE', name: 'Manage Waiter Assignments', description: 'Create and end waiter to table assignments' },
  { code: 'SESSION_VIEW', name: 'View Dining Sessions', description: 'View dining session information within authorized scope' },
  { code: 'SESSION_MANAGE', name: 'Manage Dining Sessions', description: 'Perform authorized dining session lifecycle operations' },
  { code: 'ORDER_CANCEL_OWN', name: 'Cancel Own Orders', description: 'Cancel an order owned by the authenticated customer' },
  { code: 'RESERVATION_CANCEL_OWN', name: 'Cancel Own Reservations', description: 'Cancel a reservation owned by the authenticated customer' },
  { code: 'REFUND_REQUEST', name: 'Request Refunds', description: 'Submit a refund request for Manager review' },
  { code: 'REFUND_APPROVE', name: 'Approve Refunds', description: 'Approve or reject refund requests' },
  { code: 'REFUND_EXECUTE', name: 'Execute Refunds', description: 'Execute an approved refund' },
  { code: 'PAYMENT_VERIFY_TRANSFER', name: 'Verify Bank Transfers', description: 'Verify a bank transfer payment' },
  { code: 'BILL_CLOSE', name: 'Close Bills', description: 'Close a bill after payment and session policy checks' },
  { code: 'ORDER_SERVE', name: 'Serve Order Items', description: 'Serve whole ready order-item lines on tables assigned to the authenticated Waiter' },
  { code: 'ATTENDANCE_CORRECT', name: 'Correct Attendance', description: 'Correct attendance records with an audit trail' },
  { code: 'MENU_AVAILABILITY_MANAGE', name: 'Manage Menu Availability', description: 'Update menu item availability for operational use' },
  { code: 'ADMIN_USER_MANAGE', name: 'Manage Users and Access', description: 'Manage users, roles, and administrative access' },
  { code: 'ORDER_CREATE_CUSTOMER', name: 'Create Customer Orders', description: 'Create a Customer-owned order for a verified QR table session' },
  { code: 'SHIFT_VIEW', name: 'View Shifts', description: 'View shift schedules and own assignments' },
  { code: 'SHIFT_MANAGE', name: 'Manage Shift Assignments', description: 'Assign staff to existing shifts' },
  { code: 'ATTENDANCE_SELF', name: 'Record Own Attendance', description: 'Check in and out for own shift assignments' },
  { code: 'ATTENDANCE_VIEW', name: 'View Attendance', description: 'View attendance within authorized scope' },
];

/** Approved source mapping intent, including Batch 9.5; never applies database grants. */
export { MIGRATION_ROLE_PERMISSIONS };

const migrationPermissionCodes = new Set(
  MIGRATION_PERMISSION_DEFINITIONS.map(({ code }) => code),
);

export function buildRolePermissionsMapping(
  allPermissionCodes: readonly string[],
): Record<RoleName, string[]> {
  const availableCodes = new Set(allPermissionCodes);
  const mapping: Record<RoleName, string[]> = { ...baseRolePermissions };

  for (const roleName of Object.values(RoleName)) {
    const baseCodes = mapping[roleName].filter(
      (code) => !migrationPermissionCodes.has(code),
    );
    const migrationCodes = MIGRATION_ROLE_PERMISSIONS[roleName].filter(
      (code) => availableCodes.has(code),
    );
    mapping[roleName] = [...new Set([...baseCodes, ...migrationCodes])].filter(
      (code) => permissionAllowedForRole(code, roleName),
    );
  }

  return mapping;
}
