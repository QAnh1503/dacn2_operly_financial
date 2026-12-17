BEGIN;

INSERT INTO "permissions" ("id", "code", "name", "description", "updated_at")
VALUES
  (gen_random_uuid(), 'ROLE_MANAGE', 'Manage Roles', 'Create and update role assignments through administrative APIs', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'PERMISSION_MANAGE', 'Manage Permissions', 'Manage role permission assignments through administrative APIs', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'WAITER_ASSIGNMENT_VIEW', 'View Waiter Assignments', 'View waiter to table assignments within authorized scope', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'WAITER_ASSIGNMENT_MANAGE', 'Manage Waiter Assignments', 'Create and end waiter to table assignments', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'SESSION_VIEW', 'View Dining Sessions', 'View dining session information within authorized scope', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'SESSION_MANAGE', 'Manage Dining Sessions', 'Perform authorized dining session lifecycle operations', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ORDER_CANCEL_OWN', 'Cancel Own Orders', 'Cancel an order owned by the authenticated customer', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'RESERVATION_CANCEL_OWN', 'Cancel Own Reservations', 'Cancel a reservation owned by the authenticated customer', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'REFUND_REQUEST', 'Request Refunds', 'Submit a refund request for administrative review', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'REFUND_APPROVE', 'Approve Refunds', 'Approve or reject refund requests', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'REFUND_EXECUTE', 'Execute Refunds', 'Execute an approved refund', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'PAYMENT_VERIFY_TRANSFER', 'Verify Bank Transfers', 'Verify a bank transfer payment', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'BILL_CLOSE', 'Close Bills', 'Close a bill after payment and session policy checks', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ATTENDANCE_CORRECT', 'Correct Attendance', 'Correct attendance records with an audit trail', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'MENU_AVAILABILITY_MANAGE', 'Manage Menu Availability', 'Update menu item availability for operational use', CURRENT_TIMESTAMP),
  (gen_random_uuid(), 'ADMIN_USER_MANAGE', 'Manage Users and Access', 'Manage users, roles, and administrative access', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

WITH role_permission_codes(role_name, permission_code) AS (
  VALUES
    ('ADMIN', 'ROLE_MANAGE'),
    ('ADMIN', 'PERMISSION_MANAGE'),
    ('ADMIN', 'SESSION_VIEW'),
    ('ADMIN', 'SESSION_MANAGE'),
    ('ADMIN', 'REFUND_APPROVE'),
    ('ADMIN', 'REFUND_EXECUTE'),
    ('ADMIN', 'ATTENDANCE_CORRECT'),
    ('ADMIN', 'MENU_AVAILABILITY_MANAGE'),
    ('ADMIN', 'ADMIN_USER_MANAGE'),
    ('MANAGER', 'SESSION_VIEW'),
    ('MANAGER', 'SESSION_MANAGE'),
    ('MANAGER', 'ATTENDANCE_CORRECT'),
    ('MANAGER', 'MENU_AVAILABILITY_MANAGE'),
    ('CASHIER', 'SESSION_VIEW'),
    ('CASHIER', 'REFUND_REQUEST'),
    ('CHEF', 'SESSION_VIEW'),
    ('CHEF', 'MENU_AVAILABILITY_MANAGE'),
    ('WAITER', 'SESSION_VIEW'),
    ('WAITER', 'SESSION_MANAGE')
)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM role_permission_codes rpc
JOIN "roles" r ON r."name"::text = rpc.role_name
JOIN "permissions" p ON p."code" = rpc.permission_code
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
