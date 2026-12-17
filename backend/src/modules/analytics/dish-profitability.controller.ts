import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { RoleName } from '../../generated/prisma/enums.js';
import { DishProfitabilityService } from './dish-profitability.service.js';
import { DishProfitabilityQueryDto } from './dto/dish-profitability-query.dto.js';
import { DishProfitabilityResponseDto } from './dto/dish-profitability.dto.js';

@ApiTags('AI Analytics & Insights')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionGuard)
@RequirePermissions('REPORT_VIEW')
@Controller('api/v1/analytics/dish-profitability')
export class DishProfitabilityController {
  constructor(
    private readonly dishProfitabilityService: DishProfitabilityService,
  ) {}

  @Get()
  @Roles(RoleName.MANAGER)
  @ApiOperation({
    summary: 'Get dish profitability metrics using BOM-based costing with Latest Purchase Price (LPP)',
    description:
      'Dynamically calculates unit cost, total BOM COGS, gross profit, and margin for each dish based on recipes and latest inventory purchase prices. Requires MANAGER role.',
  })
  @ApiResponse({
    status: 200,
    description: 'Dish profitability metrics calculated successfully',
    type: DishProfitabilityResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid date range, timezone, or query parameters',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - invalid or missing JWT token',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions (requires MANAGER)',
  })
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async getDishProfitability(
    @Query() query: DishProfitabilityQueryDto,
  ): Promise<DishProfitabilityResponseDto> {
    return this.dishProfitabilityService.getDishProfitability(query);
  }
}
