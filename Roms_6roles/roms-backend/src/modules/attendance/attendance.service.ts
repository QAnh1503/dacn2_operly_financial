import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { AttendanceStatus, Prisma, RoleName } from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { CorrectAttendanceDto, CreateShiftAssignmentDto } from './dto/attendance.dto.js';
import { allowsOutOfShiftCheckIn, shiftWindow } from './attendance-policy.js';
import { attendanceRecords } from './attendance-records.js';

const assignmentSelect = {
  id: true,
  assignedDate: true,
  createdAt: true,
  shift: { select: { id: true, name: true, startTime: true, endTime: true } },
  user: { select: { id: true, fullName: true, role: { select: { name: true } } } },
  attendances: { select: { id: true, checkInTime: true, checkOutTime: true, status: true } },
} satisfies Prisma.ShiftAssignmentSelect;

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService) {}

  listShifts() {
    return this.prisma.shift.findMany({
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, startTime: true, endTime: true },
    });
  }

  listAssignments(actor: AuthenticatedUser, from?: string, to?: string) {
    const privileged = actor.role === RoleName.MANAGER;
    return this.prisma.shiftAssignment.findMany({
      where: {
        ...(privileged ? {} : { userId: actor.userId }),
        ...(from || to ? { assignedDate: { ...(from ? { gte: this.dateOnly(from) } : {}), ...(to ? { lte: this.dateOnly(to) } : {}) } } : {}),
      },
      orderBy: [{ assignedDate: 'desc' }, { createdAt: 'desc' }],
      take: 250,
      select: assignmentSelect,
    });
  }

  async assign(dto: CreateShiftAssignmentDto, actor: AuthenticatedUser) {
    const assignedDate = this.dateOnly(dto.assignedDate);
    const [user, shift] = await Promise.all([
      this.prisma.user.findUnique({ where: { id: dto.userId }, select: { id: true, isActive: true, role: { select: { name: true } } } }),
      this.prisma.shift.findUnique({ where: { id: dto.shiftId }, select: { id: true } }),
    ]);
    if (!user || !user.isActive || (user.role.name === RoleName.CUSTOMER || user.role.name === RoleName.ADMIN)) {
      throw new UnprocessableEntityException('Shift assignments require an active staff account');
    }
    if (!shift) throw new NotFoundException('Shift not found');
    try {
      return await this.prisma.$transaction(async (tx) => {
        const assignment = await tx.shiftAssignment.create({
          data: { userId: user.id, shiftId: shift.id, assignedDate },
          select: assignmentSelect,
        });
        await tx.auditLog.create({
          data: {
            userId: actor.userId,
            action: 'SHIFT_ASSIGNED',
            entityName: 'shift_assignments',
            entityId: assignment.id,
            newValues: { userId: user.id, shiftId: shift.id, assignedDate: assignedDate.toISOString().slice(0, 10) },
          },
        });
        return assignment;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This staff member already has this shift assignment for the date');
      }
      throw error;
    }
  }

  async checkIn(assignmentId: string, actor: AuthenticatedUser) {
    this.assertStaff(actor);
    return this.prisma.$transaction(async (tx) => {
      // All attendance mutations lock employee, assignment, then attendance, in that order.
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${actor.userId}::uuid FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "shift_assignments" WHERE "id" = ${assignmentId}::uuid FOR UPDATE`);
      const assignment = await tx.shiftAssignment.findUnique({ where: { id: assignmentId }, select: { id: true, userId: true, assignedDate: true, shift: { select: { startTime: true, endTime: true } } } });
      if (!assignment) throw new NotFoundException('Shift assignment not found; check-in requires your own real assignment');
      if (assignment.userId !== actor.userId) throw new ForbiddenException('Attendance can only be recorded for your own assignment');
      const now = new Date();
      const window = shiftWindow(assignment.assignedDate, assignment.shift.startTime, assignment.shift.endTime);
      const outOfSchedule = now < window.earliestCheckIn || now > window.end;
      if (outOfSchedule && !allowsOutOfShiftCheckIn()) throw new ConflictException('Check-in is allowed from 30 minutes before shift start through shift end');
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "attendances" WHERE "shift_assignment_id" = ${assignmentId}::uuid FOR UPDATE`);
      const existing = await attendanceRecords.byAssignment(tx, assignmentId);
      if (existing && existing.userId !== actor.userId) throw new ForbiddenException('Attendance ownership does not match the assignment');
      if (existing?.checkInTime) throw new ConflictException('Attendance is already checked in');
      if (existing?.checkOutTime) throw new ConflictException('Attendance has an invalid sequence');
      const active = await attendanceRecords.active(tx, actor.userId);
      if (active) throw new ConflictException('Complete your active attendance before checking in again');
      const attendance = existing
        ? await attendanceRecords.checkIn(tx, existing.id, now, outOfSchedule)
        : await attendanceRecords.create(tx, actor.userId, assignmentId, now, outOfSchedule);
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'ATTENDANCE_CHECK_IN', entityName: 'attendances', entityId: attendance.id, newValues: { shiftAssignmentId: assignmentId, checkInTime: now.toISOString(), outOfSchedule, exception: outOfSchedule ? 'DEVELOPMENT_OUT_OF_SHIFT' : null, scheduledStart: window.start.toISOString(), scheduledEnd: window.end.toISOString() } } });
      return { ...attendance, outOfSchedule };
    });
  }

  async checkInWithoutAssignment(actor: AuthenticatedUser) {
    this.assertStaff(actor);
    if (!allowsOutOfShiftCheckIn()) throw new ForbiddenException('Unassigned check-in requires explicit development/test configuration');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${actor.userId}::uuid FOR UPDATE`);
      if (await attendanceRecords.active(tx, actor.userId)) throw new ConflictException('Complete your active attendance before checking in again');
      const now = new Date();
      const attendance = await attendanceRecords.create(tx, actor.userId, null, now, true);
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'ATTENDANCE_CHECK_IN', entityName: 'attendances', entityId: attendance.id, newValues: { shiftAssignmentId: null, checkInTime: now.toISOString(), outOfSchedule: true, exception: 'DEVELOPMENT_NO_ASSIGNMENT' } } });
      return attendance;
    });
  }

  async checkOutAttendance(id: string, actor: AuthenticatedUser) {
    this.assertStaff(actor);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${actor.userId}::uuid FOR UPDATE`);
      const target = await attendanceRecords.byId(tx, id);
      if (!target) throw new NotFoundException('Attendance record not found');
      if (target.userId !== actor.userId) throw new ForbiddenException('Attendance can only be recorded for yourself');
      if (target.shiftAssignmentId) await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "shift_assignments" WHERE "id" = ${target.shiftAssignmentId}::uuid FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "attendances" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const attendance = await attendanceRecords.byId(tx, id);
      if (!attendance || attendance.userId !== actor.userId || attendance.shiftAssignmentId !== target.shiftAssignmentId) throw new ConflictException('Attendance ownership changed; reload and retry');
      return this.finishCheckOut(tx, attendance, actor);
    });
  }

  async checkOut(assignmentId: string, actor: AuthenticatedUser) {
    this.assertStaff(actor);
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${actor.userId}::uuid FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "shift_assignments" WHERE "id" = ${assignmentId}::uuid FOR UPDATE`);
      const assignment = await tx.shiftAssignment.findUnique({ where: { id: assignmentId }, select: { userId: true } });
      if (!assignment) throw new NotFoundException('Shift assignment not found');
      if (assignment.userId !== actor.userId) throw new ForbiddenException('Attendance can only be recorded for your own assignment');
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "attendances" WHERE "shift_assignment_id" = ${assignmentId}::uuid FOR UPDATE`);
      const attendance = await attendanceRecords.byAssignment(tx, assignmentId);
      if (attendance && attendance.userId !== actor.userId) throw new ForbiddenException('Attendance ownership does not match the assignment');
      if (!attendance) throw new ConflictException('Check in before checking out');
      return this.finishCheckOut(tx, attendance, actor);
    });
  }

  async listAttendance(actor: AuthenticatedUser, userId: string | undefined, from?: string, to?: string) {
    const privileged = actor.role === RoleName.MANAGER;
    if (!privileged && userId && userId !== actor.userId) throw new ForbiddenException('Staff may only view their own attendance');
    return attendanceRecords.list(this.prisma, privileged ? userId : actor.userId, from ? this.dateTime(from) : undefined, to ? this.dateTime(to) : undefined);
  }

  listMyAttendance(actor: AuthenticatedUser) {
    this.assertStaff(actor);
    return attendanceRecords.list(this.prisma, actor.userId);
  }

  async correctAttendance(id: string, dto: CorrectAttendanceDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.MANAGER) throw new ForbiddenException('Only Managers may correct attendance');
    const reason = dto.reason.trim();
    if (!reason) throw new UnprocessableEntityException('Correction reason is required');
    if (dto.status && !Object.values(AttendanceStatus).includes(dto.status as AttendanceStatus)) {
      throw new UnprocessableEntityException('Unknown attendance status');
    }
    const target = await attendanceRecords.byId(this.prisma, id);
    if (!target) throw new NotFoundException('Attendance record not found');
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "users" WHERE "id" = ${target.userId}::uuid FOR UPDATE`);
      if (target.shiftAssignmentId) await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "shift_assignments" WHERE "id" = ${target.shiftAssignmentId}::uuid FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "attendances" WHERE "id" = ${id}::uuid FOR UPDATE`);
      const prior = await attendanceRecords.byId(tx, id);
      if (!prior) throw new NotFoundException('Attendance record not found');
      if (prior.userId !== target.userId || prior.shiftAssignmentId !== target.shiftAssignmentId) throw new ConflictException('Attendance ownership changed; reload and retry');
      const checkInTime = dto.checkInTime === undefined ? prior.checkInTime : this.dateTime(dto.checkInTime);
      const checkOutTime = dto.checkOutTime === undefined ? prior.checkOutTime : this.dateTime(dto.checkOutTime);
      if (checkOutTime && !checkInTime) throw new UnprocessableEntityException('Check-out requires check-in');
      if (checkInTime && checkOutTime && checkOutTime < checkInTime) throw new UnprocessableEntityException('Check-out must occur after check-in');
      if (checkInTime && !checkOutTime) {
        const active = await attendanceRecords.active(tx, prior.userId, id);
        if (active) throw new ConflictException('This correction would create a duplicate active check-in');
      }
      const updated = await attendanceRecords.correct(tx, id, checkInTime, checkOutTime, dto.status ?? prior.status);
      await tx.auditLog.create({ data: { userId: actor.userId, action: 'ATTENDANCE_CORRECTED', entityName: 'attendances', entityId: id, oldValues: { checkInTime: prior.checkInTime?.toISOString() ?? null, checkOutTime: prior.checkOutTime?.toISOString() ?? null, status: prior.status }, newValues: { checkInTime: updated.checkInTime?.toISOString() ?? null, checkOutTime: updated.checkOutTime?.toISOString() ?? null, status: updated.status, reason } } });
      return updated;
    });
  }

  private assertStaff(actor: AuthenticatedUser) {
    if (actor.role === RoleName.CUSTOMER || actor.role === RoleName.ADMIN) throw new ForbiddenException('Attendance requires a staff account');
  }

  private async finishCheckOut(tx: Prisma.TransactionClient, attendance: import('./attendance-records.js').AttendanceRecord, actor: AuthenticatedUser) {
    if (!attendance.checkInTime) throw new ConflictException('Check in before checking out');
    if (attendance.checkOutTime) throw new ConflictException('Attendance is already checked out');
    const now = new Date();
    if (now < attendance.checkInTime) throw new ConflictException('Check-out cannot precede check-in');
    const updated = await attendanceRecords.checkOut(tx, attendance.id, now);
    await tx.auditLog.create({ data: { userId: actor.userId, action: 'ATTENDANCE_CHECK_OUT', entityName: 'attendances', entityId: updated.id, oldValues: { checkOutTime: null }, newValues: { shiftAssignmentId: attendance.shiftAssignmentId, checkOutTime: now.toISOString(), outOfSchedule: attendance.outOfSchedule } } });
    return updated;
  }

  private dateOnly(value: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new UnprocessableEntityException('Date filters must use YYYY-MM-DD');
    const parsed = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value.slice(0, 10)) {
      throw new UnprocessableEntityException('Invalid calendar date');
    }
    return parsed;
  }

  private dateTime(value: string) {
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) throw new UnprocessableEntityException('Invalid date-time filter');
    return parsed;
  }
}
