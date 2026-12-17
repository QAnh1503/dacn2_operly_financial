ALTER TABLE "reservations"
  DROP CONSTRAINT "reservations_branch_id_fkey";

ALTER TABLE "tables"
  DROP CONSTRAINT "tables_branch_id_fkey";

ALTER TABLE "branches"
  DROP CONSTRAINT "branches_restaurant_id_fkey";

ALTER TABLE "reservations"
  DROP COLUMN "branch_id";

ALTER TABLE "tables"
  DROP COLUMN "branch_id";

DROP TABLE "branches";

DROP TABLE "restaurants";
