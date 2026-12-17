import { ConflictException, ForbiddenException, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AttendanceService } from '../attendance.service.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { RoleName, type AttendanceStatus } from '../../../generated/prisma/enums.js';
import { attendanceRecords } from '../attendance-records.js';

function makeService() {
  const prisma = {
    user: { findUnique: vi.fn() }, shift: { findUnique: vi.fn() }, shiftAssignment: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    attendance: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() }, auditLog: { create: vi.fn(), findMany: vi.fn() },
    $queryRaw: vi.fn(),
    $transaction: vi.fn(async (callback: (tx: typeof prisma) => unknown) => callback(prisma)),
  };
  prisma.shiftAssignment.findUnique.mockResolvedValue({ id: 'assignment-id', userId: 'staff-id', assignedDate: new Date('2026-12-15T00:00:00Z'), shift: { startTime: '07:00', endTime: '15:00' } });
  prisma.attendance.findUnique.mockResolvedValue(null);
  prisma.attendance.findFirst.mockResolvedValue(null);
  prisma.attendance.create.mockImplementation(async ({ data }) => ({ id: 'attendance-id', status: 'ON_TIME', ...data }));
  prisma.attendance.update.mockImplementation(async ({ data }) => ({ id: 'attendance-id', userId: 'staff-id', shiftAssignmentId: 'assignment-id', status: 'ON_TIME', ...await prisma.attendance.findUnique({}), ...data }));
  prisma.auditLog.findMany.mockResolvedValue([]);
  vi.spyOn(attendanceRecords, 'byId').mockImplementation(async (_db, id) => prisma.attendance.findUnique({ where: { id } }));
  vi.spyOn(attendanceRecords, 'byAssignment').mockImplementation(async (_db, id) => prisma.attendance.findUnique({ where: { shiftAssignmentId: id } }));
  vi.spyOn(attendanceRecords, 'active').mockImplementation(async () => prisma.attendance.findFirst());
  vi.spyOn(attendanceRecords, 'create').mockImplementation(async (_db, userId, shiftAssignmentId, checkInTime, outOfSchedule) => prisma.attendance.create({ data: { userId, shiftAssignmentId, checkInTime, outOfSchedule } }));
  vi.spyOn(attendanceRecords, 'checkIn').mockImplementation(async (_db, id, checkInTime, outOfSchedule) => prisma.attendance.update({ where: { id }, data: { checkInTime, outOfSchedule } }));
  vi.spyOn(attendanceRecords, 'checkOut').mockImplementation(async (_db, id, checkOutTime) => ({ ...await prisma.attendance.findUnique({ where: { id } }), ...await prisma.attendance.update({ where: { id }, data: { checkOutTime } }) }));
  vi.spyOn(attendanceRecords, 'correct').mockImplementation(async (_db, id, checkInTime, checkOutTime, status) => prisma.attendance.update({ where: { id }, data: { checkInTime, checkOutTime, status } }));
  vi.spyOn(attendanceRecords, 'list').mockImplementation(async (_db, userId) => prisma.attendance.findMany({ where: { userId } }));
  return { service: new AttendanceService(prisma as unknown as PrismaService), prisma };
}

describe('AttendanceService ownership and validation', () => {
  const staff = { userId: 'staff-id', email: null, phone: 'x', fullName: 'Staff', role: RoleName.WAITER };
  const prior = () => ({ id: 'attendance-id', userId: 'staff-id', shiftAssignmentId: 'assignment-id', checkInTime: new Date('2026-12-15T01:00:00Z'), checkOutTime: null, status: 'ON_TIME', outOfSchedule: false });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-15T02:00:00Z'));
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'false');
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

  it('allows check-in exactly 30 minutes before the scheduled shift start', async () => {
    vi.setSystemTime(new Date('2026-12-14T23:30:00Z'));
    const { service, prisma } = makeService();
    const result = await service.checkIn('assignment-id', staff);
    expect(result.outOfSchedule).toBe(false);
    expect(prisma.attendance.create).toHaveBeenCalledWith({ data: { userId: 'staff-id', shiftAssignmentId: 'assignment-id', checkInTime: new Date(), outOfSchedule: false } });
  });

  it('rejects check-in more than 30 minutes before shift start', async () => {
    vi.setSystemTime(new Date('2026-12-14T23:29:59Z'));
    const { service, prisma } = makeService();
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('records actual check-in during the shift without automatically marking lateness', async () => {
    const { service, prisma } = makeService();
    await service.checkIn('assignment-id', staff);
    const data = prisma.attendance.create.mock.calls[0][0].data;
    expect(data.checkInTime).toEqual(new Date('2026-12-15T02:00:00Z'));
    expect(data).not.toHaveProperty('status');
  });

  it('allows check-in exactly at the scheduled shift end', async () => {
    vi.setSystemTime(new Date('2026-12-15T08:00:00Z'));
    const { service } = makeService();
    expect((await service.checkIn('assignment-id', staff)).outOfSchedule).toBe(false);
  });

  it.each(['2026-12-15T08:01:00Z', '2026-12-14T22:00:00Z'])(
    'marks out-of-schedule check-in at %s when testing mode is enabled', async (now) => {
      vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
      vi.setSystemTime(new Date(now));
      const { service, prisma } = makeService();
      expect((await service.checkIn('assignment-id', staff)).outOfSchedule).toBe(true);
      expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'ATTENDANCE_CHECK_IN', newValues: expect.objectContaining({ outOfSchedule: true, exception: 'DEVELOPMENT_OUT_OF_SHIFT', checkInTime: now.replace('Z', '.000Z') }) }) }));
    },
  );

  it('rejects out-of-schedule check-in with testing mode disabled', async () => {
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));
    const { service } = makeService();
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
  });

  it('defaults missing testing configuration to disabled', async () => {
    delete process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN;
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));
    const { service } = makeService();
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
  });

  it.each(['production', 'staging', ''])('never enables exceptions in environment %s', async (environment) => {
    vi.stubEnv('NODE_ENV', environment);
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));
    const { service, prisma } = makeService();
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('allows development exceptions only with an explicit true flag', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    vi.setSystemTime(new Date('2026-12-15T09:00:00Z'));
    const { service } = makeService();
    expect((await service.checkIn('assignment-id', staff)).outOfSchedule).toBe(true);
  });

  it('does not invent an assignment when testing mode is enabled but none exists', async () => {
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    const { service, prisma } = makeService();
    prisma.shiftAssignment.findUnique.mockResolvedValue(null);
    await expect(service.checkIn('missing-id', staff)).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
    expect(prisma.shiftAssignment.create).not.toHaveBeenCalled();
  });

  it('allows check-out after scheduled shift end', async () => {
    vi.setSystemTime(new Date('2026-12-15T11:00:00Z'));
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue(prior());
    await service.checkOut('assignment-id', staff);
    expect(prisma.attendance.update).toHaveBeenCalledWith({ where: { id: 'attendance-id' }, data: { checkOutTime: new Date() } });
  });

  it('allows check-out for an exception check-in even after the testing flag is disabled', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ ...prior(), outOfSchedule: true });
    expect((await service.checkOut('assignment-id', staff)).outOfSchedule).toBe(true);
  });

  it('rejects check-out without a check-in', async () => {
    const { service, prisma } = makeService();
    await expect(service.checkOut('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('rejects duplicate check-in for the same assignment', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue(prior());
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('rejects an active check-in for another assignment of the same employee', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findFirst.mockResolvedValue({ id: 'other-attendance' });
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('requires a non-empty correction reason', async () => {
    const { service, prisma } = makeService();
    await expect(service.correctAttendance('attendance-id', { reason: '   ' }, { ...staff, role: RoleName.MANAGER })).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('appends an audit record with locked historical values for a Manager correction', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue(prior());
    await service.correctAttendance('attendance-id', { reason: 'Correct clock entry', checkInTime: '2026-12-15T00:30:00Z' }, { ...staff, role: RoleName.MANAGER });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'ATTENDANCE_CORRECTED', oldValues: expect.objectContaining({ checkInTime: '2026-12-15T01:00:00.000Z' }), newValues: expect.objectContaining({ reason: 'Correct clock entry', checkInTime: '2026-12-15T00:30:00.000Z' }) }) }));
    expect(prisma.$queryRaw.mock.calls.map(([sql]) => sql.strings.join('?'))).toEqual([
      expect.stringContaining('FROM "users"'), expect.stringContaining('FROM "shift_assignments"'), expect.stringContaining('FROM "attendances"'),
    ]);
  });

  it('denies corrections by ordinary staff', async () => {
    const { service, prisma } = makeService();
    await expect(service.correctAttendance('attendance-id', { reason: 'Change' }, staff)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('rejects staff access to another employee attendance list', async () => {
    const { service, prisma } = makeService();
    await expect(service.listAttendance(staff, 'other-user')).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.findMany).not.toHaveBeenCalled();
  });

  it('returns a persistent exception marker in attendance listings', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findMany.mockResolvedValue([{ ...prior(), outOfSchedule: true }]);
    expect((await service.listAttendance(staff, undefined))[0].outOfSchedule).toBe(true);
    expect(prisma.attendance.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'staff-id' } }));
  });

  it('supports an overnight shift on the following calendar day', async () => {
    vi.setSystemTime(new Date('2026-12-15T18:00:00Z')); // Dec 16 01:00 Vietnam.
    const { service, prisma } = makeService();
    prisma.shiftAssignment.findUnique.mockResolvedValue({ id: 'assignment-id', userId: 'staff-id', assignedDate: new Date('2026-12-15T00:00:00Z'), shift: { startTime: '22:00', endTime: '06:00' } });
    expect((await service.checkIn('assignment-id', staff)).outOfSchedule).toBe(false);
  });

  it('rejects check-in after an overnight shift ends', async () => {
    vi.setSystemTime(new Date('2026-12-15T23:01:00Z')); // Dec 16 06:01 Vietnam.
    const { service, prisma } = makeService();
    prisma.shiftAssignment.findUnique.mockResolvedValue({ id: 'assignment-id', userId: 'staff-id', assignedDate: new Date('2026-12-15T00:00:00Z'), shift: { startTime: '22:00', endTime: '06:00' } });
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ConflictException);
  });

  it('persists a no-assignment test check-in with the authenticated owner and actual time', async () => {
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    const { service, prisma } = makeService();
    const result = await service.checkInWithoutAssignment(staff);
    expect(result).toMatchObject({ userId: 'staff-id', shiftAssignmentId: null, outOfSchedule: true, checkInTime: new Date() });
    expect(prisma.shiftAssignment.findUnique).not.toHaveBeenCalled();
    expect(prisma.shiftAssignment.create).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ newValues: expect.objectContaining({ exception: 'DEVELOPMENT_NO_ASSIGNMENT', shiftAssignmentId: null }) }) }));
  });

  it.each(['false', undefined])('rejects no-assignment check-in when flag is %s', async (flag) => {
    if (flag === undefined) delete process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN;
    else vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', flag);
    const { service, prisma } = makeService();
    await expect(service.checkInWithoutAssignment(staff)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('rejects no-assignment check-in in production even with the flag enabled', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    const { service, prisma } = makeService();
    await expect(service.checkInWithoutAssignment(staff)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('completes no-assignment checkout by attendance ID after the testing flag is disabled', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ ...prior(), shiftAssignmentId: null, outOfSchedule: true });
    const result = await service.checkOutAttendance('attendance-id', staff);
    expect(result.outOfSchedule).toBe(true);
    expect(result.shiftAssignmentId).toBeNull();
    expect(result.checkOutTime).toEqual(new Date());
    expect(prisma.$queryRaw.mock.calls.map(([sql]) => sql.strings.join('?'))).toEqual([expect.stringContaining('FROM "users"'), expect.stringContaining('FROM "attendances"')]);
  });

  it('denies no-assignment checkout belonging to another employee', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ ...prior(), userId: 'other-user', shiftAssignmentId: null });
    await expect(service.checkOutAttendance('attendance-id', staff)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('rejects duplicate active unassigned check-ins', async () => {
    vi.stubEnv('ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN', 'true');
    const { service, prisma } = makeService();
    prisma.attendance.findFirst.mockResolvedValue({ id: 'active-id' });
    await expect(service.checkInWithoutAssignment(staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('rejects a second checkout on an unassigned attendance record', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ ...prior(), shiftAssignmentId: null, outOfSchedule: true, checkOutTime: new Date() });
    await expect(service.checkOutAttendance('attendance-id', staff)).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });

  it('corrects unassigned attendance without fabricating a shift or erasing exception history', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ ...prior(), shiftAssignmentId: null, outOfSchedule: true });
    await service.correctAttendance('attendance-id', { reason: 'Fix test clock' }, { ...staff, role: RoleName.MANAGER });
    expect(prisma.$queryRaw.mock.calls.map(([sql]) => sql.strings.join('?'))).toEqual([expect.stringContaining('FROM "users"'), expect.stringContaining('FROM "attendances"')]);
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ action: 'ATTENDANCE_CORRECTED', newValues: expect.objectContaining({ reason: 'Fix test clock' }) }) }));
    expect(prisma.shiftAssignment.create).not.toHaveBeenCalled();
  });

  it('prevents staff from checking in for another user assignment', async () => {
    const { service, prisma } = makeService();
    prisma.shiftAssignment.findUnique.mockResolvedValue({ id: 'assignment-id', userId: 'other-id' });
    await expect(service.checkIn('assignment-id', staff)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.attendance.create).not.toHaveBeenCalled();
  });

  it('rejects invalid attendance status corrections', async () => {
    const { service, prisma } = makeService();
    prisma.attendance.findUnique.mockResolvedValue({ id: 'attendance-id', checkInTime: null, checkOutTime: null, status: 'ON_TIME' });
    await expect(service.correctAttendance('attendance-id', { status: 'UNKNOWN' as AttendanceStatus, reason: 'Fix' }, { ...staff, role: RoleName.MANAGER })).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(prisma.attendance.update).not.toHaveBeenCalled();
  });
});
