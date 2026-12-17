import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { CreateInventoryItemDto, IngredientReportDto, CreateStockReceiptDto, StockAdjustmentDto } from './dto/inventory.dto.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('Inventory')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/inventory')
export class InventoryController {
  constructor(private readonly inventory: InventoryService) {}

  @Get('items')
  @RequirePermissions('INVENTORY_VIEW')
  listItems() {
    return this.inventory.listItems();
  }

  @Post('items')
  @RequirePermissions('INVENTORY_MANAGE')
  createItem(@Body() dto: CreateInventoryItemDto, @CurrentUser() user: AuthenticatedUser) {
    return this.inventory.createItem(dto, user);
  }

  @Post('items/:id/unavailable')
  @RequirePermissions('INVENTORY_VIEW')
  unavailable(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: IngredientReportDto,
    @CurrentUser() user: AuthenticatedUser) {
    return this.inventory.reportUnavailable(id, dto.reason, user);
  }

  @Get('unavailable-reports')
  @RequirePermissions('INVENTORY_MANAGE')
  reports() {
    return this.inventory.reports();
  }

  @Get('items/:id')
  @RequirePermissions('INVENTORY_VIEW')
  getItem(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventory.getItem(id);
  }

  @Get('low-stock')
  @RequirePermissions('INVENTORY_VIEW')
  lowStock() {
    return this.inventory.lowStockItems();
  }

  @Get('items/:id/movements')
  @RequirePermissions('INVENTORY_MANAGE')
  movements(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventory.listMovements(id);
  }

  @Get('receipts')
  @RequirePermissions('INVENTORY_MANAGE')
  listReceipts() {
    return this.inventory.listReceipts();
  }

  @Get('receipts/:id')
  @RequirePermissions('INVENTORY_MANAGE')
  receipt(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.inventory.receipt(id);
  }

  @Post('receipts')
  @RequirePermissions('INVENTORY_MANAGE')
  createReceipt(@Headers('idempotency-key') key: string, @Body() dto: CreateStockReceiptDto, @CurrentUser() user: AuthenticatedUser) {
    return this.inventory.createReceipt(dto, user, key);
  }

  @Post('items/:id/adjustments')
  @RequirePermissions('INVENTORY_MANAGE')
  adjust(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: StockAdjustmentDto,
    @Headers('idempotency-key') key: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inventory.adjustStock(id, dto, user, key);
  }
}
