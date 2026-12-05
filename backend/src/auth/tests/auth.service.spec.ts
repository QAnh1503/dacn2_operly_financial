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
    user: { findFirst: ReturnType<typeof vi.fn>; findUnique: ReturnType<typeof vi.fn> };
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
      user: { findFirst: vi.fn(), findUnique: vi.fn() },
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
});
