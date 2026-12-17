import { randomUUID } from 'node:crypto';
import { AttendanceStatus, Prisma } from '../../generated/prisma/client.js';

export interface AttendanceRecord {
  id: string;
  userId: string;
  shiftAssignmentId: string | null;
  checkInTime: Date | null;
  checkOutTime: Date | null;
  gpsLatitude: number | null;
  gpsLongitude: number | null;
  status: AttendanceStatus;
  outOfSchedule: boolean;
}

type Db = Pick<Prisma.TransactionClient, '$queryRaw'>;
const columns = Prisma.sql`"id", "user_id" AS "userId", "shift_assignment_id" AS "shiftAssignmentId",
  "check_in_time" AS "checkInTime", "check_out_time" AS "checkOutTime",
  "gps_latitude" AS "gpsLatitude", "gps_longitude" AS "gpsLongitude", "status", "out_of_schedule" AS "outOfSchedule"`;

/** Parameterized attendance persistence supports the new shape without editing/regenerating Client. */
export const attendanceRecords = {
  async byId(db: Db, id: string) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`SELECT ${columns} FROM "attendances" WHERE "id" = ${id}::uuid`);
    return rows[0] ?? null;
  },
  async byAssignment(db: Db, assignmentId: string) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`SELECT ${columns} FROM "attendances" WHERE "shift_assignment_id" = ${assignmentId}::uuid`);
    return rows[0] ?? null;
  },
  async active(db: Db, userId: string, excludeId?: string) {
    const rows = await db.$queryRaw<{ id: string }[]>(Prisma.sql`SELECT "id" FROM "attendances"
      WHERE "user_id" = ${userId}::uuid AND "check_in_time" IS NOT NULL AND "check_out_time" IS NULL
      ${excludeId ? Prisma.sql`AND "id" <> ${excludeId}::uuid` : Prisma.empty} LIMIT 1`);
    return rows[0] ?? null;
  },
  async create(db: Db, userId: string, assignmentId: string | null, now: Date, outOfSchedule: boolean) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`INSERT INTO "attendances"
      ("id", "user_id", "shift_assignment_id", "check_in_time", "out_of_schedule")
      VALUES (${randomUUID()}::uuid, ${userId}::uuid, ${assignmentId}::uuid, ${now}, ${outOfSchedule}) RETURNING ${columns}`);
    return rows[0];
  },
  async checkIn(db: Db, id: string, now: Date, outOfSchedule: boolean) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`UPDATE "attendances"
      SET "check_in_time" = ${now}, "out_of_schedule" = ${outOfSchedule} WHERE "id" = ${id}::uuid RETURNING ${columns}`);
    return rows[0];
  },
  async checkOut(db: Db, id: string, now: Date) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`UPDATE "attendances"
      SET "check_out_time" = ${now} WHERE "id" = ${id}::uuid RETURNING ${columns}`);
    return rows[0];
  },
  async correct(db: Db, id: string, checkIn: Date | null, checkOut: Date | null, status: AttendanceStatus) {
    const rows = await db.$queryRaw<AttendanceRecord[]>(Prisma.sql`UPDATE "attendances"
      SET "check_in_time" = ${checkIn}, "check_out_time" = ${checkOut}, "status" = ${status}::"AttendanceStatus"
      WHERE "id" = ${id}::uuid RETURNING ${columns}`);
    return rows[0];
  },
  async list(db: Db, userId?: string, from?: Date, to?: Date) {
    const rows = await db.$queryRaw<(AttendanceRecord & { fullName: string; assignedDate: Date | null; shiftName: string | null })[]>(Prisma.sql`
      SELECT a."id", a."user_id" AS "userId", a."shift_assignment_id" AS "shiftAssignmentId",
        a."check_in_time" AS "checkInTime", a."check_out_time" AS "checkOutTime", a."status",
        a."gps_latitude" AS "gpsLatitude", a."gps_longitude" AS "gpsLongitude", a."out_of_schedule" AS "outOfSchedule",
        u."full_name" AS "fullName", sa."assigned_date" AS "assignedDate", s."name" AS "shiftName"
      FROM "attendances" a JOIN "users" u ON u."id" = a."user_id"
      LEFT JOIN "shift_assignments" sa ON sa."id" = a."shift_assignment_id"
      LEFT JOIN "shifts" s ON s."id" = sa."shift_id"
      WHERE true ${userId ? Prisma.sql`AND a."user_id" = ${userId}::uuid` : Prisma.empty}
        ${from ? Prisma.sql`AND a."check_in_time" >= ${from}` : Prisma.empty}
        ${to ? Prisma.sql`AND a."check_in_time" <= ${to}` : Prisma.empty}
      ORDER BY a."check_in_time" DESC LIMIT 250`);
    return rows.map(({ fullName, assignedDate, shiftName, ...row }) => ({
      ...row, user: { fullName },
      shiftAssignment: row.shiftAssignmentId ? { assignedDate, shift: { name: shiftName } } : null,
    }));
  },
};
