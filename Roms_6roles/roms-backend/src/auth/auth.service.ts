import {
  BadRequestException,
  Injectable,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import type { RoleName } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { permissionAllowedForRole } from './permission-policy.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { JwtPayload } from './strategies/jwt.strategy.js';

export interface AuthUserSummary {
  id: string;
  email: string | null;
  phone: string;
  fullName: string;
  avatarUrl: string | null;
  role: RoleName;
}

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  user: AuthUserSummary;
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException('Password exceeds 72 bytes');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    try {
      return await this.prisma.$transaction(async tx => {
        const user = await tx.user.create({
          data: { fullName: dto.fullName.trim(), phone: dto.phone, email: dto.email,
            passwordHash, role: { connect: { name: 'CUSTOMER' } } },
          select: { id: true },
        });
        await tx.auditLog.create({ data: { userId: user.id, entityId: user.id,
          entityName: 'users', action: 'CUSTOMER_REGISTERED' } });
        return user;
      });
    } catch (error) {
      if ((error as { code?: string })?.code === 'P2002') {
        throw new ConflictException('Registration details already in use');
      }
      throw error;
    }
  }

  async login(
    dto: LoginDto,
    meta?: { ipAddress?: string; deviceInfo?: string },
  ): Promise<AuthTokensResponse> {
    const email = dto.email?.trim();
    const phone = dto.phone?.trim();

    if (!email && !phone) {
      throw new BadRequestException('Either email or phone must be provided');
    }

    const user = await this.prisma.user.findFirst({
      where: email ? { email } : { phone },
      include: { role: true },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Account is disabled');
    }

    const passwordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    return this.issueTokenPair(user, meta);
  }

  async refresh(
    rawRefreshToken: string,
    meta?: { ipAddress?: string; deviceInfo?: string },
  ): Promise<AuthTokensResponse> {
    const tokenHash = hashToken(rawRefreshToken);

    const stored = await this.prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: {
        user: {
          include: { role: true },
        },
      },
    });

    if (!stored || !stored.user.isActive) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    return this.prisma.$transaction(async tx => {
      const now = new Date();
      const consumed = await tx.refreshToken.updateMany({
        where: { id: stored.id, revokedAt: null, expiresAt: { gt: now } },
        data: { revokedAt: now },
      });
      if (consumed.count !== 1) throw new UnauthorizedException('Invalid or expired refresh token');
      return this.issueTokenPair(stored.user, meta, tx);
    });
  }

  async logout(userId: string, rawRefreshToken?: string): Promise<{ success: boolean }> {
    const now = new Date();
    if (rawRefreshToken) {
      await this.prisma.refreshToken.updateMany({
        where: {
          userId,
          tokenHash: hashToken(rawRefreshToken),
          revokedAt: null,
        },
        data: { revokedAt: now },
      });
    } else {
      await this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      });
    }

    return { success: true };
  }

  private async readCustomerLoyalty(userId: string): Promise<{
    loyaltyTier: string | null;
    loyaltyPoints: number | null;
  }> {
    const prismaWithRaw = this.prisma as unknown as {
      $queryRaw?: <T>(strings: TemplateStringsArray, ...values: unknown[]) => Promise<T>;
    };
    if (typeof prismaWithRaw.$queryRaw !== 'function') {
      return { loyaltyTier: null, loyaltyPoints: null };
    }
    try {
      const rows = await prismaWithRaw.$queryRaw<
        Array<{ loyalty_tier: string | null; loyalty_points: number | null }>
      >`SELECT loyalty_tier::text AS loyalty_tier, loyalty_points FROM users WHERE id = ${userId}::uuid LIMIT 1`;
      const row = rows[0];
      return {
        loyaltyTier: row?.loyalty_tier ?? null,
        loyaltyPoints: typeof row?.loyalty_points === 'number' ? row.loyalty_points : null,
      };
    } catch {
      return { loyaltyTier: null, loyaltyPoints: null };
    }
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: {
          include: {
            rolePermissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account not found or inactive');
    }

    const loyalty = await this.readCustomerLoyalty(userId);

    return {
      id: user.id,
      email: user.email,
      phone: user.phone,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      loyaltyTier: loyalty.loyaltyTier,
      loyaltyPoints: loyalty.loyaltyPoints,
      isVip: null as boolean | null,
      role: user.role.name,
      permissions: user.role.rolePermissions.map((rp) => rp.permission.code)
        .filter(code => permissionAllowedForRole(code, user.role.name)),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const data = {
      ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
      ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
      ...(dto.email !== undefined
        ? { email: dto.email === null ? null : dto.email.trim().toLowerCase() }
        : {}),
    };

    if (!Object.keys(data).length) {
      throw new BadRequestException('At least one profile field is required');
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data,
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
          avatarUrl: true,
          isActive: true,
          createdAt: true,
          updatedAt: true,
          role: { select: { name: true } },
        },
      });
      const loyalty = await this.readCustomerLoyalty(userId);
      return {
        ...user,
        ...loyalty,
        isVip: null as boolean | null,
        role: user.role.name,
      };
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'P2002') throw new ConflictException('Email or phone is already in use');
      if (code === 'P2025') throw new NotFoundException('Account not found');
      throw error;
    }
  }

  private async issueTokenPair(
    user: {
      id: string;
      email: string | null;
      phone: string;
      fullName: string;
      avatarUrl: string | null;
      role: { name: RoleName };
    },
    meta?: { ipAddress?: string; deviceInfo?: string },
    db: Pick<PrismaService, 'refreshToken'> = this.prisma,
  ): Promise<AuthTokensResponse> {
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    const refreshToken = randomBytes(48).toString('hex');
    const refreshDays = Number(process.env.JWT_REFRESH_EXPIRES_DAYS || 7);
    const expiresAt = new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);

    await db.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(refreshToken),
        deviceInfo: meta?.deviceInfo,
        ipAddress: meta?.ipAddress,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        role: user.role.name,
      },
    };
  }
}
