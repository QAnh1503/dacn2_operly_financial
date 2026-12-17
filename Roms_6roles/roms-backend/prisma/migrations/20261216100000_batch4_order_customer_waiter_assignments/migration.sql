BEGIN;

ALTER TABLE "orders"
  ADD COLUMN "customer_id" UUID;

CREATE INDEX "orders_customer_id_idx" ON "orders"("customer_id");

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_customer_id_fkey"
  FOREIGN KEY ("customer_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "table_waiter_assignments" (
  "id" UUID NOT NULL,
  "table_id" UUID NOT NULL,
  "waiter_id" UUID NOT NULL,
  "assigned_by_id" UUID,
  "ended_by_id" UUID,
  "shift_assignment_id" UUID,
  "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMP(3),
  CONSTRAINT "table_waiter_assignments_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "table_waiter_assignments_table_id_ended_at_idx"
  ON "table_waiter_assignments"("table_id", "ended_at");
CREATE INDEX "table_waiter_assignments_waiter_id_ended_at_idx"
  ON "table_waiter_assignments"("waiter_id", "ended_at");
CREATE INDEX "table_waiter_assignments_shift_assignment_id_idx"
  ON "table_waiter_assignments"("shift_assignment_id");

ALTER TABLE "table_waiter_assignments"
  ADD CONSTRAINT "table_waiter_assignments_table_id_fkey"
  FOREIGN KEY ("table_id") REFERENCES "tables"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "table_waiter_assignments"
  ADD CONSTRAINT "table_waiter_assignments_waiter_id_fkey"
  FOREIGN KEY ("waiter_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "table_waiter_assignments"
  ADD CONSTRAINT "table_waiter_assignments_assigned_by_id_fkey"
  FOREIGN KEY ("assigned_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "table_waiter_assignments"
  ADD CONSTRAINT "table_waiter_assignments_ended_by_id_fkey"
  FOREIGN KEY ("ended_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "table_waiter_assignments"
  ADD CONSTRAINT "table_waiter_assignments_shift_assignment_id_fkey"
  FOREIGN KEY ("shift_assignment_id") REFERENCES "shift_assignments"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "permissions" ("id", "code", "name", "description", "updated_at")
VALUES (
  gen_random_uuid(),
  'ORDER_CREATE_CUSTOMER',
  'Create Customer Orders',
  'Create a Customer-owned order for a verified QR table session',
  CURRENT_TIMESTAMP
)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "role_permissions" ("role_id", "permission_id")
SELECT r."id", p."id"
FROM "roles" r
JOIN "permissions" p ON p."code" IN ('ORDER_CREATE_CUSTOMER', 'ORDER_CANCEL_OWN')
WHERE r."name"::text = 'CUSTOMER'
ON CONFLICT ("role_id", "permission_id") DO NOTHING;

COMMIT;
