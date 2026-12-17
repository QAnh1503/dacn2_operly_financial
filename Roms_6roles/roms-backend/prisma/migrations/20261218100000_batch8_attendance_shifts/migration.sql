BEGIN;

INSERT INTO "permissions" ("id", "code", "name", "description", "updated_at")
VALUES
  (gen_random_uuid(), 'SHIFT_VIEW', 'View Shifts', 'View shift schedules and own assignments', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'SHIFT_MANAGE', 'Manage Shift Assignments', 'Assign staff to existing shifts', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ATTENDANCE_SELF', 'Record Own Attendance', 'Check in and out for own shift assignments', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ATTENDANCE_VIEW', 'View Attendance', 'View attendance within authorized scope', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

WITH role_permission_codes(role_name, permission_code) AS (
  VALUES
    ('ADMIN', 'SHIFT_VIEW'), ('ADMIN', 'SHIFT_MANAGE'), ('ADMIN', 'ATTENDANCE_SELF'), ('ADMIN', 'ATTENDANCE_VIEW'),
    ('MANAGER', 'SHIFT_VIEW'), ('MANAGER', 'SHIFT_MANAGE'), ('MANAGER', 'ATTENDANCE_SELF'), ('MANAGER', 'ATTENDANCE_VIEW'),
    ('CASHIER', 'SHIFT_VIEW'), ('CASHIER', 'ATTENDANCE_SELF'),
    ('CHEF', 'SHIFT_VIEW'), ('CHEF', 'ATTENDANCE_SELF'),
    ('WAITER', 'SHIFT_VIEW'), ('WAITER', 'ATTENDANCE_SELF')
)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM role_permission_codes rpc
JOIN "roles" r ON r."name"::text = rpc.role_name
JOIN "permissions" p ON p."code" = rpc.permission_code
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
