import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RoleName } from '../../generated/prisma/enums.js';
import { RolesGuard } from '../guards/roles.guard.js';

function createContext(role?: RoleName): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { role } : undefined }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no roles metadata is defined', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(RoleName.CASHIER))).toBe(true);
  });

  it('allows access when user has one of the required roles', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([RoleName.ADMIN, RoleName.MANAGER]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(RoleName.MANAGER))).toBe(true);
  });

  it('throws ForbiddenException when user lacks required role', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue([RoleName.ADMIN, RoleName.MANAGER]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(RoleName.CASHIER))).toThrow(
      ForbiddenException,
    );
  });
});
