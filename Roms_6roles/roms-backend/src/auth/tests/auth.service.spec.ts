import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoleName } from '../../generated/prisma/enums.js';
import type { PrismaService } from '../../prisma/prisma.service.js';
import { AuthService } from '../auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: {
    user: { findFirst: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
    refreshToken: {
      create: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
    };
  };
  let jwtServiceMock: { signAsync: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    prismaMock = {
      user: { findFirst: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
      refreshToken: {
        create: vi.fn(),
        findFirst: vi.fn(),
        update: vi.fn(),
        updateMany: vi.fn(),
      },
    };
    jwtServiceMock = {
      signAsync: vi.fn().mockResolvedValue('signed-jwt-token'),
    };
    service = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtServiceMock as unknown as JwtService,
    );
  });

  it('never advertises stale operational grants in an Admin profile', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isActive: true, role: { name: RoleName.ADMIN,
      rolePermissions: ['ADMIN_USER_MANAGE','BILL_VIEW','REFUND_APPROVE','REFUND_EXECUTE','REPORT_VIEW']
        .map(code => ({ permission: { code } })) } });
    expect((await service.getProfile('admin')).permissions).toEqual(['ADMIN_USER_MANAGE']);
  });

  it('throws BadRequestException when neither email nor phone is provided', async () => {
    await expect(service.login({ password: 'Password123@' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('throws UnauthorizedException for invalid password', async () => {
    const hash = await bcrypt.hash('Password123@', 4);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'manager@operly.com',
      phone: '0902000002',
      fullName: 'Manager',
      avatarUrl: null,
      passwordHash: hash,
      isActive: true,
      role: { name: RoleName.MANAGER },
    });

    await expect(
      service.login({ email: 'manager@operly.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('returns access and refresh tokens when credentials are valid', async () => {
    const hash = await bcrypt.hash('Password123@', 4);
    prismaMock.user.findFirst.mockResolvedValue({
      id: 'user-1',
      email: 'manager@operly.com',
      phone: '0902000002',
      fullName: 'Manager',
      avatarUrl: null,
      passwordHash: hash,
      isActive: true,
      role: { name: RoleName.MANAGER },
    });
    prismaMock.refreshToken.create.mockResolvedValue({ id: 'rt-1' });

    const result = await service.login({
      email: 'manager@operly.com',
      password: 'Password123@',
    });

    expect(result.accessToken).toBe('signed-jwt-token');
    expect(result.tokenType).toBe('Bearer');
    expect(result.refreshToken).toBeTruthy();
    expect(result.user.role).toBe(RoleName.MANAGER);
    expect(prismaMock.refreshToken.create).toHaveBeenCalledOnce();
  });

  it('does not issue a second token pair after losing a concurrent refresh', async () => {
    prismaMock.refreshToken.findFirst.mockResolvedValue({
      id: 'previous', user: { id: 'customer', isActive: true, role: { name: RoleName.CUSTOMER } },
    });
    prismaMock.refreshToken.updateMany.mockResolvedValue({ count: 0 });
    Object.assign(prismaMock, { $transaction: (work: (tx: typeof prismaMock) => unknown) => work(prismaMock) });
    await expect(service.refresh('already-consumed')).rejects.toThrow(UnauthorizedException);
    expect(prismaMock.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { id: 'previous', revokedAt: null, expiresAt: { gt: expect.any(Date) } },
      data: { revokedAt: expect.any(Date) },
    });
    expect(prismaMock.refreshToken.create).not.toHaveBeenCalled();
    expect(jwtServiceMock.signAsync).not.toHaveBeenCalled();
  });
});

describe('customer registration', () => {
  const dto = { phone: '0123456789', fullName: 'Fixture', email: 'fixture@example.com', password: 'only-a-fixture', role: 'ADMIN' };
  it('persists only a customer and an actor audit, never credentials in the response', async () => {
    const tx = { user: { create: vi.fn().mockResolvedValue({ id: 'new' }) }, auditLog: { create: vi.fn() } };
    const service = new AuthService({ $transaction: (fn: any) => fn(tx) } as any, {} as JwtService);
    expect(await service.register(dto)).toEqual({ id: 'new' });
    const data = tx.user.create.mock.calls[0][0].data;
    expect(data.role.connect.name).toBe('CUSTOMER');
    expect(data.email).toBe(dto.email);
    expect(await bcrypt.compare(dto.password, data.passwordHash)).toBe(true);
    expect(tx.auditLog.create).toHaveBeenCalledWith({ data: { userId: 'new', entityId: 'new', entityName: 'users', action: 'CUSTOMER_REGISTERED' } });
  });

  it('rejects bcrypt byte truncation before writing', async () => {
    const service = new AuthService({} as PrismaService, {} as JwtService);
    await expect(service.register({ ...dto, password: 'đ'.repeat(37) })).rejects.toThrow(BadRequestException);
  });
});

describe('authenticated profile updates', () => {
  it('returns active status, timestamps, and DB loyalty fields in getProfile without fabricating VIP', async () => {
    const now = new Date();
    const prismaMock = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'customer-id',
          email: 'customer@example.com',
          phone: '0987654321',
          fullName: 'Customer Name',
          avatarUrl: null,
          isActive: true,
          createdAt: now,
          updatedAt: now,
          role: {
            name: RoleName.CUSTOMER,
            rolePermissions: [{ permission: { code: 'RESERVATION_VIEW' } }],
          },
        }),
      },
      $queryRaw: vi.fn().mockResolvedValue([{ loyalty_tier: 'SILVER', loyalty_points: 31 }]),
    };
    const service = new AuthService(prismaMock as unknown as PrismaService, {} as JwtService);

    const profile = await service.getProfile('customer-id');

    expect(profile).toEqual({
      id: 'customer-id',
      email: 'customer@example.com',
      phone: '0987654321',
      fullName: 'Customer Name',
      avatarUrl: null,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      loyaltyTier: 'SILVER',
      loyaltyPoints: 31,
      isVip: null,
      role: RoleName.CUSTOMER,
      permissions: ['RESERVATION_VIEW'],
    });
    expect(profile).not.toHaveProperty('passwordHash');
  });

  it('updates only the current user fields and normalizes email without exposing credentials', async () => {
    const prismaMock = {
      user: { update: vi.fn() },
      $queryRaw: vi.fn().mockResolvedValue([{ loyalty_tier: 'SILVER', loyalty_points: 0 }]),
    };
    const service = new AuthService(prismaMock as unknown as PrismaService, {} as JwtService);
    const updated = {
      id: 'customer-id', fullName: 'New Name', phone: '0123456789', email: 'person@example.com',
      avatarUrl: null, isActive: true, createdAt: new Date(), updatedAt: new Date(),
      role: { name: RoleName.CUSTOMER },
    };
    prismaMock.user.update.mockResolvedValue(updated);

    const result = await service.updateProfile('customer-id', {
      fullName: ' New Name ', phone: ' 0123456789 ', email: ' Person@Example.com ',
    });

    expect(prismaMock.user.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'customer-id' },
      data: { fullName: 'New Name', phone: '0123456789', email: 'person@example.com' },
    }));
    expect(result).toEqual({
      ...updated,
      loyaltyTier: 'SILVER',
      loyaltyPoints: 0,
      isVip: null,
      role: RoleName.CUSTOMER,
    });
    expect(result).not.toHaveProperty('passwordHash');
  });
});
