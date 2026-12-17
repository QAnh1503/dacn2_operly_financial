import { describe, expect, it } from 'vitest';
import { RoleName } from '../generated/prisma/enums.js';
import {
  buildRolePermissionsMapping,
  MIGRATION_PERMISSION_DEFINITIONS,
  MIGRATION_ROLE_PERMISSIONS,
  UNRESOLVED_PERMISSION_CODES,
} from './seed-role-permissions.js';

const migrationCodes = MIGRATION_PERMISSION_DEFINITIONS.map(({ code }) => code);
const legacyPermissionCodes = [
  'STAFF_VIEW', 'STAFF_MANAGE',
  'TABLE_VIEW', 'TABLE_MANAGE', 'TABLE_STATUS_UPDATE',
  'MENU_VIEW', 'MENU_MANAGE',
  'INVENTORY_VIEW', 'INVENTORY_MANAGE', 'RECIPE_MANAGE',
  'ORDER_VIEW', 'ORDER_CREATE', 'ORDER_CANCEL',
  'KITCHEN_VIEW', 'KITCHEN_MANAGE',
  'BILL_VIEW', 'BILL_CREATE', 'PAYMENT_PROCESS', 'REFUND_PROCESS', 'PROMOTION_MANAGE',
  'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST', 'LEAVE_APPROVE',
  'RESERVATION_VIEW', 'RESERVATION_CREATE', 'RESERVATION_MANAGE',
  'REPORT_VIEW', 'ANALYTICS_VIEW',
];
const expectedMigrationRolePermissions: Record<RoleName, string[]> = {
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

describe('seed role permission mapping', () => {
  it('defines every migration permission exactly once', () => {
    expect(new Set(migrationCodes).size).toBe(migrationCodes.length);
    expect(new Set(migrationCodes)).toEqual(new Set([
      'ROLE_MANAGE',
      'PERMISSION_MANAGE',
      'WAITER_ASSIGNMENT_VIEW',
      'WAITER_ASSIGNMENT_MANAGE',
      'SESSION_VIEW',
      'SESSION_MANAGE',
      'ORDER_CANCEL_OWN',
      'RESERVATION_CANCEL_OWN',
      'REFUND_REQUEST',
      'REFUND_APPROVE',
      'REFUND_EXECUTE',
      'PAYMENT_VERIFY_TRANSFER',
      'BILL_CLOSE',
      'ORDER_SERVE',
      'ATTENDANCE_CORRECT',
      'MENU_AVAILABILITY_MANAGE',
      'ADMIN_USER_MANAGE',
      'ORDER_CREATE_CUSTOMER',
      'SHIFT_VIEW',
      'SHIFT_MANAGE',
      'ATTENDANCE_SELF',
      'ATTENDANCE_VIEW',
    ]));
  });

  it('reproduces approved source mapping intent including Batch 9.5', () => {
    const mapping = buildRolePermissionsMapping(migrationCodes);
    const migrationSet = new Set(migrationCodes);

    expect(MIGRATION_ROLE_PERMISSIONS).toEqual(expectedMigrationRolePermissions);
    for (const roleName of Object.values(RoleName)) {
      expect(mapping[roleName].filter((code) => migrationSet.has(code)).sort()).toEqual(
        [...expectedMigrationRolePermissions[roleName]].sort(),
      );
    }
  });

  it('assigns the approved operations exclusively to the designated roles', () => {
    const mapping = buildRolePermissionsMapping([...legacyPermissionCodes, ...migrationCodes]);
    expect(UNRESOLVED_PERMISSION_CODES.size).toBe(0);
    for (const r of Object.values(RoleName)) {
      expect(mapping[r].includes('PAYMENT_VERIFY_TRANSFER')).toBe(r === RoleName.MANAGER);
      expect(mapping[r].includes('RESERVATION_CANCEL_OWN')).toBe(r === RoleName.CUSTOMER);
      expect(mapping[r].includes('REFUND_EXECUTE')).toBe(r === RoleName.CASHIER);
      expect(mapping[r].includes('REFUND_APPROVE')).toBe(r === RoleName.MANAGER);
    }
  });

  it.each(Object.values(RoleName))('restricts assignments, serving and closure even for catch-all role %s', (role) => {
    const mapping = buildRolePermissionsMapping([...legacyPermissionCodes, ...migrationCodes]);
    expect(mapping[role].includes('WAITER_ASSIGNMENT_VIEW')).toBe(role === RoleName.MANAGER);
    expect(mapping[role].includes('WAITER_ASSIGNMENT_MANAGE')).toBe(role === RoleName.MANAGER);
    expect(mapping[role].includes('ORDER_SERVE')).toBe(role === RoleName.WAITER);
    expect(mapping[role].includes('BILL_CLOSE')).toBe(role === RoleName.CASHIER);
  });

  it('does not manufacture a grant when its permission row is unavailable', () => {
    const mapping = buildRolePermissionsMapping(migrationCodes.filter((code) => code !== 'ORDER_SERVE'));
    expect(mapping.WAITER).not.toContain('ORDER_SERVE');
  });

  it('preserves the Batch 2A corrections and existing base role mappings', () => {
    const mapping = buildRolePermissionsMapping([...legacyPermissionCodes, ...migrationCodes]);
    const isBasePermission = (code: string) => !migrationCodes.includes(code);

    expect(mapping[RoleName.ADMIN]).not.toContain('RESERVATION_CREATE');
    expect(mapping[RoleName.WAITER]).not.toContain('KITCHEN_VIEW');
    expect(mapping[RoleName.WAITER]).not.toContain('RESERVATION_CREATE');
    expect(mapping[RoleName.MANAGER]).toContain('KITCHEN_MANAGE');
    expect(mapping[RoleName.CUSTOMER]).toContain('RESERVATION_CREATE');
    expect(mapping[RoleName.MANAGER]).toContain('KITCHEN_VIEW');
    expect(mapping[RoleName.CHEF]).toContain('KITCHEN_MANAGE');

    expect(mapping[RoleName.ADMIN].filter(isBasePermission).sort()).toEqual(
      [],
    );
    expect(mapping[RoleName.MANAGER].filter(isBasePermission).sort()).toEqual([
      'STAFF_VIEW',
      'TABLE_VIEW', 'TABLE_MANAGE', 'TABLE_STATUS_UPDATE',
      'MENU_VIEW', 'MENU_MANAGE',
      'INVENTORY_VIEW', 'INVENTORY_MANAGE', 'RECIPE_MANAGE',
      'ORDER_VIEW', 'ORDER_CREATE', 'ORDER_CANCEL',
      'KITCHEN_VIEW', 'KITCHEN_MANAGE',
      'BILL_VIEW', 'REFUND_PROCESS', 'PROMOTION_MANAGE',
      'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST', 'LEAVE_APPROVE',
      'RESERVATION_VIEW', 'RESERVATION_MANAGE',
      'REPORT_VIEW', 'ANALYTICS_VIEW',
    ].sort());
    expect(mapping[RoleName.CASHIER].filter(isBasePermission).sort()).toEqual([
      'TABLE_VIEW', 'MENU_VIEW', 'ORDER_VIEW',
      'BILL_VIEW', 'BILL_CREATE', 'PAYMENT_PROCESS',
      'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
    ].sort());
    expect(mapping[RoleName.CHEF].filter(isBasePermission).sort()).toEqual([
      'MENU_VIEW', 'INVENTORY_VIEW',
      'ORDER_VIEW', 'KITCHEN_VIEW', 'KITCHEN_MANAGE',
      'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
    ].sort());
    expect(mapping[RoleName.WAITER].filter(isBasePermission).sort()).toEqual([
      'TABLE_VIEW', 'TABLE_STATUS_UPDATE', 'MENU_VIEW',
      'ORDER_VIEW', 'ORDER_CREATE',
      'RESERVATION_VIEW',
      'ATTENDANCE_CHECKIN', 'LEAVE_REQUEST',
    ].sort());
    expect(mapping[RoleName.CUSTOMER].filter(isBasePermission).sort()).toEqual([
      'MENU_VIEW', 'RESERVATION_VIEW', 'RESERVATION_CREATE', 'ORDER_VIEW',
    ].sort());
  });
});
