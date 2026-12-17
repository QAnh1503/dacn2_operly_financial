import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { RoleName } from '../../generated/prisma/enums.js';
import {
  CreateBillDto,
  CreatePaymentDto,
  CreateRefundRequestDto,
  ExecuteRefundDto,
  RefundDecisionDto,
  TransferVerificationDto,
} from './dto/finance.dto.js';
import { FinanceService } from './finance.service.js';

@ApiTags('Billing, Payments, and Refunds')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1')
export class FinanceController {
  constructor(private readonly finance: FinanceService) {}

  @Post('bills')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CREATE')
  createBill(@Body() dto: CreateBillDto, @CurrentUser() user: AuthenticatedUser) {
    return this.finance.createBill(dto, user);
  }

  @Get('bills')
  @RequirePermissions('BILL_VIEW')
  listBills(@CurrentUser() user: AuthenticatedUser, @Query('sessionId', new ParseUUIDPipe({ optional: true })) sessionId?: string) {
    return this.finance.listBills(user, sessionId);
  }

  @Get('bills/:id')
  @RequirePermissions('BILL_VIEW')
  getBill(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.finance.getBill(id, user);
  }

  @Post('bills/:id/payments')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER)
  @RequirePermissions('PAYMENT_PROCESS')
  recordPayment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: CreatePaymentDto,
    @Headers('idempotency-key') key: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.finance.recordPayment(id, dto, user, key);
  }

  @Post('bills/:id/close')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER)
  @RequirePermissions('BILL_CLOSE')
  closeBill(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body?: Record<string, unknown>,
  ) {
    if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) {
      throw new BadRequestException('Bill closure does not accept input fields');
    }
    return this.finance.closeBill(id, user);
  }

  @Patch('payments/:id/transfer-verification')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('PAYMENT_VERIFY_TRANSFER')
  verifyTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: TransferVerificationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.finance.verifyBankTransfer(id, dto, user);
  }

  @Post('refund-requests')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER)
  @RequirePermissions('REFUND_REQUEST')
  requestRefund(@Headers('idempotency-key') key: string, @Body() dto: CreateRefundRequestDto, @CurrentUser() user: AuthenticatedUser) {
    return this.finance.requestRefund(dto, user, key);
  }

  @Get('refund-requests/mine')
  @RequirePermissions('REFUND_REQUEST')
  myRefundRequests(@CurrentUser() user: AuthenticatedUser) {
    return this.finance.listMyRefundRequests(user);
  }

  @Get('refund-requests')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('REFUND_PROCESS', 'BILL_VIEW')
  allRefundRequests(@CurrentUser() user: AuthenticatedUser) {
    return this.finance.listAllRefundRequests(user);
  }

  @Patch('refund-requests/:id/decision')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('REFUND_APPROVE')
  decideRefund(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RefundDecisionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.finance.decideRefund(id, dto, user);
  }

  @Post('refund-requests/:id/execute')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER)
  @RequirePermissions('REFUND_EXECUTE')
  executeRefund(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ExecuteRefundDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.finance.executeRefund(id, dto, user);
  }
}
