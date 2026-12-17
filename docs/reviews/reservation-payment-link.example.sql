-- DESIGN EXAMPLE ONLY. Unapplied. Outside Prisma migration discovery.
-- Assumes the current UUID primary keys and restricted payments_bill_id_fkey.
-- Review lock duration, data, client compatibility and recovery before deployment.
BEGIN;
SET LOCAL lock_timeout = '5s';

ALTER TABLE public.payments
  ADD COLUMN reservation_id uuid,
  ADD COLUMN deposit_operation_id uuid,
  ALTER COLUMN bill_id DROP NOT NULL,
  ADD CONSTRAINT payments_reservation_id_fkey
    FOREIGN KEY (reservation_id) REFERENCES public.reservations(id)
    ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT payments_one_owner_check
    CHECK ((bill_id IS NOT NULL) <> (reservation_id IS NOT NULL)),
  ADD CONSTRAINT payments_deposit_operation_check
    CHECK ((reservation_id IS NOT NULL) = (deposit_operation_id IS NOT NULL));

-- Each collection intent has a stable key. The leading column also supports
-- reservation receipt lookup. Keep the transaction-code index unchanged.
CREATE UNIQUE INDEX payments_reservation_operation_unique_idx
  ON public.payments (reservation_id, deposit_operation_id)
  WHERE reservation_id IS NOT NULL;

-- No historical data changes. No grants, no refund writes, no other tables altered.
COMMIT;
