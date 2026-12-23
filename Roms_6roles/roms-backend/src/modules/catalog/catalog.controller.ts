import {
  Body,
  Controller,
  Delete,
  Get,
  Optional,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { Numeric } from '../numeric.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { CatalogService } from './catalog.service.js';
import {
  CatalogQueryDto,
  CreateCategoryDto,
  CreateMenuItemDto,
  SetAvailabilityDto,
  UpdateCategoryDto,
  UpdateMenuItemDto,
} from './dto/catalog.dto.js';

// Query strings arrive as text. Retain the staff DTO and its existing contract.
export class PublicMenuQueryDto extends CatalogQueryDto {
  @Numeric(0) override page = 1;
  @Numeric(0) override pageSize = 20;
}

@ApiTags('Catalog')
@Controller('api/v1/catalog')
export class PublicCatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('categories')
  listCategories() {
    return this.catalog.listPublicCategories();
  }

  @Get('menu-items')
  listMenuItems(@Query() query: PublicMenuQueryDto) {
    return this.catalog.listPublicMenu(query);
  }

  @Get('menu-items/:id')
  getMenuItem(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.catalog.getPublicMenuItem(id);
  }
}

@ApiTags('Kitchen Catalog')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/catalog/staff')
export class KitchenCatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('menu-items')
  @RequirePermissions('MENU_VIEW')
  listMenuItems(@Query() query: CatalogQueryDto) {
    return this.catalog.listKitchenMenu(query);
  }
}

@ApiTags('Catalog Management')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1/catalog/manage')
export class StaffCatalogController {
  constructor(
    private readonly catalog: CatalogService,
    @Optional() private readonly realtime?: RealtimeGateway,
  ) {}

  @Get('categories')
  @RequirePermissions('MENU_MANAGE')
  listCategories() {
    return this.catalog.listStaffCategories();
  }

  @Post('categories')
  @RequirePermissions('MENU_MANAGE')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalog.createCategory(dto);
  }

  @Patch('categories/:id')
  @RequirePermissions('MENU_MANAGE')
  updateCategory(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalog.updateCategory(id, dto);
  }

  @Get('menu-items')
  @RequirePermissions('MENU_MANAGE')
  listMenuItems(@Query() query: CatalogQueryDto) {
    return this.catalog.listStaffMenu(query);
  }

  @Post('menu-items')
  @RequirePermissions('MENU_MANAGE')
  createMenuItem(@Body() dto: CreateMenuItemDto) {
    return this.catalog.createMenuItem(dto);
  }

  @Patch('menu-items/:id')
  @RequirePermissions('MENU_MANAGE')
  updateMenuItem(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: UpdateMenuItemDto,
  ) {
    return this.catalog.updateMenuItem(id, dto);
  }

  @Patch('menu-items/:id/availability')
  @RequirePermissions('MENU_AVAILABILITY_MANAGE')
  async setAvailability(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() dto: SetAvailabilityDto,
  ) {
    const updated = await this.catalog.setAvailability(id, dto.isAvailable);
    this.realtime?.emitMenuAvailabilityUpdated({
      menuItemId: updated.id,
      isAvailable: updated.isAvailable,
      name: updated.name,
    });
    return updated;
  }

  @Delete('menu-items/:id')
  @RequirePermissions('MENU_MANAGE')
  deleteMenuItem(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.catalog.deleteMenuItem(id);
  }
}
