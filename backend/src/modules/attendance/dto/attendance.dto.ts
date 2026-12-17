import { IsDateString, IsEnum, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { AttendanceStatus } from '../../../generated/prisma/enums.js';

export class CreateShiftAssignmentDto {
  @IsUUID()
  userId!: string;

  @IsUUID()
  shiftId!: string;

  @IsDateString()
  assignedDate!: string;
}

export class CorrectAttendanceDto {
  @IsOptional()
  @IsDateString()
  checkInTime?: string;

  @IsOptional()
  @IsDateString()
  checkOutTime?: string;

  @IsOptional()
  @IsEnum(AttendanceStatus)
  status?: AttendanceStatus;

  @IsString()
  @MaxLength(1000)
  reason!: string;
}
