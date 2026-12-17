import { Numeric } from '../../numeric.js';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Matches,
  Min,
  NotEquals,
  ValidateNested,
} from 'class-validator';

export class StockReceiptLineDto {
  @IsUUID()
  inventoryItemId!: string;

  @Numeric(3)
  @IsNumber({ maxDecimalPlaces: 3 })
  @Min(0.001)
  @Max(999999999.999)
  quantity!: number;

  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999999999.99)
  unitPrice!: number;
}

export class CreateStockReceiptDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  supplierName?: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ArrayUnique((line: StockReceiptLineDto) => line.inventoryItemId)
  @ValidateNested({ each: true })
  @Type(() => StockReceiptLineDto)
  details!: StockReceiptLineDto[];
}

export class StockAdjustmentDto {
  @Numeric(3)
  @IsNumber({ maxDecimalPlaces: 3 })
  @NotEquals(0)
  @Min(-999999999.999)
  @Max(999999999.999)
  quantityDelta!: number;

  @IsString()
  @MaxLength(500)
  reason!: string;
}

export class CreateInventoryItemDto {
  @Type(() => Object) @IsString() @Matches(/\S/) @MaxLength(200) itemName!: string;
  @Type(() => Object) @IsString() @Matches(/\S/) @MaxLength(50) unit!: string;
  @IsOptional() @Numeric(3) @IsNumber({ maxDecimalPlaces: 3 }) @Min(0) @Max(999999999.999)
  minAlertThreshold?: number;
}

export class IngredientReportDto {
  @Type(() => Object) @IsString() @Matches(/\S/) @MaxLength(500) reason!: string;
}
