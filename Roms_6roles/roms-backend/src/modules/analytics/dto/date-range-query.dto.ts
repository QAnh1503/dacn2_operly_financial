import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  Equals,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';
import { isValidCalendarDate } from '../utils/date-range.util.js';

@ValidatorConstraint({ name: 'isChronologicalDateRange', async: false })
export class IsChronologicalDateRangeConstraint implements ValidatorConstraintInterface {
  private getFields(args: ValidationArguments): [string, string] {
    const [startField = 'startDate', endField = 'endDate'] = (args.constraints ?? []) as [
      string?,
      string?,
    ];
    return [startField, endField];
  }

  validate(_value: unknown, args: ValidationArguments): boolean {
    const [startField, endField] = this.getFields(args);
    const obj = args.object as Record<string, string | undefined>;
    const startVal = obj[startField];
    const endVal = obj[endField];

    if (!startVal || !endVal) {
      return true; // Let required checks handle missing values
    }

    if (!isValidCalendarDate(startVal) || !isValidCalendarDate(endVal)) {
      return false;
    }

    return startVal <= endVal;
  }

  defaultMessage(args: ValidationArguments): string {
    const [startField, endField] = this.getFields(args);
    const obj = args.object as Record<string, string | undefined>;
    const startVal = obj[startField];
    const endVal = obj[endField];

    if (startVal && !isValidCalendarDate(startVal)) {
      return `${startField} "${startVal}" is not a valid calendar date`;
    }
    if (endVal && !isValidCalendarDate(endVal)) {
      return `${endField} "${endVal}" is not a valid calendar date`;
    }
    return `${startField} (${startVal}) cannot be after ${endField} (${endVal})`;
  }
}

export function IsChronologicalDateRange(
  validationOptions?: ValidationOptions,
  startField: string = 'startDate',
  endField: string = 'endDate',
) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [startField, endField],
      validator: IsChronologicalDateRangeConstraint,
    });
  };
}

export class DateRangeQueryDto {
  @ApiProperty({
    description: 'Inclusive start date in YYYY-MM-DD format (interpreted in Asia/Ho_Chi_Minh)',
    example: '2026-10-01',
  })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'startDate must be formatted as YYYY-MM-DD',
  })
  startDate!: string;

  @ApiProperty({
    description:
      'Inclusive end date in YYYY-MM-DD format from consumer perspective. Internally extends to 00:00:00 of following day.',
    example: '2026-10-31',
  })
  @IsNotEmpty()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'endDate must be formatted as YYYY-MM-DD',
  })
  @IsChronologicalDateRange()
  endDate!: string;

  @ApiPropertyOptional({
    description:
      'Reporting timezone identifier. Only "Asia/Ho_Chi_Minh" (UTC+7) is supported. Defaults to "Asia/Ho_Chi_Minh".',
    example: 'Asia/Ho_Chi_Minh',
    default: 'Asia/Ho_Chi_Minh',
    enum: ['Asia/Ho_Chi_Minh'],
  })
  @IsOptional()
  @IsString()
  @Equals('Asia/Ho_Chi_Minh', {
    message: 'Only timezone "Asia/Ho_Chi_Minh" is supported',
  })
  timezone?: string = 'Asia/Ho_Chi_Minh';
}

export class HistoricalReportQueryDto extends DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'On first load, move an empty window back to the latest eligible activity.',
    enum: ['latest'],
  })
  @IsOptional()
  @Equals('latest')
  dateMode?: 'latest';
}
