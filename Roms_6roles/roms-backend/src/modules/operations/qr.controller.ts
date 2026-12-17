import {
  BadRequestException, Body, Controller, Header, HttpCode, Param, ParseUUIDPipe,
  Post, UseGuards, ValidationPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { ResolveQrDto } from './dto/qr.dto.js';
import { QrRateLimitGuard } from './guards/qr-rate-limit.guard.js';
import { QrService } from './qr.service.js';

@ApiTags('Customer QR')
@ApiBearerAuth('JWT-auth')
@Controller('api/v1/customer/qr')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard, QrRateLimitGuard)
@Roles(RoleName.CUSTOMER)
export class CustomerQrController {
  constructor(private readonly qr: QrService) {}

  @Post('resolve')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RequirePermissions('ORDER_CREATE_CUSTOMER')
  @ApiBody({ type: ResolveQrDto })
  resolve(
    // Validate the original body here, before implicit conversion or removal of unknown fields.
    @Body(new ValidationPipe({
      expectedType: ResolveQrDto, whitelist: true, forbidNonWhitelisted: true,
      transform: true, exceptionFactory: () => new BadRequestException('QR token input is invalid'),
    })) dto: Readonly<ResolveQrDto>,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.qr.resolve(dto.qrToken, actor);
  }
}

@ApiTags('Admin QR')
@ApiBearerAuth('JWT-auth')
@Controller('api/v1/admin/tables')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@Roles(RoleName.ADMIN)
export class AdminQrController {
  constructor(private readonly qr: QrService) {}

  @Post(':id/qr/rotate')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  @RequirePermissions('ADMIN_USER_MANAGE')
  rotate(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser, @Body() body?: Record<string, unknown>) {
    if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) {
      throw new BadRequestException('QR rotation does not accept input fields');
    }
    return this.qr.rotate(id, actor);
  }
}
