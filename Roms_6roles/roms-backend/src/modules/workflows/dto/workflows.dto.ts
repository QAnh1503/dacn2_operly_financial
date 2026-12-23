import { Numeric } from '../../numeric.js';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsUUID,
  ValidateNested,
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { OrderItemStatus, ReservationStatus } from '../../../generated/prisma/enums.js';

export class ReservationAvailabilityQueryDto {
  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  partySize!: number;

  @IsDateString()
  reservationTime!: string;
}

export class ReservationDishDto {
  @IsUUID() menuItemId!: string;
  @Type(() => Object) @IsInt() @Min(1) @Max(2147483647) quantity!: number;
}

export class CreateReservationDto {
  @IsOptional() @IsArray() @Type(() => ReservationDishDto) @ValidateNested({ each: true })
  preOrderItems?: ReservationDishDto[];

  @Numeric(0)
  @IsInt()
  @Min(1)
  @Max(50)
  partySize!: number;

  @IsDateString()
  reservationTime!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  specialRequest?: string;
}

export class UpdateReservationStatusDto {
  @IsEnum(ReservationStatus)
  status!: ReservationStatus;
}

export class UpdateKitchenItemStatusDto {
  @IsEnum(OrderItemStatus)
  status!: OrderItemStatus;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Type(() => Object)
  rejectionReason?: string;
}

export class PrioritizeKitchenItemDto {
  @IsOptional()
  @IsBoolean()
  toggle?: boolean;
}

export class RecordKitchenWasteDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  idempotencyKey?: string;
}

export class RejectReservationDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  reason!: string;
}

export class SubmitReservationDepositTransferDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  transferReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ConfirmReservationDepositDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  receiptReference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
