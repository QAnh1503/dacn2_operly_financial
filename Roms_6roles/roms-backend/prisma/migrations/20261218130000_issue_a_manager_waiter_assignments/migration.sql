BEGIN;

-- Serialize provisioning with assignment changes and role-permission edits.
LOCK TABLE "table_waiter_assignments", "role_permissions" IN SHARE ROW EXCLUSIVE MODE;

DO $issue_a$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "roles" WHERE "name" = 'MANAGER')
     OR (SELECT count(*) FROM "permissions"
         WHERE "code" IN ('WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE')) <> 2 THEN
    RAISE EXCEPTION 'Issue A requires the Manager role and both existing assignment permissions';
  END IF;
  IF EXISTS (
    SELECT 1 FROM "role_permissions" rp
    JOIN "permissions" p ON p."id" = rp."permission_id"
    WHERE p."code" IN ('WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE')
  ) THEN
    RAISE EXCEPTION 'Issue A requires an unassigned baseline for both permissions';
  END IF;
  IF EXISTS (
    SELECT 1 FROM "table_waiter_assignments"
    WHERE "ended_at" IS NULL GROUP BY "table_id" HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Resolve overlapping active waiter assignments before applying Issue A';
  END IF;
END;
$issue_a$;

CREATE UNIQUE INDEX "table_waiter_assignments_one_active_idx"
ON "table_waiter_assignments" ("table_id") WHERE "ended_at" IS NULL;

DO $issue_a_grants$
DECLARE
  inserted_count integer;
BEGIN
  INSERT INTO "role_permissions" ("role_id", "permission_id")
  SELECT r."id", p."id" FROM "roles" r CROSS JOIN "permissions" p
  WHERE r."name" = 'MANAGER'
    AND p."code" IN ('WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE');
  GET DIAGNOSTICS inserted_count = ROW_COUNT;
  IF inserted_count <> 2 THEN
    RAISE EXCEPTION 'Issue A expected exactly two Manager grants';
  END IF;
END;
$issue_a_grants$;

COMMIT;
