BEGIN;

DO $batch95$
BEGIN
  IF (SELECT count(*) FROM "roles"
      WHERE "name"::text IN ('WAITER', 'CASHIER')) <> 2 THEN
    RAISE EXCEPTION 'Batch 9.5 requires the existing WAITER and CASHIER roles';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM "permissions" WHERE "code" = 'BILL_CLOSE') THEN
    RAISE EXCEPTION 'Batch 9.5 requires the existing BILL_CLOSE permission';
  END IF;
  IF EXISTS (
    SELECT 1
    FROM "role_permissions" rp
    JOIN "roles" r ON r."id" = rp."role_id"
    JOIN "permissions" p ON p."id" = rp."permission_id"
    WHERE (p."code" = 'ORDER_SERVE' AND r."name"::text <> 'WAITER')
       OR (p."code" = 'BILL_CLOSE' AND r."name"::text <> 'CASHIER')
  ) THEN
    RAISE EXCEPTION 'Batch 9.5 found grants outside the approved role policy';
  END IF;
END;
$batch95$;

INSERT INTO "permissions" ("id", "code", "name", "description", "updated_at")
VALUES (
  gen_random_uuid(),
  'ORDER_SERVE',
  'Serve Order Items',
  'Serve whole ready order-item lines on tables assigned to the authenticated Waiter',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("code") DO NOTHING;

WITH approved_grants(role_name, permission_code) AS (
  VALUES ('WAITER', 'ORDER_SERVE'), ('CASHIER', 'BILL_CLOSE')
)
INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM approved_grants g
JOIN "roles" r ON r."name"::text = g.role_name
JOIN "permissions" p ON p."code" = g.permission_code
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
