import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { PermissionGuard } from '../../auth/guards/permission.guard.js';
import { CorrectAttendanceDto, CreateShiftAssignmentDto } from './dto/attendance.dto.js';
import { AttendanceService } from './attendance.service.js';

@ApiTags('Attendance and Shifts')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('api/v1')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Get('shifts')
  @RequirePermissions('SHIFT_VIEW')
  shifts() { return this.attendance.listShifts(); }

  @Get('shift-assignments')
  @RequirePermissions('SHIFT_VIEW')
  assignments(@CurrentUser() user: AuthenticatedUser, @Query('from') from?: string, @Query('to') to?: string) {
    return this.attendance.listAssignments(user, from, to);
  }

  @Post('shift-assignments')
  @RequirePermissions('SHIFT_MANAGE')
  assign(@Body() dto: CreateShiftAssignmentDto, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.assign(dto, user);
  }

  @Post('shift-assignments/:id/check-in')
  @RequirePermissions('ATTENDANCE_SELF')
  checkIn(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkIn(id, user);
  }

  @Post('shift-assignments/:id/check-out')
  @RequirePermissions('ATTENDANCE_SELF')
  checkOut(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkOut(id, user);
  }

  @Get('attendance')
  @RequirePermissions('ATTENDANCE_VIEW')
  records(@CurrentUser() user: AuthenticatedUser, @Query('userId', new ParseUUIDPipe({ optional: true })) userId?: string, @Query('from') from?: string, @Query('to') to?: string) {
    return this.attendance.listAttendance(user, userId, from, to);
  }

  @Post('attendance/check-in')
  @RequirePermissions('ATTENDANCE_SELF')
  checkInWithoutAssignment(@CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkInWithoutAssignment(user);
  }

  @Post('attendance/:id/check-out')
  @RequirePermissions('ATTENDANCE_SELF')
  checkOutAttendance(@Param('id', new ParseUUIDPipe()) id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.checkOutAttendance(id, user);
  }

  @Get('attendance/me')
  @RequirePermissions('ATTENDANCE_SELF')
  myAttendance(@CurrentUser() user: AuthenticatedUser) {
    return this.attendance.listMyAttendance(user);
  }

  @Patch('attendance/:id/correction')
  @RequirePermissions('ATTENDANCE_CORRECT')
  correct(@Param('id', new ParseUUIDPipe()) id: string, @Body() dto: CorrectAttendanceDto, @CurrentUser() user: AuthenticatedUser) {
    return this.attendance.correctAttendance(id, dto, user);
  }
}
