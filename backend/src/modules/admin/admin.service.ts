import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RoleName } from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { ListUsersDto, PageDto, SetRolePermissionsDto, SetUserActiveDto, SetUserRoleDto } from './dto/admin.dto.js';
import { permissionAllowedForRole, UNRESOLVED_PERMISSION_CODES } from '../../auth/permission-policy.js';

const userSelect = {
  id: true, phone: true, email: true, fullName: true, avatarUrl: true, isActive: true, createdAt: true, updatedAt: true,
  role: { select: { id: true, name: true, description: true } },
} satisfies Prisma.UserSelect;

const adminLockSql = Prisma.sql`SELECT pg_advisory_xact_lock(554492013)`;
const protectedAdminPermissions = ['ADMIN_USER_MANAGE', 'ROLE_MANAGE', 'PERMISSION_MANAGE'];

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async auditLogs({ page = 1, pageSize = 25 }: PageDto, actor: AuthenticatedUser) {
    await this.assertAdmin(this.prisma, actor.userId);
    // Audit metadata only. Payloads can contain business records or secrets.
    const items = await this.prisma.auditLog.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * pageSize, take: pageSize,
      select: { id: true, userId: true, action: true, entityName: true, entityId: true, createdAt: true },
    });
    return { items, page, pageSize };
  }

  async listUsers(dto: ListUsersDto, actor: AuthenticatedUser) {
    await this.assertAdmin(this.prisma, actor.userId);
    const page = dto.page || 1;
    const pageSize = dto.pageSize || 25;
    const where = dto.roleId ? { roleId: dto.roleId } : undefined;
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({ where, orderBy: [{ fullName: 'asc' }, { id: 'asc' }], skip: (page - 1) * pageSize, take: pageSize, select: userSelect }),
      this.prisma.user.count({ where }),
    ]);
    return { items, page, pageSize, total };
  }

  async getUser(id: string, actor: AuthenticatedUser) {
    await this.assertAdmin(this.prisma, actor.userId);
    const user = await this.prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async setActive(id: string, dto: SetUserActiveDto, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockAdminMutation(tx, actor.userId);
      const target = await tx.user.findUnique({ where: { id }, select: { id: true, isActive: true, role: { select: { name: true } } } });
      if (!target) throw new NotFoundException('User not found');
      if (target.isActive === dto.isActive) return tx.user.findUniqueOrThrow({ where: { id }, select: userSelect });
      if (!dto.isActive && target.role.name === RoleName.ADMIN) {
        const activeAdmins = await tx.user.count({ where: { isActive: true, role: { name: RoleName.ADMIN } } });
        if (activeAdmins <= 1) throw new ConflictException('The last active Admin cannot be deactivated');
      }
      const updated = await tx.user.update({ where: { id }, data: { isActive: dto.isActive }, select: userSelect });
      await tx.auditLog.create({ data: { userId: actor.userId, action: dto.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED', entityName: 'users', entityId: id, oldValues: { isActive: target.isActive }, newValues: { isActive: updated.isActive } } });
      return updated;
    });
  }

  async setRole(id: string, dto: SetUserRoleDto, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockAdminMutation(tx, actor.userId);
      const [target, nextRole] = await Promise.all([
        tx.user.findUnique({ where: { id }, select: { id: true, isActive: true, roleId: true, role: { select: { name: true } } } }),
        tx.role.findUnique({ where: { id: dto.roleId }, select: { id: true, name: true } }),
      ]);
      if (!target) throw new NotFoundException('User not found');
      if (!nextRole) throw new NotFoundException('Role not found');
      if (target.roleId === nextRole.id) return tx.user.findUniqueOrThrow({ where: { id }, select: userSelect });
      if (target.isActive && target.role.name === RoleName.ADMIN && nextRole.name !== RoleName.ADMIN) {
        const activeAdmins = await tx.user.count({ where: { isActive: true, role: { name: RoleName.ADMIN } } });
        if (activeAdmins <= 1) throw new ConflictException('The last active Admin cannot be reassigned');
      }
      const updated = await tx.user.update({ where: { id }, data: { roleId: nextRole.id }, select: userSelect });
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'USER_ROLE_CHANGED', entityName: 'users', entityId: id, oldValues: { role: target.role.name }, newValues: { role: nextRole.name } } });
      return updated;
    });
  }

  async listRoles(actor: AuthenticatedUser) {
    await this.assertAdmin(this.prisma, actor.userId);
    return this.prisma.role.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, description: true, _count: { select: { users: true } }, rolePermissions: { select: { permission: { select: { code: true, name: true, description: true } } }, orderBy: { permission: { code: 'asc' } } } },
    });
  }

  async listPermissions(actor: AuthenticatedUser) {
    await this.assertAdmin(this.prisma, actor.userId);
    return this.prisma.permission.findMany({ orderBy: { code: 'asc' }, select: { id: true, code: true, name: true, description: true } });
  }

  async setRolePermissions(id: string, dto: SetRolePermissionsDto, actor: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      await this.lockAdminMutation(tx, actor.userId);
      const role = await tx.role.findUnique({ where: { id }, select: { id: true, name: true, rolePermissions: { select: { permission: { select: { code: true } } } } } });
      if (!role) throw new NotFoundException('Role not found');
      const codes = [...new Set(dto.permissionCodes)].sort();
      const permissions = await tx.permission.findMany({ where: { code: { in: codes } }, select: { id: true, code: true } });
      if (permissions.length !== codes.length) throw new BadRequestException('One or more permission codes do not exist');
      const blockedCodes = codes.filter((code) => UNRESOLVED_PERMISSION_CODES.has(code));
      if (blockedCodes.length) {
        throw new ForbiddenException(`Unresolved permissions cannot be assigned: ${blockedCodes.join(', ')}`);
      }
      const denied = codes.filter((code) => !permissionAllowedForRole(code, role.name));
      if (denied.length) {
        throw new ForbiddenException(`Permissions unavailable to ${role.name}: ${denied.join(', ')}`);
      }
      if (role.name === RoleName.ADMIN && protectedAdminPermissions.some((code) => !codes.includes(code))) {
        throw new ConflictException('The ADMIN role must retain user, role, and permission administration access');
      }
      const oldCodes = role.rolePermissions.map(({ permission }) => permission.code).sort();
      await tx.rolePermission.deleteMany({ where: { roleId: id } });
      if (permissions.length) {
        await tx.rolePermission.createMany({ data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })) });
      }
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'ROLE_PERMISSIONS_CHANGED', entityName: 'roles', entityId: id, oldValues: { permissionCodes: oldCodes }, newValues: { permissionCodes: codes } } });
      return { roleId: id, role: role.name, permissionCodes: codes };
    });
  }

  private async lockAdminMutation(tx: Prisma.TransactionClient, userId: string) {
    await this.assertAdmin(tx, userId);
    await tx.$executeRaw(adminLockSql);
    // Another Admin may have revoked access while this transaction waited.
    await this.assertAdmin(tx, userId);
  }

  private async assertAdmin(db: Pick<PrismaService, 'user'> | Prisma.TransactionClient, userId: string) {
    // Read the current role from PostgreSQL; do not use role data supplied by the request.
    const user = await db.user.findUnique({ where: { id: userId }, select: { isActive: true, role: { select: { name: true } } } });
    if (!user?.isActive || user.role.name !== RoleName.ADMIN) {
      throw new ForbiddenException('Current active Admin access is required');
    }
  }
}
