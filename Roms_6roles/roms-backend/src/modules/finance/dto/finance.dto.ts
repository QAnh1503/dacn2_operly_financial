import { Numeric } from '../../numeric.js';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class CreateBillDto {
  @IsUUID()
  sessionId!: string;

  @IsOptional()
  @IsUUID()
  promotionId?: string;
}

export class CreatePaymentDto {
  @IsIn(['CASH', 'BANK_TRANSFER', 'VNPAY', 'MOMO'])
  paymentMethod!: 'CASH' | 'BANK_TRANSFER' | 'VNPAY' | 'MOMO';

  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999999999.99)
  amountPaid!: number;

  @IsOptional()
  @Type(() => Object)
  @IsString()
  @MaxLength(200)
  transactionCode?: string;

  @IsOptional() @Type(() => Object) @IsString() @MaxLength(128)
  receivingAccount?: string;
}

export class TransferVerificationDto {
  @IsOptional() @IsIn(['BANK_HISTORY', 'BANK_STATEMENT'])
  source?: 'BANK_HISTORY' | 'BANK_STATEMENT';

  @IsOptional() @IsIn(['CREDITED', 'FAILED', 'REJECTED', 'REVERSED', 'PENDING'])
  bankStatus?: 'CREDITED' | 'FAILED' | 'REJECTED' | 'REVERSED' | 'PENDING';

  @IsOptional() @Type(() => Object) @IsString() @MaxLength(128)
  receivingAccount?: string;

  @IsOptional() @Type(() => Object) @IsString() @MaxLength(200)
  transactionCode?: string;

  @IsOptional() @Type(() => Object) @IsString() @MaxLength(200)
  evidenceReference?: string;

  @IsOptional() @Type(() => Object) @IsString() @MaxLength(8)
  currency?: string;

  @IsOptional() @Type(() => Object) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(9999999999.99)
  amount?: number;
}

export class CreateRefundRequestDto {
  @IsUUID()
  paymentId!: string;

  @Numeric(2)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(9999999999.99)
  amount!: number;

  @Type(() => Object)
  @IsString()
  @MaxLength(2000)
  reason!: string;
}

export class RefundDecisionDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @Type(() => Object)
  @IsString()
  @MaxLength(1000)
  note!: string;
}

export class ExecuteRefundDto {
  @Type(() => Object)
  @IsString()
  @MaxLength(300)
  executionReference!: string;
}

export class SplitPartDto {
  @Type(() => Object)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01) @Max(9999999999.99)
  amount!: number;

  @IsOptional()
  @Type(() => Object)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0) @Max(9999999999.99)
  discountAmount?: number;
}

export class SplitBillDto {
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => SplitPartDto)
  parts!: SplitPartDto[];
}

export class DiscountRequestDto {
  @IsOptional()
  @Type(() => Object)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01) @Max(9999999999.99)
  amount?: number;

  @IsOptional()
  @Type(() => Object)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  @Max(100)
  percentage?: number;

  @Type(() => Object)
  @IsString()
  @MaxLength(1000)
  reason!: string;
}

export class PromotionCodeDto {
  @Type(() => Object)
  @IsString()
  @MaxLength(200)
  code!: string;
}

export class DiscountDecisionDto {
  @IsIn(['APPROVED', 'REJECTED'])
  decision!: 'APPROVED' | 'REJECTED';

  @Type(() => Object)
  @IsString()
  @MaxLength(1000)
  reason!: string;
}
