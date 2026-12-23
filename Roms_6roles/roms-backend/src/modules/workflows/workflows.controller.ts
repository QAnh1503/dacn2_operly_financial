import {
  BadRequestException,
  Body,
  Controller,
  Get,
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
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { WorkflowsService } from './workflows.service.js';
import {
  ConfirmReservationDepositDto,
  CreateReservationDto,
  PrioritizeKitchenItemDto,
  RecordKitchenWasteDto,
  RejectReservationDto,
  ReservationAvailabilityQueryDto,
  SubmitReservationDepositTransferDto,
  UpdateKitchenItemStatusDto,
  UpdateReservationStatusDto,
} from './dto/workflows.dto.js';

@ApiTags('Kitchen')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/kitchen')
export class KitchenController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get('queue')
  @RequirePermissions('KITCHEN_VIEW')
  queue(@CurrentUser() user: AuthenticatedUser) {
    return this.workflows.getKitchenQueue(user);
  }

  @Post('order-items/:id/priority')
  @RequirePermissions('KITCHEN_MANAGE')
  prioritize(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto?: PrioritizeKitchenItemDto,
  ) {
    return this.workflows.prioritize(id, user, dto?.toggle === true);
  }

  @Patch('order-items/:id/status')
  @RequirePermissions('KITCHEN_MANAGE')
  updateItem(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateKitchenItemStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.updateKitchenItem(id, dto, user);
  }

  @Post('orders/:orderId/cook-all')
  @RequirePermissions('KITCHEN_MANAGE')
  cookAll(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.cookAllOrderItems(orderId, user);
  }

  @Post('orders/:orderId/ready-all')
  @RequirePermissions('KITCHEN_MANAGE')
  readyAll(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.readyAllOrderItems(orderId, user);
  }

  @Post('order-items/:id/waste')
  @RequirePermissions('KITCHEN_MANAGE')
  recordWaste(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RecordKitchenWasteDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.recordKitchenItemWaste(id, dto, user);
  }
}

@ApiTags('Reservations')
@Controller('api/v1/reservations')
export class ReservationsController {
  constructor(private readonly workflows: WorkflowsService) {}

  @Get('operating-hours')
  operatingHours() {
    return this.workflows.getReservationOperatingHours();
  }

  @Get('availability')
  availability(@Query() query: ReservationAvailabilityQueryDto) {
    return this.workflows.getReservationAvailability(query);
  }

  @Get('mine')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('RESERVATION_VIEW')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.workflows.listReservations(user);
  }

  @Get(':id')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('RESERVATION_VIEW')
  getById(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.workflows.getReservation(id, user);
  }

  @Post()
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('RESERVATION_CREATE')
  create(@Body() dto: CreateReservationDto, @CurrentUser() user: AuthenticatedUser) {
    return this.workflows.createReservation(dto, user);
  }

  @Patch(':id/cancel')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.CUSTOMER)
  @RequirePermissions('RESERVATION_CANCEL_OWN')
  cancel(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() actor: AuthenticatedUser,
    @Body() body?: Record<string, unknown>) {
    if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) {
      throw new BadRequestException('Cancellation does not accept input fields');
    }
    return this.workflows.cancelReservation(id, actor);
  }

  @Patch(':id/table/:tableId')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('RESERVATION_MANAGE')
  allocate(@Param('id', ParseUUIDPipe) id: string, @Param('tableId', ParseUUIDPipe) tableId: string,
    @CurrentUser() user: AuthenticatedUser) {
    return this.workflows.allocateTable(id, tableId, user);
  }

  @Patch(':id/confirm')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, PermissionGuard)
  @RequirePermissions('RESERVATION_MANAGE')
  confirm(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateReservationStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.confirmReservation(id, dto, user);
  }

  @Patch(':id/reject')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('RESERVATION_MANAGE')
  reject(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: RejectReservationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.rejectReservation(id, dto, user);
  }

  @Post(':id/deposit-payment')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.CUSTOMER)
  @RequirePermissions('RESERVATION_VIEW')
  initiateDepositPayment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.initiateReservationDepositPayment(id, user);
  }

  @Post(':id/deposit-payment/submit-transfer')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.CUSTOMER)
  @RequirePermissions('RESERVATION_VIEW')
  submitDepositTransfer(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SubmitReservationDepositTransferDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.submitReservationDepositTransfer(id, dto, user);
  }

  @Post(':id/deposit-payment/complete')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.CUSTOMER)
  @RequirePermissions('RESERVATION_VIEW')
  completeDepositPayment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SubmitReservationDepositTransferDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.completeReservationDepositPayment(id, dto, user);
  }

  @Patch(':id/deposit-payment/confirm')
  @ApiBearerAuth('JWT-auth')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
  @Roles(RoleName.MANAGER, RoleName.CASHIER)
  @RequirePermissions('BILL_VIEW')
  confirmDepositPayment(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ConfirmReservationDepositDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.workflows.confirmReservationDepositPayment(id, dto, user);
  }
}
