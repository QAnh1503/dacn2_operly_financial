# ROMS Batch 9.5: Stage 1 review plan

Prepared 2026-12-16. Updated for owner-approved Refund Policy A. Status: STAGE 1 PLAN UPDATED — AWAITING OWNER REVIEW. Implementation and migration application have not begun; the REFUNDED-payment obligation check has an unresolved model limitation described below.

The owner-approved QR, WAITER serving, CASHIER closure, CLEANING and Refund Policy A rules are authoritative requirements, not questions for reconfirmation. This document supplies the review required before Stage 2. Refund status eligibility is decided; reliable evidence of an outstanding obligation for a REFUNDED payment remains an implementation prerequisite, not permission to invent an accounting rule.

## Verified checkpoint and read-only preflight

- Branch: `main`; HEAD: `0de98322747111c55e77456704dbcbe19c7e963c`.
- All 113 existing porcelain Git status entries match the saved Gate 4 status. No staged changes.
- All 628 protected files and 40 generated files match the preparation manifest.
- Both refreshed Admin artifacts match `artifact-refresh.json`; the other 319 compiled files match their original hashes. There are exactly 321 compiled files.
- Admin source uses `$executeRaw` for both advisory locks.
- No application source, schema, existing migration, compiled output, generated client, environment file, frontend or reference file was changed during preflight.
- A Nest application context was created from the existing compiled AppModule without starting an HTTP listener. The actual PrismaService connection used an explicit isolated URL and read-only connection options. No main.ts, implicit dotenv configuration, login, seed, migration or fixture setup was executed.
- Identity was checked through that PrismaService inside a read-only transaction before domain reads: database `roms_phase2b_test_20261215_131643_38b348`, user `roms_test_app_20261215_131643_38b348`, PostgreSQL `16.15`, OID `16389`, cluster identifier `7719519442926030882`, cluster name `roms_isolated_20261215_131643_38b348`, non-superuser. Client host port was `55432`; the reported container server port was `5432`.
- All 33 table count/fingerprint pairs match the saved Phase 2C baseline. Ten migrations are finished with no rollback marker. This is database baseline evidence, not new HTTP integration coverage.
- Live permission inventory: 49 codes and 115 role-permission mappings. Counts: ADMIN 40, MANAGER 34, CASHIER 12, CHEF 11, WAITER 12, CUSTOMER 6. `BILL_CLOSE` exists with no grants; `ORDER_SERVE` does not exist.
- There are ten distinct table tokens, each 13 characters. No token values or credentials were printed. Existing seed source uses predictable literal tokens and overwrites them on upsert; both generation and upsert behavior need correction for future authorized seed use.

SHA-256 checkpoints:

| File | SHA-256 |
|---|---|
| `backend/src/modules/admin/admin.service.ts` | `219c123ea7ef5e71f4d5c516fe7e29dfcda9661bfa0bae7bd866b4dea0d5d548` |
| `backend/dist/modules/admin/admin.service.js` | `3b26973f07f3d6dfbf431c6b2285d1d6c8278567285aa633f469798c592f03f4` |
| `backend/dist/modules/admin/admin.service.js.map` | `f2d255f34f8ab2c55e211613f17b6d7d09b553c312c7a00959081df962b73677` |
| preparation `manifest-before.json` | `1c1c444be907376bd0c428c2b0ef28f0e2b0040ac59b19b8d20d46a201ddbdba` |
| preparation `compiler-preview.json` | `68d3e01114610cd3422be291598314dcc4818438a9de625bef5b721e69e3b19c` |
| preparation `declaration-preview.json` | `59d71ee64bc48e1421f6796225170cb05682972c3c962f82448f504c5daca1a2` |

The preparation files remain in `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/` and will not be overwritten. Their hashes match the preceding checkpoint verification in this conversation.

## Database and permission proposal

Proposed migration: `20261218120000_batch95_serving_bill_closure_permissions`.

Prisma schema changes proposed: **none**. The permission migration, QR storage and session closure audit fields need no enum changes, generated-client regeneration or new columns. The existing unique TEXT QR column supports 43-character base64url tokens. DiningSession already has `closedById` and `endTime`; AuditLog already supports the required evidence. This does not establish that REFUNDED-payment obligations can be determined: that model limitation blocks closure implementation until reliable evidence is defined. No accounting schema addition or migration is proposed or authorized by this document update.

Exact permission mappings:

| Permission | Existing state | Proposed grant | Other roles |
|---|---|---|---|
| `ORDER_SERVE` | Absent | WAITER only | No grants |
| `BILL_CLOSE` | Existing, unassigned | CASHIER only | No grants |

Expected impact on the verified baseline: 49 -> 50 permission codes; 115 -> 117 mappings; WAITER 12 -> 13; CASHIER 12 -> 13. ADMIN 40, MANAGER 34, CHEF 11 and CUSTOMER 6 remain unchanged. No additional permission codes are proposed.

Exact proposed migration SQL, for review only; no migration file has been created or applied:

```sql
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
```

The migration contains only additive permission data changes. It fails rather than deleting unexpected grants. Existing migrations remain untouched. Applying it or changing persistent mappings requires separate explicit approval at Stage 5; approval of the implementation plan alone does not authorize either action.

Seed source must define ORDER_SERVE, remove BILL_CLOSE from the unresolved set, and include only the two approved grants. Registering both codes in the migration-owned permission list prevents the Admin catch-all from inheriting them. The other four unresolved codes remain blocked. No seed will be run.

Admin permission replacement must reject ORDER_SERVE on any role except WAITER and BILL_CLOSE on any role except CASHIER. This restriction must also reject attempts to grant either code to ADMIN or MANAGER. Existing Admin protections and advisory locks stay intact. Existing role-editor semantics for other permissions remain unchanged.

## API contracts

All successful new POST operations explicitly return HTTP 200. UUID path parameters use the existing ParseUUIDPipe conventions. Errors retain the existing Nest response format; closure business errors add a route-local stable `code` field as specified below. No global envelope or auth-stack change is proposed.

### QR resolution

`POST /api/v1/customer/qr/resolve`

- Guards: JwtAuthGuard, existing RolesGuard with CUSTOMER, existing PermissionGuard requiring `ORDER_CREATE_CUSTOMER`, and a route-scoped rate limiter. These reuse existing access; no new QR permission is requested.
- JSON request: `{ "qrToken": "<opaque token>" }`. No table ID or customer ID is accepted as authority.
- HTTP 200 response: `{ "table": { "id": "<uuid>", "tableNumber": "4" }, "session": { "id": "<uuid>", "status": "OPEN" } }`.
- Resolve token -> OCCUPIED table -> exactly one OPEN/PAYING active session; success requires that session to be OPEN. Reject multiple active sessions instead of choosing one. PAYING is not eligible for new orders.
- Read only: never create a session, customer association, order or audit record on resolution.
- Bound string length to the existing 512-character input maximum; reject empty/whitespace-only input. Use exact case-sensitive equality. Legacy tokens remain usable until explicitly rotated; token length alone must not silently disable existing tables.
- Unknown/rotated token: generic 404 without echoing the token. Known token without an eligible session: generic 409. No expiry/revocation status is invented for persistent tokens; rotation makes the old value unknown. Malformed input 400, unauthenticated/inactive account 401, wrong role/permission 403.
- `Cache-Control: no-store`; no credential in query strings, response metadata, audit payloads or application log messages. Deployment request-body logging must redact qrToken for these routes.
- Proposed local rate limit: 30 authenticated resolution requests per account per 60 seconds plus 120 per direct client IP per 60 seconds. Return 429 and Retry-After; bounded buckets, expiry cleanup, no raw token bucket keys, no arbitrary trust of forwarded headers. These are per-process limits; multi-instance deployment requires shared enforcement before claiming a global limit.
- Order creation independently revalidates token, OCCUPIED table and OPEN session in its own transaction; resolution success is never authorization for a later stale submission. Individual Order.customerId ownership remains unchanged. Multiple customers can resolve and order against the same session.

### Admin QR rotation

`POST /api/v1/admin/tables/:id/qr/rotate`

- JwtAuthGuard + existing ADMIN role check + `ADMIN_USER_MANAGE`; no additional grant. Read current actor state again in the mutation transaction.
- Empty request; reject token/table/customer overrides.
- Response: `{ "tableId": "<uuid>", "qrToken": "<new opaque token>" }`, with no-store. The secret is deliberately returned to the authorized Admin so the QR can be replaced; it is not included in audit or logs.
- Generate `randomBytes(32).toString('base64url')`; retain the existing unique index. Retry a database uniqueness collision with a fresh token in a new transaction, at most three attempts; fail with a generic error after exhaustion. Inject a generator only in unit tests to exercise collisions.
- Lock the table row and atomically replace its token with an audit event containing actor/table IDs and tokenChanged=true, without old/new token values. Existing committed orders and sessions are preserved.
- Rotation and customer ordering share the table lock. An old-token order may commit before rotation; it must fail if rotation commits first. Repeated rotation is an explicit new mutation, not an idempotent replay.
- Future seed creates generate secure random tokens and preserve existing tokens on upsert. Existing seeded table rows are not rotated by this implementation or a seed run.

### Whole-line serving

`POST /api/v1/orders/:orderId/items/:itemId/serve`

- JwtAuthGuard + WAITER role + `ORDER_SERVE`; no quantity/status/actor input.
- Response: `{ "id": "<item uuid>", "orderId": "<uuid>", "quantity": 2, "itemStatus": "SERVED", "orderStatus": "IN_PROGRESS|SERVED|COMPLETED", "updatedAt": "<ISO timestamp>" }`.
- Resolve and recheck the item/order/session/table relationship. Require an active table assignment for this waiter; do not substitute Order.waiterId for assignment authorization. Hold the selected assignment row against concurrent ending until commit.
- New transition requires OPEN session, parent IN_PROGRESS, and item READY. Set the whole item line to SERVED. Parent becomes SERVED iff every non-rejected line is SERVED and at least one served line exists; otherwise parent stays IN_PROGRESS.
- SERVED replay returns the current result after authorization without a second update or audit. Cancelled/inconsistent parents and wrong order/item pairs cannot be revived by replay. Reject PENDING/COOKING/REJECTED items and other illegal transitions with 409; missing/mismatched resources 404, unassigned waiter 403.
- Keep CHEF PENDING -> COOKING -> READY unchanged. Add no item rejection/cancellation behavior and no partial-quantity field.
- Use the existing parent-order FOR UPDATE protocol; commit item, parent and audit together. Audit records actor, assignment, order/item/session IDs and old/new item and parent states.

### Bill/session closure

`POST /api/v1/bills/:id/close`

- JwtAuthGuard + CASHIER role + `BILL_CLOSE`; no caller-provided status, actor or table override.
- Response: `{ "billId": "<uuid>", "billStatus": "PAID", "sessionId": "<uuid>", "sessionStatus": "CLOSED", "closedById": "<uuid>", "endTime": "<ISO timestamp>", "tableId": "<uuid>" }`. This represents the closed session, not the table's current state on later replays.
- Require PAID bill, session PAYING, matching OCCUPIED table, one applicable non-void bill, and no competing active session. Preserve the existing successful-payment coverage check for ordinary non-refunded settlement; reject PENDING payment/transfer and do not count failed payments as settlement. For REFUNDED payments, do not exclude their original amount and infer debt, count it as fully settled, or derive a new net balance from refund history: the actual-obligation check must first be supported by reliable model evidence, as described below. Do not enable transfer verification.
- Reject outstanding non-cancelled orders unless parent is SERVED/COMPLETED and all non-rejected lines are SERVED with at least one served line per applicable order. Revalidate line/parent consistency instead of trusting parent status alone. Bill total reconciliation with immutable billable order values must detect unexpected changes; no new tax/discount/refund arithmetic is introduced.
- Apply approved Refund Policy A below: PENDING and APPROVED requests block closure with stable errors; EXECUTED/REJECTED requests and legacy refund rows do not block solely because they exist. A REFUNDED payment blocks only for a reliably established unresolved obligation. If that obligation cannot be reliably determined, STOP closure implementation and report the exact limitation; neither silently allow closure nor substitute a blanket REFUNDED-status rejection. No refund state, legacy ledger row or payment is changed by closure.
- In one transaction set session CLOSED, closedById and endTime; table CLEANING; retain bill PAID and all payment/history rows; record session and table transitions in audit. Audit failure rolls back every mutation.
- Exact replay returns the original closure result without another audit or table update. A pre-existing CLOSED session must have coherent closure fields and matching closure audit evidence before treating it as a replay. Historical/inconsistent closed rows are not silently repaired.
- A replay must never move a subsequently AVAILABLE/OCCUPIED table back to CLEANING or alter a newer session. It must not return another session's data.
- Zero-total bills currently remain UNPAID and cannot accept a payment with remaining balance zero. Do not auto-mark them PAID in this scope; the normal PAID precondition still applies. A separate free-bill settlement policy is needed if that flow is required.

#### Approved Refund Policy A

| Refund/payment condition | Blocks bill/session closure? | Required handling |
|---|---|---|
| Refund request PENDING | YES | Reject with `BILL_CLOSURE_REFUND_PENDING`; leave refund state unchanged. |
| Refund request APPROVED | YES | Reject with `BILL_CLOSURE_REFUND_APPROVED`; leave refund state unchanged. |
| Refund request EXECUTED | NO, not automatically | Preserve history; execution status or record existence alone is not a closure blocker. |
| Refund request REJECTED | NO | Preserve history; rejection is not a closure blocker. |
| Existing legacy refund records | NO, not automatically | Preserve existing rows; do not create, delete or synchronize legacy refunds. |
| Payment REFUNDED | Only if an unresolved financial obligation remains | Establish the actual obligation from reliable evidence. Status alone proves neither outstanding debt nor settlement. If the model cannot establish this, STOP and report the limitation. |

These rules do not waive independent payment/order/session eligibility checks. Completed or rejected refunds must not permanently prevent closure merely because their records remain. Do not subtract completed/legacy refunds from successful receipts as a new closure formula or require an extra payment solely to bypass their existence.

#### Closure business errors

Use HTTP 409 Conflict with the existing Nest fields `statusCode`, `error`, `message` plus a route-local stable `code`. Do not return raw tokens, payment credentials or unrelated customer data.

| Trigger | Stable code | Message |
|---|---|---|
| At least one linked PENDING refund request | `BILL_CLOSURE_REFUND_PENDING` | `A pending refund request must be resolved before closure.` |
| No pending request, but at least one linked APPROVED refund request | `BILL_CLOSURE_REFUND_APPROVED` | `An approved refund request must be resolved before closure.` |
| A reliably established unresolved financial obligation | `BILL_CLOSURE_FINANCIAL_OBLIGATION` | `An unresolved financial obligation prevents closure.` |

Use pending-before-approved precedence when both states exist, so database row order does not change the error. These failures leave bill, session, table, refund states and success audit evidence unchanged. No error may classify EXECUTED/REJECTED status or legacy-record presence alone as an unresolved obligation. The financial-obligation error is conditional on reliable proof; it is not an implementation shortcut for the model limitation below.

#### Payment-obligation evidence and implementation stop

Source-only inspection for this update used `backend/prisma/schema.prisma` (Bill, Payment, Refund, RefundRequest), `backend/src/modules/finance/finance.service.ts` (recordPayment, executeRefund, assertRefundCapacity), and the existing revenue analytics treatment of payment/refund history. No database was connected to or queried for this update. Earlier database observations in this plan are historical preflight evidence only.

The exact model limitations are:

- Bill stores `finalAmount` and status, but no authoritative outstanding-obligation amount, settled-obligation marker, or refund-related adjustment explaining whether the original charge remains due after refund.
- Payment stores `amountPaid`, `changeAmount` and status, but REFUNDED does not encode how much obligation remains, whether the refund is full/partial, or whether further payment is owed.
- Refund and RefundRequest both reference Payment. There is no canonical linkage or reconciliation key between a legacy refund and an executed request identifying whether they represent one economic refund or separate events. Amount/reason/execution-reference fields do not establish obligation disposition.
- `executeRefund` records EXECUTED status, actor/time and execution reference without updating Bill.finalAmount, bill/payment status or a legacy Refund row. `assertRefundCapacity` checks refund capacity using the existing records; it is not an authoritative bill-obligation reconciliation and must not be repurposed as one.
- `recordPayment` computes settlement from SUCCESS payments, while existing revenue analytics include SUCCESS and REFUNDED payments and separately deduct legacy refunds for reporting. Neither behavior defines the obligation remaining after a refund, and the reporting formula must not be imported into closure as an accounting policy.

Result: the existing inspected model/service contract cannot reliably determine the required outstanding obligation for REFUNDED payments in general. A PAID bill flag, REFUNDED payment flag, refund-record presence/absence, timestamps or a sum of the separate ledgers cannot supply the missing financial meaning. STOP closure implementation and report this limitation for owner review. No silent allow, blanket status-based rejection, accounting formula, ledger synchronization or compensating schema change is authorized. Completing this document update does not resolve that implementation prerequisite.

### Cleaning completion: reuse existing operation

Existing API: `PATCH /api/v1/operations/tables/:id/status` with `{ "status": "AVAILABLE" }`.

It already requires JWT plus `TABLE_STATUS_UPDATE`, enforces current waiter assignment, rejects AVAILABLE while an OPEN/PAYING session exists, and writes TABLE_STATUS_CHANGED audit evidence. Existing grants permit ADMIN, MANAGER and assigned WAITER; CASHIER does not have this permission and will not receive it.

No extra endpoint or permission is needed. Serialize this operation with table/session opening and closure using the table lock. After a closure, CLEANING -> AVAILABLE remains a separate authorized call. Preserve existing Manager status operations and response projection. Do not broaden role access or auto-complete cleaning during closure.

## Transaction and concurrency plan

Use a shared lock order where applicable: table -> dining session -> orders in UUID order -> bill -> payments in UUID order. A preliminary lookup may locate IDs but eligibility/relationships must be re-read after locks. Serving additionally locks its qualifying assignment row before mutating; endAssignment already updates that row and therefore waits for serving to finish.

- Session opening and table status changes acquire the table row before reading active sessions.
- Customer ordering acquires the table/session rows and revalidates the token after the table lock. Staff ordering acquires the same table/session locks. No order may be inserted once the session is PAYING/CLOSED.
- Bill creation acquires table/session/order locks before validating served eligibility, calculating totals and moving the session to PAYING. Add item consistency validation to prevent billing stale or inconsistent parent states.
- Serving acquires table/session/parent-order locks and re-reads item and assignment state. Existing kitchen preparation and cancellation keep their shared parent-order lock protocol; they do not acquire locks in a reverse order.
- Payment recording and closure share bill/payment serialization. Closure locks linked payments, reads linked refund requests/legacy refunds in the transaction snapshot, and applies Refund Policy A before any session/table mutation. PENDING/APPROVED requests block with the stable errors above; EXECUTED/REJECTED status and legacy-record presence do not automatically block. A REFUNDED payment requires reliable actual-obligation evidence; that missing evidence currently stops closure implementation. Locks/retries cannot create the absent financial meaning. Existing refund request/execution payment locks participate in serialization; revalidate request state on retries and retain SERIALIZABLE conflict handling for concurrent refund changes. A refund created after closure remains governed by its existing refund API policy. Closure does not invent a prohibition on later refunds or modify refund records.
- Retain SERIALIZABLE for currently serializable lifecycle paths and use it for new serving/closure/rotation transactions, with at most three whole-transaction attempts on recognized serialization/deadlock failures. Apply the same bounded retries to affected existing serializable lifecycle calls. A waited lock under a serializable snapshot can require a full retry; never assume the snapshot refreshed merely because a lock was acquired. Exhaustion returns a generic retryable conflict without partially committed updates or audit. Existing kitchen/cancellation parent-order lock semantics stay unchanged; do not retry individual statements in an aborted transaction.
- Duplicate/concurrent closure checks CLOSED before any table mutation and verifies original closure evidence. A newer session never becomes a target of an old request.
- Bounded transaction retries apply only to recognized serialization/deadlock errors. Audit events share the transaction; no external side effects occur inside retryable callbacks.
- Any closure validation failure, including unresolved PENDING/APPROVED requests or a reliably proven outstanding obligation, must leave bill, session and table unchanged and create no successful closure audit. Preserve all existing refund/payment history; failure handling must not resolve a request or repair financial data.

## Exact planned source files

Paths below are relative to E:/DACN2. These are proposed changes, not already implemented changes.

| File | Intended change |
|---|---|
| `backend/src/modules/operations/qr.controller.ts` (new) | Resolver and Admin rotation routes/guards/no-store headers |
| `backend/src/modules/operations/qr.service.ts` (new) | Minimal resolution, secure rotation and redacted audit |
| `backend/src/modules/operations/qr-token.ts` (new) | Secure token generation shared with future seed creates |
| `backend/src/modules/operations/guards/qr-rate-limit.guard.ts` (new) | Bounded route-local limiter |
| `backend/src/modules/operations/dto/qr.dto.ts` (new) | Strict resolver input |
| `backend/src/modules/operations/lifecycle-locks.ts` (new) | Shared ordered table/session locks and transaction error handling |
| `backend/src/modules/operations/operations.module.ts` | Register QR controllers/services/guard |
| `backend/src/modules/operations/operations.controller.ts` | Dedicated serving route |
| `backend/src/modules/operations/operations.service.ts` | Serving; ordering/opening/status coordination; assignment checks |
| `backend/src/modules/finance/finance.controller.ts` | CASHIER-only close route |
| `backend/src/modules/finance/finance.service.ts` | Atomic closure and coordinated billing/payment/refund validation under Policy A; closure implementation stopped pending reliable REFUNDED-payment obligation evidence |
| `backend/src/prisma/seed-role-permissions.ts` | Exact approved mappings; retain other unresolved restrictions |
| `backend/src/prisma/seed.ts` | Future secure token creates and token-preserving upsert; do not execute |
| `backend/src/modules/admin/admin.service.ts` | Restrict the two approved permissions to their approved roles; preserve advisory-lock implementation |
| `backend/src/modules/operations/tests/qr.service.spec.ts` (new) | Resolver/rotation/role/minimal-projection/rollback/collision tests |
| `backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts` (new) | Limits, isolation, expiry, capacity and redaction |
| `backend/src/modules/operations/tests/serving.service.spec.ts` (new) | Assignment, states, parent recalculation, replay and audit atomicity |
| `backend/src/modules/operations/tests/operations.service.spec.ts` | Lifecycle coordination and existing resource scope regression |
| `backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts` | Preserve cancellation/preparation behavior under shared parent lock |
| `backend/src/modules/finance/tests/finance.service.spec.ts` | Closure, balance/order preconditions, all Policy A cases below, stable business errors, replay and rollback; obligation-dependent cases remain blocked pending reliable evidence |
| `backend/src/modules/admin/tests/admin.service.spec.ts` | Role-limited grants and existing Admin protections |
| `backend/src/prisma/seed-role-permissions.spec.ts` | Approved grants only, count impact and remaining unresolved codes |
| `docs/roms-batches-2-9-policy-decisions.md` | Record approved policies and retained limitations |
| `backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql` (new, after review) | Exact SQL above; application separately gated |

No frontend, Manager analytics source, schema, historical migration or Roms_6roles change is planned. No source change to CHEF preparation semantics is planned. Existing generated files and all existing dist outputs, especially the two Admin artifacts, remain untouched. Runtime verification must compile into a new isolated output directory; it must not run nest build against backend/dist. Standard dist will not represent the new source until a separately authorized artifact update; this is a delivery limitation, not a reason to overwrite the protected artifacts.

## Verification and migration gates

Before persistent changes: obtain Stage 1 review and resolve the REFUNDED-payment evidence limitation before closure implementation; then implement the reviewed source and tests, run relevant unit/mock tests and no-emit checks, present Stage 5 evidence and obtain explicit migration/mapping approval. Do not use runtime grants or direct mapping edits as a workaround for the migration gate. Refund Policy A is already approved and must not be presented as awaiting policy reconfirmation. This update authorizes no implementation or database activity.

The isolated baseline permission and role rows are protected records. The approved permission migration would intentionally add mappings to existing roles; it needs explicit persistent-change approval. Stop if the Stage 5 approval does not clearly authorize those precise additions in the isolated database. No deletion/replacement of existing grants is proposed.

Integration setup must first verify the actual newly compiled application's PrismaService identity again against every required field. The read-only preflight here is not a substitute for that future check. Never import main.ts or migration config that could reload .env and redirect the target. Do not connect to roms_proj_db or the historical restore.

Integration test fixtures: unique run-tagged users for all roles, a second customer/waiter, tables/tokens, assignments, sessions, orders/items, bills/payments/refund requests and audits. Do not mutate baseline tables, users, tokens, orders or payments. Create assignments only for owned fixtures; assignment management permissions remain unresolved and unassigned, so direct fixture setup must be reported honestly rather than claimed as an HTTP assignment workflow.

Planned HTTP/PostgreSQL cases cover valid/invalid/rotated QR, missing auth/wrong role, shared sessions with distinct order ownership, resolution/order/rotation races, assigned/unassigned serving, partial order serving, invalid/repeated/concurrent serving, parent eligibility, bill creation before/after serving, paid/unpaid/pending-transfer closure, the approved Policy A scenarios below, outstanding orders, rollback/audit failure, duplicate/concurrent closure, cleaning completion and delayed closure after table reuse. Regression covers all six roles, inactive users, guard all-of/fail-closed, Admin activation/role protections, current Manager analytics payloads, attendance and refunds. Existing analytics/date/controller/guard/preparation tests must remain green. Existing cloned Admin exhaustion and permission-replacement verification gaps are not erased by mock tests.

### Required Refund Policy A tests (planned, not executed)

Use otherwise eligible bills/sessions/orders in isolated owned fixtures so unrelated failures cannot masquerade as refund-policy coverage. Preserve the refund rows and assert errors/results, not merely request completion.

1. PENDING refund request blocks closure with HTTP 409 and `BILL_CLOSURE_REFUND_PENDING`; refund state is unchanged.
2. APPROVED refund request blocks closure with HTTP 409 and `BILL_CLOSURE_REFUND_APPROVED`; refund state is unchanged. With both PENDING and APPROVED requests, the pending error consistently wins.
3. EXECUTED refund request does not automatically block closure. With independent closure preconditions satisfied and no unresolved obligation, closure succeeds and execution history is preserved; record existence alone cannot cause rejection.
4. REJECTED refund request does not block closure. An otherwise eligible closure succeeds and the rejected request remains unchanged.
5. Existing legacy refund does not automatically block closure. An otherwise eligible closure succeeds without creating, deleting, changing or synchronizing any legacy refund/request history.
6. REFUNDED payment with a reliably established unresolved obligation blocks closure with `BILL_CLOSURE_FINANCIAL_OBLIGATION`. This case is blocked from implementation/execution until a reliable obligation contract is established; changing payment status or inventing a test-only balance formula is not evidence.
7. REFUNDED payment without an unresolved obligation does not block closure, if the existing model can establish that reliably and all other preconditions hold. Current inspection cannot establish the required general check, so this case is explicitly blocked, not passed/skipped as successful coverage. A mock assertion that an obligation is zero cannot resolve the model limitation.
8. Closure failure leaves bill, session and table byte-for-byte unchanged, preserves refund/payment history, and writes no successful closure audit. Cover request blockers, any future reliably proven obligation blocker, concurrent refund-state changes, and a forced transactional failure after tentative state changes to verify full rollback.

No tests were added or run for this documentation-only update. Obligation-dependent cases remain outstanding; do not claim a complete closure workflow or HTTP/PostgreSQL coverage until the evidence limitation is resolved and the cases are actually exercised under the separately authorized testing stage.

Cleanup deletes only exact IDs tracked as created by the current run, in dependency order. Never truncate/reset. Capture complete before/after database fingerprints and report the migration's separately approved persistent delta rather than pretending the original baseline is unchanged after deployment. No migration rollback, permission-row deletion, or history editing is implied by fixture cleanup.

Stage 1 evidence: read-only application identity and all 33 baseline fingerprints passed; checkpoint hashes/status passed. No new unit tests, HTTP tests, fixtures or migration tests have been executed because implementation has not begun. Earlier test receipts are historical evidence only.

Rollback: a SQL error rolls back the proposed permission transaction. After application, do not edit migration history or automatically delete permission rows/mappings. Disable new routes or restore source in the deployment artifact, then propose a reviewed forward permission reversal if needed. Source rollback must reverse only Batch 9.5 edits and preserve all pre-existing user work. QR rotation is intentionally not reversed by restoring an old exposed token; an authorized new rotation issues another token.

## Outstanding model limitation and owner-review summary

Refund Policy A is approved: PENDING and APPROVED block closure; EXECUTED and REJECTED do not block solely because of status; legacy refunds do not block solely because they exist; REFUNDED payments block only for an actual unresolved obligation. Preserve all history and do not synchronize ledgers. No refund-status policy reconfirmation is requested.

The remaining blocker is the absence of reliable actual-obligation evidence for REFUNDED payments in the inspected model/service contract. Bill/payment flags and the separate refund histories do not identify whether an amount remains owed after a refund. The existing capacity check and analytics calculations do not resolve this. Closure implementation is stopped pending owner review of that exact limitation and a reliable evidence contract; no formula, ledger synchronization, new accounting policy or schema change is silently introduced. The REFUNDED-with/without-obligation tests remain blocked until that prerequisite is satisfied.

Stage 1 review is required before implementation. Stage 5 approval remains separately required before applying the migration or changing persistent role-permission mappings. This update changes only this plan document: no application source, tests, schema, migrations, seeds, environment files, compiled/generated outputs or reference files are changed; no database connection, build, generation, migration or implementation is performed. Earlier preflight database observations remain historical evidence. Batch 10 remains out of scope.

Final status: **STAGE 1 PLAN UPDATED — AWAITING OWNER REVIEW**.
