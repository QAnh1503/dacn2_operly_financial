import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { AdminService } from './admin.service.js';
import { ListUsersDto, PageDto, SetRolePermissionsDto, SetUserActiveDto, SetUserRoleDto } from './dto/admin.dto.js';

@ApiTags('Administration')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('audit-logs')
  @RequirePermissions('ADMIN_USER_MANAGE')
  auditLogs(@Query() query: PageDto, @CurrentUser() user: AuthenticatedUser) {
    return this.admin.auditLogs(query, user);
  }

  @Get('users')
  @RequirePermissions('ADMIN_USER_MANAGE')
  listUsers(@Query() query: ListUsersDto, @CurrentUser() user: AuthenticatedUser) { return this.admin.listUsers(query, user); }

  @Get('users/:id')
  @RequirePermissions('ADMIN_USER_MANAGE')
  getUser(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) { return this.admin.getUser(id, user); }

  @Patch('users/:id/active')
  @RequirePermissions('ADMIN_USER_MANAGE')
  setActive(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: SetUserActiveDto, @CurrentUser() user: AuthenticatedUser) { return this.admin.setActive(id, dto, user); }

  @Patch('users/:id/role')
  @RequirePermissions('ROLE_MANAGE')
  setRole(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: SetUserRoleDto, @CurrentUser() user: AuthenticatedUser) { return this.admin.setRole(id, dto, user); }

  @Get('roles')
  @RequirePermissions('ROLE_MANAGE')
  roles(@CurrentUser() user: AuthenticatedUser) { return this.admin.listRoles(user); }

  @Get('permissions')
  @RequirePermissions('PERMISSION_MANAGE')
  permissions(@CurrentUser() user: AuthenticatedUser) { return this.admin.listPermissions(user); }

  @Patch('roles/:id/permissions')
  @RequirePermissions('PERMISSION_MANAGE')
  setRolePermissions(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: SetRolePermissionsDto, @CurrentUser() user: AuthenticatedUser) { return this.admin.setRolePermissions(id, dto, user); }
}
