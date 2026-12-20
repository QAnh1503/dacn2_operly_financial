import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, type AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { BillAdjustmentsService } from './bill-adjustments.service.js';
import { DiscountDecisionDto, DiscountRequestDto, PromotionCodeDto, SplitBillDto } from './dto/finance.dto.js';

@ApiTags('Bill adjustments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@Controller('api/v1')
export class BillAdjustmentsController {
  constructor(private readonly adjustments: BillAdjustmentsService) {}

  @Post('bills/:id/split')
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  split(@Param('id', ParseUUIDPipe) id: string, @Body() dto: SplitBillDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.split(id, dto, actor);
  }

  @Post('bills/:id/promotion')
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  promotion(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PromotionCodeDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.promotion(id, dto.code, actor);
  }

  @Get('sessions/:sessionId/eligible-promotions')
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  eligiblePromotions(@Param('sessionId', ParseUUIDPipe) sessionId: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.eligiblePromotions(sessionId, actor);
  }

  @Post('bills/:id/discount-requests')
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  request(@Param('id', ParseUUIDPipe) id: string, @Body() dto: DiscountRequestDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.request(id, dto, actor);
  }

  @Get('discount-requests')
  @Roles(RoleName.MANAGER)
  @RequirePermissions('BILL_VIEW', 'PROMOTION_MANAGE')
  requests(@CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.requests(actor);
  }

  @Patch('bills/:id/discount-requests/:requestId/decision')
  @Roles(RoleName.MANAGER)
  @RequirePermissions('BILL_VIEW', 'PROMOTION_MANAGE')
  decide(@Param('id', ParseUUIDPipe) id: string, @Param('requestId', ParseUUIDPipe) requestId: string,
    @Body() dto: DiscountDecisionDto, @CurrentUser() actor: AuthenticatedUser) {
    return this.adjustments.decide(id, requestId, dto, actor);
  }

  @Post('bills/:id/discount-requests/:requestId/apply')
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  apply(@Param('id', ParseUUIDPipe) id: string, @Param('requestId', ParseUUIDPipe) requestId: string,
    @CurrentUser() actor: AuthenticatedUser, @Body() body?: Record<string, unknown>) {
    if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) {
      throw new BadRequestException('Approved discounts do not accept overrides');
    }
    return this.adjustments.apply(id, requestId, actor);
  }
}
