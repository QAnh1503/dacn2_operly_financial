BEGIN;

DELETE FROM "role_permissions" rp
USING "roles" r, "permissions" p
WHERE rp."role_id" = r."id"
  AND rp."permission_id" = p."id"
  AND (
    (r."name"::text = 'ADMIN' AND p."code" = 'RESERVATION_CREATE')
    OR (r."name"::text = 'WAITER' AND p."code" = 'KITCHEN_VIEW')
    OR (r."name"::text = 'WAITER' AND p."code" = 'RESERVATION_CREATE')
  );

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p ON p."code" = 'KITCHEN_MANAGE'
WHERE r."name"::text = 'MANAGER'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
