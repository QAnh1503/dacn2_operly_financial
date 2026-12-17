import { BadRequestException, ConflictException, ForbiddenException, NotFoundException, ValidationPipe } from '@nestjs/common';
import { SetRolePermissionsDto, SetUserActiveDto } from '../dto/admin.dto.js';
import { describe, expect, it, vi } from 'vitest';
import { RoleName } from '../../../generated/prisma/enums.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { AdminService } from '../admin.service.js';

function makeService() {
  const prisma = {
    user: { findMany: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn(), count: vi.fn() },
    role: { findMany: vi.fn(), findUnique: vi.fn() }, permission: { findMany: vi.fn() },
    rolePermission: { deleteMany: vi.fn(), createMany: vi.fn() }, auditLog: { create: vi.fn() },
    $queryRaw: vi.fn(),
    $executeRaw: vi.fn().mockResolvedValue(1),
    $transaction: vi.fn(async (callback: (tx: typeof prisma) => unknown) => callback(prisma)),
  };
  return { service: new AdminService(prisma as unknown as PrismaService), prisma };
}

const admin: AuthenticatedUser = { userId: 'admin-id', email: null, phone: 'n/a', fullName: 'Admin', role: RoleName.ADMIN };
const restrictedPermissions = [
  'PAYMENT_VERIFY_TRANSFER',
  'RESERVATION_CANCEL_OWN',
];

describe('AdminService protection', () => {
  it('rechecks Admin access after waiting for the permission replacement lock', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ isActive: false, role: { name: RoleName.ADMIN } });
    await expect(service.setRolePermissions('role', { permissionCodes: [] }, admin)).rejects.toThrow(ForbiddenException);
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.user.findUnique.mock.invocationCallOrder[1]!);
    expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects duplicate grants and string boolean activation payloads', async () => {
    const pipe = new ValidationPipe({ transform: true, transformOptions: { enableImplicitConversion: true } });
    const body = { type: 'body' as const, metatype: SetUserActiveDto };
    await expect(pipe.transform({ isActive: 'false' }, body)).rejects.toThrow(BadRequestException);
    await expect(pipe.transform({ isActive: false }, body)).resolves.toMatchObject({ isActive: false });
    await expect(pipe.transform({ permissionCodes: ['MENU_VIEW', 'MENU_VIEW'] },
      { ...body, metatype: SetRolePermissionsDto })).rejects.toThrow(BadRequestException);
  });

  it.each(Object.values(RoleName).flatMap((role) =>
    ['ORDER_SERVE', 'BILL_CLOSE', 'WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE'].map((code) => ({ role, code }))))(
    'enforces approved role restriction for $role / $code before mapping writes', async ({ role, code }) => {
      const { service, prisma } = makeService();
      prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
      prisma.role.findUnique.mockResolvedValue({ id: 'role-id', name: role, rolePermissions: [] });
      prisma.permission.findMany.mockResolvedValue([{ id: 'permission-id', code }]);
      const result = service.setRolePermissions('role-id', { permissionCodes: [code] }, admin);
      const allowed = (code === 'ORDER_SERVE' && role === RoleName.WAITER) ||
        (code === 'BILL_CLOSE' && role === RoleName.CASHIER) ||
        (code.startsWith('WAITER_ASSIGNMENT_') && role === RoleName.MANAGER);
      if (allowed) {
        await expect(result).resolves.toMatchObject({ role, permissionCodes: [code] });
        expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
      } else {
        await expect(result).rejects.toBeInstanceOf(ForbiddenException);
        expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
        expect(prisma.rolePermission.createMany).not.toHaveBeenCalled();
        expect(prisma.auditLog.create).not.toHaveBeenCalled();
      }
    },
  );
  it('executes the transaction-scoped lock without decoding void before replacing and auditing the user role', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ id: 'target', isActive: true, roleId: 'chef-role', role: { name: RoleName.CHEF } });
    prisma.role.findUnique.mockResolvedValue({ id: 'customer-role', name: RoleName.CUSTOMER });
    prisma.user.update.mockResolvedValue({ id: 'target', role: { name: RoleName.CUSTOMER } });

    await expect(service.setRole('target', { roleId: 'customer-role' }, admin)).resolves.toEqual({
      id: 'target', role: { name: RoleName.CUSTOMER },
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
    expect(prisma.$executeRaw.mock.calls[0]![0].sql).toBe('SELECT pg_advisory_xact_lock(554492013)');
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.role.findUnique.mock.invocationCallOrder[0]!);
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.user.update.mock.invocationCallOrder[0]!);
    expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: 'target' }, data: { roleId: 'customer-role' }, select: expect.any(Object) });
    expect(prisma.auditLog.create).toHaveBeenCalledWith({ data: {
      userId: admin.userId, action: 'USER_ROLE_CHANGED', entityName: 'users', entityId: 'target',
      oldValues: { role: RoleName.CHEF }, newValues: { role: RoleName.CUSTOMER },
    } });
  });

  it('uses the same execute-only lock and audit transaction for activation changes', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ id: 'target', isActive: true, role: { name: RoleName.CHEF } });
    prisma.user.update.mockResolvedValue({ id: 'target', isActive: false });

    await service.setActive('target', { isActive: false }, admin);

    expect(prisma.$executeRaw).toHaveBeenCalledTimes(1);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.user.update.mock.invocationCallOrder[0]!);
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({
      action: 'USER_DEACTIVATED', oldValues: { isActive: true }, newValues: { isActive: false },
    }) }));
  });

  it('prevents replacing the last active Admin role after acquiring the lock', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ id: 'last-admin', isActive: true, roleId: 'admin-role', role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({ id: 'customer-role', name: RoleName.CUSTOMER });
    prisma.user.count.mockResolvedValue(1);

    await expect(service.setRole('last-admin', { roleId: 'customer-role' }, admin)).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.$executeRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.user.count.mock.invocationCallOrder[0]!);
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it.each([
    { isActive: false, role: { name: RoleName.ADMIN } },
    { isActive: true, role: { name: RoleName.MANAGER } },
    null,
  ])('rejects an inactive, unauthorized or absent database actor before mutation: %j', async (actor) => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue(actor);

    await expect(service.setRole('target', { roleId: 'customer-role' }, admin)).rejects.toBeInstanceOf(ForbiddenException);

    expect(prisma.$executeRaw).not.toHaveBeenCalled();
    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('propagates lock failure without updating or auditing a role', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    const failure = new Error('Lock failed');
    prisma.$executeRaw.mockRejectedValue(failure);

    await expect(service.setRole('target', { roleId: 'customer-role' }, admin)).rejects.toBe(failure);

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('rejects an unknown replacement role without updating or auditing the user', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ isActive: true, role: { name: RoleName.ADMIN } })
      .mockResolvedValueOnce({ id: 'target', isActive: true, roleId: 'chef-role', role: { name: RoleName.CHEF } });
    prisma.role.findUnique.mockResolvedValue(null);

    await expect(service.setRole('target', { roleId: 'missing-role' }, admin)).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.user.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('prevents deactivating the last active Admin', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ id: 'last-admin', isActive: true, role: { name: RoleName.ADMIN } });
    prisma.user.count.mockResolvedValue(1);
    await expect(service.setActive('last-admin', { isActive: false }, admin)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('keeps the ADMIN role administration permissions from being removed', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({ id: 'admin-role', name: RoleName.ADMIN, rolePermissions: [] });
    prisma.permission.findMany.mockResolvedValue([{ id: 'view', code: 'ROLE_MANAGE' }]);
    await expect(service.setRolePermissions('admin-role', { permissionCodes: ['ROLE_MANAGE'] }, admin)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
  });

  it.each(restrictedPermissions)('denies %s to an ineligible role without changing mappings', async (code) => {
    const role = RoleName.CASHIER;
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({
      id: 'cashier-role',
      name: role,
      rolePermissions: [{ permission: { code: 'SESSION_VIEW' } }],
    });
    prisma.permission.findMany.mockResolvedValue([{ id: 'blocked-id', code }]);

    await expect(
      service.setRolePermissions('cashier-role', { permissionCodes: [code] }, admin),
    ).rejects.toThrow(`Permissions unavailable to CASHIER: ${code}`);

    expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    expect(prisma.rolePermission.createMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('still assigns approved permissions transactionally and audits the change', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({
      id: 'manager-role',
      name: RoleName.MANAGER,
      rolePermissions: [{ permission: { code: 'SESSION_VIEW' } }],
    });
    prisma.permission.findMany.mockResolvedValue([{ id: 'menu-manage-id', code: 'MENU_MANAGE' }]);

    await expect(
      service.setRolePermissions('manager-role', { permissionCodes: ['MENU_MANAGE'] }, admin),
    ).resolves.toEqual({ roleId: 'manager-role', role: RoleName.MANAGER, permissionCodes: ['MENU_MANAGE'] });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.rolePermission.deleteMany).toHaveBeenCalledWith({ where: { roleId: 'manager-role' } });
    expect(prisma.rolePermission.createMany).toHaveBeenCalledWith({
      data: [{ roleId: 'manager-role', permissionId: 'menu-manage-id' }],
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        userId: admin.userId,
        action: 'ROLE_PERMISSIONS_CHANGED',
        oldValues: { permissionCodes: ['SESSION_VIEW'] },
        newValues: { permissionCodes: ['MENU_MANAGE'] },
      }),
    }));
  });

  it('rejects unknown permissions without changing mappings', async () => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({ id: 'manager-role', name: RoleName.MANAGER, rolePermissions: [] });
    prisma.permission.findMany.mockResolvedValue([]);

    await expect(
      service.setRolePermissions('manager-role', { permissionCodes: ['NOT_A_PERMISSION'] }, admin),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});

describe('Customer permission ceiling', () => {
  it.each(['MENU_MANAGE','INVENTORY_MANAGE','SHIFT_MANAGE','KITCHEN_MANAGE','ORDER_CREATE',
    'ADMIN_USER_MANAGE','PAYMENT_PROCESS','TABLE_STATUS_UPDATE','UNKNOWN'])('rejects %s before replacement', async code => {
    const { service, prisma } = makeService();
    prisma.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN } });
    prisma.role.findUnique.mockResolvedValue({ name: RoleName.CUSTOMER, rolePermissions: [] });
    prisma.permission.findMany.mockResolvedValue([{ id: 'a', code: 'MENU_VIEW' }, { id: 'b', code }]);
    await expect(service.setRolePermissions('id', { permissionCodes: ['MENU_VIEW',code] }, admin))
      .rejects.toThrow(ForbiddenException);
    expect(prisma.rolePermission.deleteMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });
});
