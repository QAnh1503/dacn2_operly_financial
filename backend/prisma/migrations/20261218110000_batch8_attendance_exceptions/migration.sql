BEGIN;

ALTER TABLE "attendances"
  ALTER COLUMN "shift_assignment_id" DROP NOT NULL,
  ADD COLUMN "out_of_schedule" BOOLEAN NOT NULL DEFAULT false;

COMMIT;
