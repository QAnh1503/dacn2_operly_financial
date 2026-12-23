import { Numeric } from '../../numeric.js';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { OrderStatus, TableStatus } from '../../../generated/prisma/enums.js';
import { ResolveQrDto } from './qr.dto.js';

export class CreateDiningSessionDto {
  @IsUUID()
  tableId!: string;

  @IsOptional()
  @IsUUID()
  reservationId?: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  customerCount?: number;
}

export class UpdateTableStatusDto {
  @IsEnum(TableStatus)
  status!: TableStatus;

  @IsOptional()
  @IsDateString({ strict: true })
  expectedUpdatedAt?: string;
}

export class CreateTableDto {
  @IsString()
  @MaxLength(30)
  tableNumber!: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(20)
  floor?: number;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  capacity?: number;
}

export class UpdateTableDto {
  @IsOptional()
  @IsString()
  @MaxLength(30)
  tableNumber?: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(20)
  floor?: number;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  capacity?: number;

  @IsOptional()
  @IsEnum(TableStatus)
  status?: TableStatus;
}

export class ReassignWaiterDto {
  @IsUUID('4')
  operationId!: string;

  @IsUUID()
  waiterId!: string;

  @IsOptional()
  @IsUUID()
  shiftAssignmentId?: string;
}

export class AssignWaiterDto extends ReassignWaiterDto {
  @IsUUID()
  tableId!: string;

  @Type(() => Object)
  @IsInt()
  @Min(0)
  expectedRosterVersion!: number;
}

export class OrderItemInputDto {
  @IsUUID()
  menuItemId!: string;

  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}

export class CreateStaffOrderDto {
  @IsUUID()
  sessionId!: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((item: OrderItemInputDto) => item.menuItemId)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class CreateCustomerOrderDto extends ResolveQrDto {
  @IsUUID()
  sessionId!: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((item: OrderItemInputDto) => item.menuItemId)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class CreateCustomerDineInOrderDto {
  @IsUUID()
  tableId!: string;

  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  customerCount?: number;

  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((item: OrderItemInputDto) => item.menuItemId)
  @ValidateNested({ each: true })
  @Type(() => OrderItemInputDto)
  items!: OrderItemInputDto[];
}

export class CustomerWaiterCallDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class MergeTablesDto {
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  tableIds!: string[];

  @IsUUID()
  primaryTableId!: string;
}

export class SplitOrderItemInputDto {
  @IsUUID()
  orderItemId!: string;

  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(100)
  quantity!: number;
}

export class SplitOrderItemsDto {
  @IsUUID()
  targetTableId!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique((item: SplitOrderItemInputDto) => item.orderItemId)
  @ValidateNested({ each: true })
  @Type(() => SplitOrderItemInputDto)
  items!: SplitOrderItemInputDto[];
}

export class SeatPreOrderReservationDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(30)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  tableIds!: string[];

  @IsUUID()
  primaryTableId!: string;

  @IsOptional()
  @IsBoolean()
  pushToKitchen?: boolean;
}

export class OrderListQueryDto {
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsUUID()
  sessionId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize = 50;
}
