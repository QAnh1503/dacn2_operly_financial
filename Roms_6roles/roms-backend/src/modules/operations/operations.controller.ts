import {
  Body,
  BadRequestException,
  Controller,
  Delete,
  Get,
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
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { OperationsService } from './operations.service.js';
import {
  AssignWaiterDto,
  CreateCustomerDineInOrderDto,
  CreateCustomerOrderDto,
  CreateDiningSessionDto,
  CreateStaffOrderDto,
  CreateTableDto,
  CustomerWaiterCallDto,
  MergeTablesDto,
  OrderListQueryDto,
  ReassignWaiterDto,
  SeatPreOrderReservationDto,
  SplitOrderItemsDto,
  UpdateTableDto,
  UpdateTableStatusDto,
} from './dto/operations.dto.js';

@ApiTags('Tables and Dining Sessions')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/operations')
export class OperationsController {
  constructor(private readonly operations: OperationsService) {}

  @Get('tables')
  @RequirePermissions('TABLE_VIEW')
  listTables(@CurrentUser() user: AuthenticatedUser) {
    return this.operations.listTables(user);
  }

  @Get('waiter-orders')
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER)
  @RequirePermissions('ORDER_VIEW')
  listWaiterOrders(@CurrentUser() user: AuthenticatedUser, @Query() query: OrderListQueryDto) {
    return this.operations.listWaiterOrders(user, query);
  }

  @Get('tables/:id')
  @RequirePermissions('TABLE_VIEW')
  getTable(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.getTable(id, user);
  }

  @Post('tables')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  createTable(@Body() dto: CreateTableDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.createTable(dto, user);
  }

  @Patch('tables/:id')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  updateTable(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTableDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.updateTable(id, dto, user);
  }

  @Delete('tables/:id')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  deleteTable(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.deleteTable(id, user);
  }

  @Patch('tables/:id/status')
  @RequirePermissions('TABLE_STATUS_UPDATE')
  updateTableStatus(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateTableStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.updateTableStatus(id, dto.status, user, dto.expectedUpdatedAt);
  }

  @Post('tables/merge')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  mergeTables(@Body() dto: MergeTablesDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.mergeTables(dto, user);
  }

  @Post('tables/:id/split-items')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  splitOrderItems(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SplitOrderItemsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.splitOrderItems(id, dto, user);
  }

  @Get('sessions')
  @RequirePermissions('SESSION_VIEW')
  listSessions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('tableId', new ParseUUIDPipe({ optional: true })) tableId?: string,
  ) {
    return this.operations.listSessions(user, tableId);
  }

  @Get('sessions/:id')
  @RequirePermissions('SESSION_VIEW')
  getSession(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.getSession(id, user);
  }

  @Post('sessions/:id/payment-call')
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER)
  @RequirePermissions('SESSION_MANAGE')
  call(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() actor: AuthenticatedUser) {
    return this.operations.callForPayment(id, actor);
  }

  @Get('payment-calls')
  @UseGuards(RolesGuard)
  @Roles(RoleName.MANAGER, RoleName.CASHIER)
  @RequirePermissions('BILL_VIEW')
  calls() {
    return this.operations.paymentCalls();
  }

  @Get('cashier/sessions')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER, RoleName.MANAGER)
  @RequirePermissions('SESSION_VIEW', 'BILL_VIEW')
  cashierSessions(
    @CurrentUser() user: AuthenticatedUser,
    @Query('includeClosed') includeClosed?: string,
  ) {
    return this.operations.listCashierSessions(user, includeClosed === 'true');
  }

  @Get('waiter-alerts')
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_VIEW')
  waiterAlerts(@CurrentUser() user: AuthenticatedUser) {
    return this.operations.listWaiterAlerts(user);
  }

  @Get('waiter/upcoming-preorders')
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_VIEW')
  upcomingPreOrders(@CurrentUser() user: AuthenticatedUser) {
    return this.operations.listWaiterUpcomingPreOrders(user);
  }

  @Post('waiter/reservations/:id/seat')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_STATUS_UPDATE')
  seatPreOrderReservation(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SeatPreOrderReservationDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.seatPreOrderReservation(id, dto, user);
  }

  @Post('waiter/reservations/:id/push-kitchen')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('ORDER_CREATE')
  pushPreOrderToKitchen(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.pushReservationPreOrderToKitchen(id, user);
  }

  @Get('members/lookup')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER, RoleName.MANAGER, RoleName.WAITER)
  @RequirePermissions('ORDER_VIEW')
  lookupMember(
    @Query('phone') phone: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.lookupMemberByPhone(phone, user);
  }

  @Patch('waiter-alerts/:id/acknowledge')
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('TABLE_VIEW')
  acknowledgeWaiterAlert(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.acknowledgeWaiterAlert(id, user);
  }

  @Post('sessions')
  @RequirePermissions('SESSION_MANAGE')
  createSession(
    @Body() dto: CreateDiningSessionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.createSession(dto, user);
  }
}

@ApiTags('Waiter Assignments')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@Roles(RoleName.MANAGER)
@Controller('api/v1/operations/waiter-assignments')
export class AssignmentController {
  constructor(private readonly operations: OperationsService) {}

  @Get()
  @RequirePermissions('WAITER_ASSIGNMENT_VIEW')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.operations.listAssignments(user);
  }

  @Post()
  @RequirePermissions('WAITER_ASSIGNMENT_MANAGE')
  create(@Body() dto: AssignWaiterDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.createAssignment(dto, user);
  }

  @Post(':id/reassign')
  @RequirePermissions('WAITER_ASSIGNMENT_MANAGE')
  reassign(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: ReassignWaiterDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.reassignWaiter(id, dto, user);
  }

  @Patch(':id/end')
  @RequirePermissions('WAITER_ASSIGNMENT_MANAGE')
  end(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.endAssignment(id, user);
  }
}

@ApiTags('Orders')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/orders')
export class OrdersController {
  constructor(private readonly operations: OperationsService) {}

  @Post(':orderId/items/:itemId/serve')
  @HttpCode(200)
  @UseGuards(RolesGuard)
  @Roles(RoleName.WAITER)
  @RequirePermissions('ORDER_SERVE')
  serve(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() body?: Record<string, unknown>,
  ) {
    if (body !== undefined && (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length)) {
      throw new BadRequestException('Serving applies to the whole line and does not accept input fields');
    }
    return this.operations.serveOrderItem(orderId, itemId, user);
  }

  @Get()
  @RequirePermissions('ORDER_VIEW')
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: OrderListQueryDto) {
    return this.operations.listOrders(user, query);
  }

  @Get(':id')
  @RequirePermissions('ORDER_VIEW')
  get(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.getOrder(id, user);
  }

  @Post()
  @RequirePermissions('ORDER_CREATE')
  create(@Body() dto: CreateStaffOrderDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.createStaffOrder(dto, user);
  }

  @Delete(':orderId/items/:itemId')
  @UseGuards(RolesGuard)
  @Roles(RoleName.CASHIER, RoleName.WAITER, RoleName.MANAGER)
  @RequirePermissions('ORDER_VIEW')
  cancelItem(
    @Param('orderId', new ParseUUIDPipe()) orderId: string,
    @Param('itemId', new ParseUUIDPipe()) itemId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.cancelOrderItem(orderId, itemId, user);
  }
}

@ApiTags('Customer Orders')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@Roles(RoleName.CUSTOMER)
@Controller('api/v1/customer/orders')
export class CustomerOrdersController {
  constructor(private readonly operations: OperationsService) {}

  @Get('tables')
  @RequirePermissions('MENU_VIEW')
  tables(@CurrentUser() user: AuthenticatedUser) {
    return this.operations.listCustomerTables(user);
  }

  @Get('active')
  @RequirePermissions('ORDER_VIEW')
  active(
    @CurrentUser() user: AuthenticatedUser,
    @Query('tableId', new ParseUUIDPipe({ optional: true })) tableId?: string,
  ) {
    return this.operations.listCustomerActiveOrders(user, tableId);
  }

  @Post('dine-in')
  @RequirePermissions('ORDER_VIEW')
  createDineIn(@Body() dto: CreateCustomerDineInOrderDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.createCustomerDineInOrder(dto, user);
  }

  @Post('sessions/:sessionId/waiter-call')
  @HttpCode(200)
  @RequirePermissions('ORDER_VIEW')
  callWaiter(
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
    @Body() dto: CustomerWaiterCallDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.customerCallWaiter(sessionId, dto, user);
  }

  @Post('sessions/:sessionId/payment-call')
  @HttpCode(200)
  @RequirePermissions('ORDER_VIEW')
  callPayment(
    @Param('sessionId', new ParseUUIDPipe()) sessionId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.customerCallForPayment(sessionId, user);
  }

  @Post()
  @RequirePermissions('ORDER_CREATE_CUSTOMER')
  create(@Body() dto: CreateCustomerOrderDto, @CurrentUser() user: AuthenticatedUser) {
    return this.operations.createCustomerOrder(dto, user);
  }

  @Post(':id/cancel')
  @RequirePermissions('ORDER_CANCEL_OWN')
  cancel(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.operations.cancelOwnOrder(id, user);
  }
}
