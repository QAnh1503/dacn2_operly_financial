import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { permissionAllowedForRole } from '../permission-policy.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../decorators/current-user.decorator.js';
import { REQUIRED_PERMISSIONS_KEY } from '../decorators/permissions.decorator.js';

type PermissionRequest = { user?: AuthenticatedUser };

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const required = this.reflector.getAllAndOverride<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!required?.length || required.some((permission) => !permission.trim())) {
      throw new ForbiddenException('Protected endpoint has no valid permission policy');
    }

    const request = context.switchToHttp().getRequest<PermissionRequest>();
    const userId = request.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('Authentication is required');
    }

    // Resolve authorization from current database state on every request. Neither
    // role nor permission claims supplied in a token/request are trusted here.
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        isActive: true,
        role: {
          select: {
            name: true,
            rolePermissions: {
              select: { permission: { select: { code: true } } },
            },
          },
        },
      },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Account is inactive or no longer exists');
    }

    const granted = new Set(
      user.role.rolePermissions.map(({ permission }) => permission.code),
    );
    if (!required.every((permission) => granted.has(permission) && permissionAllowedForRole(permission, user.role.name))) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
