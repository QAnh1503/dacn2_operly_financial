import { Numeric } from '../../numeric.js';
import { Type } from 'class-transformer';
import {
  IsArray,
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
