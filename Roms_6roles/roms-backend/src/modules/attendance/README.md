# Attendance policy

An assigned shift permits check-in from exactly 30 minutes before its start
through its end, inclusive. A later check-in during the shift records the actual
timestamp without automatically assigning `LATE`. Shift strings use `HH:mm` in
restaurant time, Asia/Ho_Chi_Minh (UTC+7), consistent with ROMS's existing timezone.
`assignedDate` is the shift start calendar date. An end earlier than the start
means the following day; equal start and end or malformed times are rejected.
Attendance timestamps remain actual JavaScript instants serialized as UTC ISO
timestamps; they are not rounded or shifted to scheduled times.

## Development exceptions

Set these in your local backend environment, then restart it yourself:

```dotenv
NODE_ENV=development
ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN=true
```

`NODE_ENV=test` also allows the explicit flag. Missing, false, or other flag
values do not enable exceptions. Production and all other environment names
ignore the flag. The real `.env` is not changed by this implementation.

An exception permits check-in outside the window of the employee's own actual
assignment, or check-in without an assignment through `POST /api/v1/attendance/check-in`.
The latter accepts no employee or assignment ID; ownership comes from authentication.
The persistent attendance `outOfSchedule` field and append-only `ATTENDANCE_CHECK_IN` audit record identify it with
`outOfSchedule: true`, `exception: DEVELOPMENT_OUT_OF_SHIFT`, actual check-in time,
and scheduled start/end. Check-in, check-out, and list responses expose
`outOfSchedule`; the marker is read directly from the attendance row.
Corrections append new audit records and preserve the original exception marker.

Check-out requires an owned prior check-in and no prior check-out. It remains
available after shift end and after disabling the testing flag.

## Schema and no-assignment records

The prepared `20261218110000_batch8_attendance_exceptions` migration makes the
assignment relation nullable while keeping its existing unique index and foreign
key. Existing attendance rows keep their assignment values and receive the marker's
default `false`. No historical timestamp or relationship is rewritten.

An unassigned test check-in stores `shiftAssignmentId: null` and `outOfSchedule: true`.
Its audit exception is `DEVELOPMENT_NO_ASSIGNMENT`. It never creates a synthetic
assignment or borrows another employee's assignment. Complete checkout using
`POST /api/v1/attendance/:id/check-out` with the returned attendance ID. Both new
endpoints use the existing `ATTENDANCE_SELF` permission. Checkout remains available
for the owner even after the exception flag is disabled; it does not create a new
exception. The existing shift-assignment check-in/out endpoints remain supported.

Prisma Client has deliberately not been regenerated. `attendance-records.ts`
uses parameterized Prisma SQL for attendance persistence and nullable relation
reads, so it does not depend on stale generated Attendance field metadata. Other
models continue using Prisma delegates. Apply the reviewed migration through a
separately authorized deployment before exercising these paths; they require the
new column. Client regeneration and schema-engine drift verification remain future
deployment preparation steps, not actions taken by this implementation.

## Integrity and authorization

Attendance mutations lock employee, shift assignment, then attendance in the same
order. Employee locking serializes operations across different assignments and
prevents duplicate active check-ins through these APIs. State and ownership are
read after locking. Manager corrections retain the existing permission
guard, require a non-empty reason, validate sequence, and append old/new values to
the audit log in the same transaction. ADMIN is excluded from restaurant attendance.

Unit tests use mocked Prisma and clocks; they do not verify actual PostgreSQL
lock contention. No database seed, migration deployment, or client generation is
performed by the attendance tests.
