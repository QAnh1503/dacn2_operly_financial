BEGIN;

CREATE TYPE "RefundRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'EXECUTED');

ALTER TABLE "payments"
  ADD COLUMN "transfer_verified_by_id" UUID,
  ADD COLUMN "transfer_verified_at" TIMESTAMP(3),
  ADD COLUMN "transfer_verification_note" TEXT;

CREATE UNIQUE INDEX "payments_transaction_code_unique_idx"
  ON "payments"("transaction_code")
  WHERE "transaction_code" IS NOT NULL;

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_transfer_verified_by_id_fkey"
  FOREIGN KEY ("transfer_verified_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "refund_requests" (
  "id" UUID NOT NULL,
  "payment_id" UUID NOT NULL,
  "requester_id" UUID NOT NULL,
  "reviewer_id" UUID,
  "executor_id" UUID,
  "amount" DECIMAL(12,2) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "RefundRequestStatus" NOT NULL DEFAULT 'PENDING',
  "review_note" TEXT,
  "execution_reference" TEXT,
  "requested_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewed_at" TIMESTAMP(3),
  "executed_at" TIMESTAMP(3),
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "refund_requests_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "refund_requests_payment_id_status_idx"
  ON "refund_requests"("payment_id", "status");
CREATE INDEX "refund_requests_requester_id_status_idx"
  ON "refund_requests"("requester_id", "status");

ALTER TABLE "refund_requests"
  ADD CONSTRAINT "refund_requests_payment_id_fkey"
  FOREIGN KEY ("payment_id") REFERENCES "payments"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund_requests"
  ADD CONSTRAINT "refund_requests_requester_id_fkey"
  FOREIGN KEY ("requester_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "refund_requests"
  ADD CONSTRAINT "refund_requests_reviewer_id_fkey"
  FOREIGN KEY ("reviewer_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "refund_requests"
  ADD CONSTRAINT "refund_requests_executor_id_fkey"
  FOREIGN KEY ("executor_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

COMMIT;
