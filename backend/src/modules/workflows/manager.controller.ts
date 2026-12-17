import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsISO8601, IsNumber, IsOptional, IsString, Matches, Max, MaxLength, Min } from 'class-validator';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { ManagerService } from './manager.service.js';

export class LeaveReviewDto {
  @IsIn(['APPROVED', 'REJECTED']) decision!: 'APPROVED' | 'REJECTED';
  @IsOptional() @Type(() => Object) @IsString() @MaxLength(1000) note?: string;
}

export class PromotionDto {
  @Type(() => Object) @IsString() @MaxLength(200) @Matches(/\S/) code!: string;
  @IsOptional() @Type(() => Object) @IsString() @MaxLength(1000) description?: string;
  @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d\d:\d\d)$/) startDate!: string;
  @IsISO8601({ strict: true }) @Matches(/T.*(?:Z|[+-]\d\d:\d\d)$/) endDate!: string;

  @IsOptional() @Type(() => Object) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(100)
  discountPercent?: number;
  @IsOptional() @Type(() => Object) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(9999999999.99)
  discountAmount?: number;
  @IsOptional() @Type(() => Object) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(9999999999.99)
  maxDiscount?: number;
  @IsOptional() @Type(() => Object) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) @Max(9999999999.99)
  minOrderAmount?: number;
}

class PromotionStatusDto {
  @Type(() => Object) @IsBoolean() isActive!: boolean;
}

@ApiTags('Restaurant management')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@Roles(RoleName.MANAGER)
@Controller('api/v1')
export class ManagerController {
  constructor(private readonly manager: ManagerService) {}

  @Get('staff')
  @RequirePermissions('STAFF_VIEW')
  staff(@CurrentUser() actor: AuthenticatedUser) { return this.manager.staff(actor); }

  @Get('leave-requests')
  @RequirePermissions('LEAVE_APPROVE')
  requests(@CurrentUser() actor: AuthenticatedUser) { return this.manager.leaveRequests(actor); }

  @Patch('leave-requests/:id/decision')
  @RequirePermissions('LEAVE_APPROVE')
  decide(@Param('id', ParseUUIDPipe) id: string, @Body() dto: LeaveReviewDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.manager.decideLeave(id, dto, actor);
  }

  @Get('promotions')
  @RequirePermissions('PROMOTION_MANAGE')
  promotions(@CurrentUser() actor: AuthenticatedUser) { return this.manager.promotions(actor); }

  @Post('promotions')
  @RequirePermissions('PROMOTION_MANAGE')
  create(@Body() dto: PromotionDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.manager.createPromotion(dto, actor);
  }

  @Patch('promotions/:id/active')
  @RequirePermissions('PROMOTION_MANAGE')
  setActive(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PromotionStatusDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.manager.activatePromotion(id, dto.isActive, actor);
  }
}
