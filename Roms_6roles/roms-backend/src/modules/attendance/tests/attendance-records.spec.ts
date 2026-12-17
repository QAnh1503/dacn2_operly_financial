import { describe, expect, it, vi } from 'vitest';
import { attendanceRecords } from '../attendance-records.js';

describe('Attendance parameterized persistence', () => {
  it('binds a null assignment and persistent marker when creating an exception', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([{ id: 'attendance-id', shiftAssignmentId: null, outOfSchedule: true }]) };
    const now = new Date('2026-12-15T02:00:00Z');
    const result = await attendanceRecords.create(db, 'employee-id', null, now, true);
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.strings.join('?')).toContain('"out_of_schedule"');
    expect(query.strings.join('?')).toContain('INSERT INTO "attendances"');
    expect(query.values).toEqual([expect.any(String), 'employee-id', null, now, true]);
    expect(result).toMatchObject({ shiftAssignmentId: null, outOfSchedule: true });
  });

  it('sets the persistent marker on an existing assignment check-in', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([{ outOfSchedule: true }]) };
    const now = new Date();
    await attendanceRecords.checkIn(db, 'id', now, true);
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.strings.join('?')).toContain('"out_of_schedule" =');
    expect(query.values).toEqual([now, true, 'id']);
  });

  it('returns unassigned attendance through a nullable LEFT JOIN', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([{ id: 'id', shiftAssignmentId: null, outOfSchedule: true, fullName: 'Staff', assignedDate: null, shiftName: null }]) };
    const rows = await attendanceRecords.list(db, 'employee-id');
    expect(rows[0]).toMatchObject({ outOfSchedule: true, shiftAssignment: null, user: { fullName: 'Staff' } });
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.strings.join('?')).toContain('LEFT JOIN "shift_assignments"');
    expect(query.values).toContain('employee-id');
  });

  it('checks active attendance across all employee assignments, including null assignments', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([]) };
    await attendanceRecords.active(db, 'employee-id', 'exclude-id');
    const query = db.$queryRaw.mock.calls[0][0];
    expect(query.strings.join('?')).toContain('"check_out_time" IS NULL');
    expect(query.strings.join('?')).not.toContain('"shift_assignment_id"');
    expect(query.values).toEqual(['employee-id', 'exclude-id']);
  });

  it('leaves the original exception marker intact during correction', async () => {
    const db = { $queryRaw: vi.fn().mockResolvedValue([{ outOfSchedule: true }]) };
    await attendanceRecords.correct(db, 'id', new Date(), null, 'ON_TIME');
    const sql = db.$queryRaw.mock.calls[0][0].strings.join('?');
    const setClause = sql.slice(sql.indexOf('SET'), sql.indexOf('WHERE'));
    expect(setClause).not.toContain('out_of_schedule');
  });
});
