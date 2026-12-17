import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { PermissionGuard } from '../guards/permission.guard.js';

const REQUIRED = ['MENU_VIEW'];

function context(user?: { userId: string; role?: string; permissions?: string[] }) {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function makeGuard({
  role = 'MANAGER',
  codes = [],
  active = true,
  exists = true,
  required = REQUIRED,
}: { role?: string; codes?: string[]; active?: boolean; exists?: boolean; required?: string[] } = {}) {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(required),
  } as unknown as Reflector;
  const prisma = {
    user: {
      findUnique: vi.fn().mockResolvedValue(
        exists
          ? {
              isActive: active,
              role: { name: role, rolePermissions: codes.map((code) => ({ permission: { code } })) },
            }
          : null,
      ),
    },
  };
  return {
    guard: new PermissionGuard(reflector, prisma as unknown as PrismaService),
    prisma,
  };
}

describe('PermissionGuard', () => {
  it.each([
    ['ADMIN', ['ADMIN_USER_MANAGE']],
    ['MANAGER', ['MENU_VIEW']],
    ['CASHIER', ['MENU_VIEW']],
    ['CHEF', ['MENU_VIEW']],
    ['WAITER', ['MENU_VIEW']],
    ['CUSTOMER', ['MENU_VIEW']],
  ])('allows %s when the current database permission is present', async (role, codes) => {
    const { guard } = makeGuard({ role: String(role), codes: codes as string[], required: codes as string[] });
    await expect(guard.canActivate(context({ userId: 'user-1' }))).resolves.toBe(true);
  });

  it('rejects a missing authentication context with 401', async () => {
    const { guard } = makeGuard({ codes: ['MENU_VIEW'] });
    await expect(guard.canActivate(context())).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rejects an authenticated user without the required permission with 403', async () => {
    const { guard } = makeGuard();
    await expect(
      guard.canActivate(context({ userId: 'user-1', role: 'ADMIN', permissions: ['MENU_VIEW'] })),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('requires every permission when metadata lists multiple permissions', async () => {
    const { guard } = makeGuard({ codes: ['MENU_VIEW'], required: ['MENU_VIEW', 'ORDER_VIEW'] });
    await expect(guard.canActivate(context({ userId: 'user-1' }))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('accepts a user only when all required permissions are present', async () => {
    const { guard } = makeGuard({ codes: ['MENU_VIEW', 'ORDER_VIEW'], required: ['MENU_VIEW', 'ORDER_VIEW'] });
    await expect(guard.canActivate(context({ userId: 'user-1' }))).resolves.toBe(true);
  });

  it('rejects an inactive account with 401', async () => {
    const { guard } = makeGuard({ codes: ['MENU_VIEW'], active: false });
    await expect(guard.canActivate(context({ userId: 'user-1' }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('observes a permission removed after token issuance', async () => {
    const { guard, prisma } = makeGuard({ codes: [] });
    await expect(guard.canActivate(context({ userId: 'user-1' }))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.user.findUnique).toHaveBeenCalledTimes(1);
  });

  it('fails closed when permission metadata is absent', async () => {
    const reflector = { getAllAndOverride: vi.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const guard = new PermissionGuard(reflector, {} as never);
    await expect(guard.canActivate(context({ userId: 'user-1' }))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
