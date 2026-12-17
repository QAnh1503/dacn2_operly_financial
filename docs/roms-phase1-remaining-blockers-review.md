# ROMS Phase 1 closure review

**Acceptance remains BLOCKED.** This is a read-only investigation and a proposed implementation plan. The only deliverable is this document. No policy, grant, schema, endpoint or deployment change is approved by this review.

|Issue|Status|Why it matters|Decision to make first|
|---|---|---|---|
|A · Waiter assignments|POLICY DECISION REQUIRED|No role can provision an assignment through the API. Existing writes also need concurrency safeguards.|Who manages tables, who sees history, and how many active waiters may cover a table?|
|B · REFUNDED settlement|SCHEMA DESIGN REQUIRED|No authoritative record distinguishes a discharged obligation from an unpaid one.|Approve the scope, evidence and authority of a settlement decision.|
|C · Bank transfers|IMPLEMENTATION GAP|Submission reserves payment capacity. Verification has an unimplemented service and no authorized caller.|Choose an independent verifier, acceptable evidence and outcomes.|
|D · Reservation cancellation|POLICY DECISION REQUIRED|Customers can create and list their reservations. No cancellation action exists.|Choose cancellable states, cutoff and deposit handling.|

**Priority.** Review B first because it affects financial integrity. Take A in parallel because it prevents a waiter from being assigned through normal operations. Address C before relying on bank transfers. D can proceed independently after its narrower rules are approved. None of these proposals changes Phase 1 acceptance today.

## 1. Repository and database evidence

### Fresh checks

- Branch `main`, HEAD `0de98322747111c55e77456704dbcbe19c7e963c`. The complete entry output of `git --no-optional-locks status --short --branch --untracked-files=all` matched the preceding [final report](roms-phase1-final-acceptance-report.md) line for line. There were 145 entries, comprising 24 modified, 18 deleted and 103 untracked. The staged diff was empty. The existing frontend deletions and untracked replacement paths predate this review.
- Recomputed SHA-256 for all 985 files in the final execution inventory. There were no differences, additions or missing files at entry. Coverage excludes Git internals, dependency and Next caches except the protected preparation directory. The 321 normal outputs and 40 generated client files matched their approved manifests. The three approved preparation JSON files also matched. This report path was absent at entry.
- Compared each of the 11 local `backend/prisma/migrations/*/migration.sql` files with the finished history and checksums in the final report. All 11 matched, including `20261218120000_batch95_serving_bill_closure_permissions` at SHA-256 `8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00`.
- Read-only Docker inspection found `roms_phase2b_pg16_20261215_131643_38b348`, ID `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`, **exited**. The configured binding is 127.0.0.1 port 55432 to container port 5432. There is no active published port. The container stayed stopped. No database connection, service startup, test run, build, generation, seed, migration or persistent database write occurred. Neither protected database was accessed.

### Last verified database state

**Live rows and grants were not reverified in this review.** The prior identity was PostgreSQL 16.15, database `roms_phase2b_test_20261215_131643_38b348`, role `roms_test_app_20261215_131643_38b348`, OID 16389, cluster `roms_isolated_20261215_131643_38b348`, system ID 7719519442926030882. The [deployment record](roms-phase1-batch95-acceptance.md) and final snapshot show 11 finished migrations, none pending, 50 permission codes and 117 mappings. The cleaned snapshot had 0 table assignments, 151 payments, 5 legacy refunds, 0 refund requests and 1 reservation. The live assignment and refund scenarios used temporary isolated fixtures.

|Role|Last grant count|Relevant existing capabilities|
|---|---:|---|
|ADMIN|40|Bill creation/view, payment submission, refund review/execution, reservation view/confirmation, user and permission administration|
|MANAGER|34|Bill creation/view, payment submission, reservation view/confirmation, shift and table management|
|CASHIER|13|Bill creation/view, payment submission, own refund requests, exclusive bill closure|
|CHEF|11|Kitchen preparation, no assignment management or payment verification|
|WAITER|13|Assigned tables, sessions, orders and reservations, exclusive serving|
|CUSTOMER|6|Own order and reservation workflows, cancellation of eligible orders only|

I cross-checked the [six-role evidence](roms-phase1-six-role-api-acceptance.md) against the current controllers, policy, seed intent and schema. The prior campaign recorded 347 service/unit tests, 220 live checks, 87 routes and 299 denied role/route combinations. Each assignment route and transfer verification returned 401 anonymously and 403 for each role. That establishes the prior denial behavior. The [regression ledger](roms-phase1-regression-report.md) identifies the commands and limits. Earlier [policy notes](roms-batches-2-9-policy-decisions.md) describe the original gaps. The later verified grants supersede their historical deployment and BILL_CLOSE statements.

### Common authorization boundary

All source and migration paths below are relative to `backend/`. All routes use the prefix `/api/v1`.

- `src/auth/strategies/jwt.strategy.ts` loads the current active user and role. `src/auth/guards/permission.guard.ts` checks every required code against the live database. `src/auth/decorators/permissions.decorator.ts` supplies the metadata. Missing or invalid permission requirements fail closed on guarded routes.
- `src/auth/permission-policy.ts` currently excludes `WAITER_ASSIGNMENT_VIEW`, `WAITER_ASSIGNMENT_MANAGE`, `PAYMENT_VERIFY_TRANSFER` and `RESERVATION_CANCEL_OWN`. They already exist in `prisma/migrations/20261215120000_batch2_permissions/migration.sql`. The four codes have no grants in the prior snapshot or the current source mapping.
- `src/prisma/seed-role-permissions.ts` builds intended mappings. `src/prisma/seed.ts` upserts the result. `src/modules/admin/admin.service.ts` rejects unresolved codes in `setRolePermissions` behind `PATCH /admin/roles/:id/permissions` and `PERMISSION_MANAGE`. The unresolved set constrains editing and seeding. The request guard checks the actual persisted grants, so stray database grants still matter.
- For each later approved policy, change only its specific restrictions. Enforce the permitted roles in the editor, mapping builder, controller and relevant service paths. The existing single-role restriction map would need to represent a set for any shared code. Preserve the Admin advisory lock, actor recheck, all-of permission semantics, exclusive serving and closure. Never rely on catch-all Admin assignment or a manual temporary grant.

## 2. A · Waiter assignment management

### What exists

|Method and path|Permission|Current behavior behind the guard|
|---|---|---|
|GET `/operations/waiter-assignments`|WAITER_ASSIGNMENT_VIEW|WAITER is filtered by authenticated waiter ID, including ended rows. Every other admitted actor would see all rows, including assignment history and actor IDs.|
|POST `/operations/waiter-assignments`|WAITER_ASSIGNMENT_MANAGE|Accepts tableId, waiterId and optional shiftAssignmentId. Checks table existence, active WAITER and ownership of the optional shift. Inserts and audits the assignment.|
|PATCH `/operations/waiter-assignments/:id/end`|WAITER_ASSIGNMENT_MANAGE|Sets endedAt and endedById and appends an audit. A sequential second end conflicts. There is no hard-delete or atomic reassignment endpoint.|

**Evidence.** `src/modules/operations/operations.controller.ts` lines 93–119, `src/modules/operations/dto/operations.dto.ts`, and `src/modules/operations/operations.service.ts` lines 199–285 implement these methods. `prisma/schema.prisma` lines 621–641 and `prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/migration.sql` define TableWaiterAssignment, linked to Table, User and optional ShiftAssignment. The indexes accelerate lookup. None requires an active assignment to be unique.

Assignment writes rely on JWT and PermissionGuard. There is no independent management role check in the service. Creation validates before entering its transaction. Target deactivation, role changes, duplicate requests and overlapping assignments therefore need handling. Ending reads the record and later updates by ID alone. Two requests can both observe an open assignment and write two end audits. These are code-review findings behind the disabled boundary. The recorded tests do not demonstrate successful assignment administration.

An unended assignment controls access. No shift-window or automatic expiry check is applied. A waiter with two active rows can retain access after one ends. An old assignment could regain effect if a disabled waiter is reactivated. Both session and order reads derive scope from the table's current assignments. A handoff can consequently expose earlier table history to the incoming waiter. `lockWaiterAssignment` protects relevant writes with a shared row lock. The existing serving, status, ordering and session-opening locks must remain effective during handoff.

### Proposed role and action matrix

**Recommended starting policy for review.** Give MANAGER both assignment permissions. Give WAITER the view code only if the owner wants a dedicated personal roster. The minimal two-grant option already lets waiters discover assigned tables through `GET /operations/tables`.

|Role|View roster|Create|Reassign|End|
|---|---|---|---|---|
|MANAGER|All operational assignments and history|Yes|Yes, atomic handoff|Yes|
|WAITER|Optional own active rows only|No|No|No|
|ADMIN|None by default|No|No|No|
|CASHIER|None|No|No|No|
|CHEF|None|No|No|No|
|CUSTOMER|None|No|No|No|

|Alternative|Consequence|
|---|---|
|MANAGER only, two grants|Smallest operational change. No dedicated waiter roster or fallback if no Manager is available.|
|Add WAITER own view, one more grant|Useful for a personal roster. Limit results to the caller's current rows, omit other staff identifiers, and separately approve history visibility.|
|Add ADMIN view only, or both codes|View supports oversight. Both codes provide operational backup and expand who can redirect table access. Require the same accountability and concurrency checks.|
|ADMIN as sole operator|Central control, with a dependency on Admin availability for routine shift changes.|
|Allow another operational role or waiter self-assignment|Expands table access beyond current duties. Self-assignment lets a waiter choose the scope used by serving checks. Do not grant it.|

**Other owner decisions.** Choose one active waiter per table or shared coverage, effective time at shift boundaries, handoff of occupied tables, access to prior sessions, treatment of deactivation and whether ending the last assignment is allowed during service. Recommend explicit handoff, no automatic session closure and no access through stale assignments. Keep the current block until these choices are reviewed.

**Implementation after approval.** Revalidate the authorized actor, selected waiter, table, active assignments and optional shift inside a transaction. Coordinate with `src/modules/operations/lifecycle-locks.ts` and the existing table-first lock order. Preserve assignment history. Use an expected active ID and a conditional end where endedAt is still null. For a handoff, lock the table once, end the expected assignment and create the replacement atomically. A proposed `POST /operations/waiter-assignments/:id/reassign` could reuse WAITER_ASSIGNMENT_MANAGE. Link the existing `WAITER_TABLE_ASSIGNED` and `WAITER_TABLE_ASSIGNMENT_ENDED` audits by operation ID. A stale request must not end a replacement.

**Migration and tests.** Grant only the chosen existing codes. For exclusive coverage, propose a partial unique index on tableId for unended rows. For shared coverage, use the tableId/waiterId pair instead. Inspect duplicates before adding either constraint and stop for review if any exist. Test two concurrent creates, duplicate end, failed replacement rollback, target deactivation, wrong shift, stale IDs, handoff versus serving and cleaning, old waiter loss of access, new waiter scope, historical visibility and exact audit counts. Assert all non-approved roles are denied, including through Admin editing and seed recreation.

## 3. B · REFUNDED settlement evidence

### What the model proves

|Evidence in `prisma/schema.prisma`|What is missing|
|---|---|
|Bill (506–525) links a DiningSession to billed totals, status and payments.|PAID records a billing state. It does not establish the effect of a later refund on the customer's obligation.|
|Payment (527–548) links the bill, payment method, amount, change, status and transfer metadata.|REFUNDED has no disposition, evidence version or reference identifying which refund changed the obligation.|
|Refund (550–562) links a payment to a legacy amount, reason, manager and time.|No relation to a particular RefundRequest, execution decision or determination of remaining debt.|
|RefundRequest (564–588) records the payment, amount, actors, state, timestamps and execution reference.|Execution records that a refund action was reported. No field says whether replacement payment is due. There can be multiple requests and legacy rows.|
|AuditLog (681–695) stores user, action, generic entity ID and JSON snapshots.|No enforced settlement relationship, coverage of all relevant records, unique current revision or stale-decision check.|

**Conclusion.** The data cannot reliably establish a remaining financial obligation. A refund that corrects an overcharge and one that requires a replacement tender can have the same payment status. Neither a request reference nor the sum of refund amounts resolves that distinction. There is no safe automatic backfill.

**Source and routes.** `src/modules/finance/finance.controller.ts`, `src/modules/finance/finance.service.ts` and `src/modules/finance/dto/finance.dto.ts` cover these actions.

|Action|Permission and implementation|
|---|---|
|GET `/bills`, GET `/bills/:id`|BILL_VIEW. The payment projection omits the refund decision history.|
|POST `/refund-requests`, GET `/refund-requests/mine`|REFUND_REQUEST, CASHIER. Request and requester-scoped history.|
|GET `/admin/refund-requests`, PATCH `/admin/refund-requests/:id/decision`|REFUND_APPROVE, ADMIN. A requester cannot review their own request.|
|POST `/admin/refund-requests/:id/execute`|REFUND_EXECUTE, ADMIN. Records an execution reference and audit. It neither changes Payment to REFUNDED nor synchronizes legacy refunds.|
|POST `/bills/:id/close`|BILL_CLOSE, CASHIER. `closeBill` locks the table, session, orders, bills and payments. It checks the paid bill, session, table, served lines and totals, then calls `checkSettlement` for a new closure.|

`assertRefundCapacity` limits cumulative requests. `src/modules/analytics/revenue-analytics.service.ts` includes refunded payments in reporting. Neither supplies a settlement decision. The previous 501 test used a fixture status change. It proved safe refusal and unchanged state, with no positive proof of settlement.

### Preserve Refund Policy A

|Condition|Current and proposed treatment|
|---|---|
|PENDING refund request|Block with 409 `BILL_CLOSURE_REFUND_PENDING`.|
|APPROVED refund request|Block with 409 `BILL_CLOSURE_REFUND_APPROVED`.|
|EXECUTED or REJECTED request|No block solely from the request state. Keep history.|
|Legacy refund|No block solely from existence. Never create, delete or synchronize legacy rows during settlement.|
|PENDING payment|Resolve before closure. A settlement decision cannot override it.|
|REFUNDED with missing, stale, ambiguous or incomplete evidence|UNKNOWN. Keep 501 `BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE` and leave all state unchanged. This is the current REFUNDED path.|
|REFUNDED with authoritative OUTSTANDING decision|Proposed 409 business conflict for a demonstrated obligation. No state change.|
|REFUNDED with authoritative SETTLED decision|Proposed eligibility for the settlement check only. All other closure conditions still apply.|

### Smallest proposed evidence contract

The owner approved the direction of an audited decision only. **Propose one append-only BillSettlementDecision model per bill revision** as a way to cover mixed tenders and several refunds with one explicit finding. This is a design for review. No schema, migration or financial calculation has been created.

- Store a UUID, restricted foreign keys to Bill and the deciding User, a per-bill revision, a client operation ID, disposition, required reason, durable evidence reference, server timestamp, evidence format version and a server-generated snapshot digest. Record the previous revision for corrections. The only affirmative findings are SETTLED and OUTSTANDING. An explicit withdrawal invalidates the current decision and leaves UNKNOWN.
- Retain a minimal evidence manifest of the exact bill revision, all relevant payment IDs and states, and their associated Refund and RefundRequest IDs, states, versions and execution references or protected reference identifiers. Record which obligations were considered. Resolve all IDs from the locked bill graph server-side. Reject another bill's payment or an omitted refund. A versioned JSON manifest minimizes schema changes but requires strict application validation. If database-enforced item-level references are required, add a reviewed evidence-link table with foreign keys instead. A digest detects changes. The independent evidence and authorized decision establish the disposition.
- Propose a dedicated permission such as `BILL_SETTLEMENT_DECIDE` for an owner-designated reviewer, with ADMIN as the initial candidate. A possible route is `POST /bills/:id/settlement-decisions`. Do not infer authority from BILL_CLOSE, REFUND_APPROVE or REFUND_EXECUTE. Decide separation from the requester, refund reviewer, executor and closer, including how a second eligible reviewer is made available. No reviewer or evidence means UNKNOWN.
- Require the current expected revision and snapshot digest. Lock relevant rows in the same order as closure, then refund evidence in deterministic ID order. Coordinate all evidence writers on the bill/payment locks and use serializable conflict handling. Re-read the full set before deciding and closing. Include additions, removals, state changes and evidence corrections in invalidation. Use a monotonically increasing evidence revision where writers can restore a previous value. Do not rely on timestamps or a digest alone to detect a change followed by a reversal.
- Enforce uniqueness of (billId, revision) and (billId, operationId). An identical replay returns the recorded result. Conflicting reuse or stale input produces 409. A correction appends a revision. Never fall back to an older matching record after a withdrawal or mismatch. The decision and its AuditLog entry commit together. Record actor, reason, prior and new disposition, revision, evidence identifiers, digest and time. Keep sensitive documents out of logs.
- Revalidate the latest decision in the closure transaction. For ordinary bills retain existing successful-payment coverage. For bills containing REFUNDED, approve explicitly whether the reviewer certifies **the full remaining obligation for that bill**, including mixed payments. A narrower finding about a single refund cannot satisfy that check. Until scope and evidence are approved, keep the existing 501. Never derive a balance by subtracting refunds or counting REFUNDED as either paid or unpaid.
- Preserve the existing exact closure replay audit. The service compares the entire stored closure payload. Use a separate linked audit for the decision revision consumed, or version the comparison with backward-compatible replay tests. Never reopen a closed session or touch a newer table lifecycle to correct historical evidence.

**Owner decisions and impact.** Approve evidence sources, access and retention, bill-wide coverage, decision authority, correction or withdrawal rules, invalidation across all writers, handling of legacy cases and the response contract. A forward schema migration and a separately reviewed permission delta would be needed. An evidence revision field on Bill is an option if the current writers cannot reliably establish freshness. No automatic historical decisions.

**Regression tests.** Both request blockers with stable codes and no mutations, executed/rejected/legacy-only history, mixed payments, all three disposition outcomes, absent evidence for one refund, cross-bill input, stale or withdrawn decisions, change-and-reversal, duplicate operation IDs, two competing reviewers, settlement versus refund or transfer writes and close, audit failure rollback, ordinary cash coverage, old closure replay and later table reuse.

## 4. C · Bank-transfer verification

### Current boundary

- `POST /bills/:id/payments` requires PAYMENT_PROCESS, held by CASHIER, MANAGER and ADMIN in the snapshot. `FinanceService.recordPayment` (229–327) accepts CASH or BANK_TRANSFER through CreatePaymentDto. Transfer submission requires a trimmed reference and positive amount within remaining capacity. The bill lock protects collection. A transfer is recorded PENDING with `BANK_TRANSFER_SUBMITTED` audit. Pending amounts reserve collection capacity and prevent closure. They do not mark the bill paid.
- `PATCH /payments/:id/transfer-verification` requires PAYMENT_VERIFY_TRANSFER. No role has it. The HTTP route returned 403 for all six roles. `verifyBankTransfer` (409–416) throws 501 if reached. TransferVerificationDto accepts SUCCESS or FAILED with a string note of at most 1,000 characters. It does not enforce nonblank proof or establish an independent source.
- Payment has nullable transferVerifiedById, transferVerifiedAt and transferVerificationNote. `prisma/migrations/20261217100000_batch7_billing_refunds/migration.sql` added them and a partial unique index for non-null transactionCode. Repeated submission of the same stored reference is handled as a conflict. Reference uniqueness cannot prove receipt or prevent duplicate verification. No verification transition, verifier audit or verification replay path exists.
- The application search found no alternate live transfer status-update handler. There is no supported way to promote a submitted transfer today. The schema itself does not require verification evidence for every SUCCESS row. Historical or seed status alone cannot establish verification. `GET /bills/:id` shows the reference and status but omits verification metadata.

### Proposed manual workflow

1. Keep submission separate from verification. Recommend one existing code for a MANAGER verifier using an independent restaurant-controlled bank record. ADMIN as fallback would enlarge access and requires explicit approval. Both roles can submit payments today. Enforce different actor IDs using Payment.cashierId, even when a user holds both capabilities. With no eligible second person the payment stays pending.
2. Require a match to the receiving account, bank reference, amount and posting time, plus a durable evidence locator, reviewer identity, timestamp and reason. A customer's statement or screenshot alone cannot establish receipt. Use an existing authoritative statement or banking portal under the owner's process. No integration is proposed.
3. Permit only PENDING BANK_TRANSFER to transition once to SUCCESS for verified receipt, or FAILED for an owner-defined conclusive failure. Missing, delayed or conflicting evidence stays pending for review. Decide how to handle mismatches, timeouts, late credits, reversals, resubmission and reference normalization. Never auto-fail based on elapsed time alone.
4. Lock the bill then payment, reload current actor permissions, method, submitter, reference, amount, bill state and competing payments. Apply a conditional pending-only transition. Record the verifier fields and one audit of old/new state, evidence reference and reason atomically. Reapply the existing successful-receipt rules for partial or full payment. Release reserved capacity only on a valid terminal result. Keep unresolved REFUNDED cases behind their gate. Exact retries return the original outcome, conflicting retries return 409 and neither creates a second audit.

**Files and impact.** The finance controller, service, DTO and Payment/Bill/AuditLog models cited above are the change points. An approved role mapping is required. Existing columns could suffice for a documented manual evidence reference in the note plus structured audit detail. Require dedicated immutable reference or idempotency fields if searchable proof, retention or stronger uniqueness is required. Never put raw statements, credentials or account details in the audit. The owner must choose verifier and fallback, separation of duties, evidence standard, retention, exception handling and allowed reference reuse before implementation.

**Regression tests.** No reference, duplicate reference, incorrect amount, cash target, unauthorized or self-verification, missing proof, split tenders, partial and final payment, confirmed failure and release, duplicate or opposite simultaneous decisions, payment versus verify versus close, late evidence and audit rollback. Assert exactly one payment transition and one verification audit. Exercise the existing guard denial before introducing approved mappings.

## 5. D · Customer reservation cancellation

### Current boundary

|Route|Permission|Observed implementation|
|---|---|---|
|GET `/reservations/availability`|Public|Provisional capacity and exact-time check against linked PENDING and CONFIRMED bookings.|
|POST `/reservations`|RESERVATION_CREATE|Active CUSTOMER only. Uses authenticated identity and contact details, future time and PENDING state. No table is assigned here.|
|GET `/reservations/mine`|RESERVATION_VIEW|Customer sees own bookings. Waiter sees reservations linked to assigned tables. ADMIN and MANAGER have broader visibility.|
|PATCH `/reservations/:id/confirm`|RESERVATION_MANAGE|ADMIN and MANAGER can change PENDING to CONFIRMED. Other requested target states are rejected. A conditional update protects against duplicate confirmation.|
|POST `/operations/sessions` with reservationId|SESSION_MANAGE|Session opening requires a confirmed reservation for the selected table. This is a competing lifecycle action.|

**Evidence.** `src/modules/workflows/workflows.controller.ts` lines 51–86, `src/modules/workflows/dto/workflows.dto.ts`, `src/modules/workflows/workflows.service.ts` lines 114–222 and `src/modules/operations/operations.service.ts` in createSession. Reservation and DiningSession are at `prisma/schema.prisma` lines 320–362. ReservationStatus includes PENDING, CONFIRMED, COMPLETED and CANCELLED. DepositStatus includes PENDING, PAID and REFUNDED. Reservation has a customerId, optional tableId, booking time, deposit details and updatedAt. DiningSession.reservationId is optional and unique.

**No state is currently cancellable through a customer API.** RESERVATION_CANCEL_OWN is unassigned and no route consumes it. There is no cross-customer cancellation path to exploit or positive ownership check to certify. The live privacy test covered listing. `POST /customer/orders/:id/cancel` and ORDER_CANCEL_OWN concern orders only. Reservation creation and confirmation are audited as `RESERVATION_CREATED` and `RESERVATION_CONFIRMED`. There is no cancellation audit, general staff status editor or staff cancellation route. Confirmation alone does not bind a table. No reservation cancellation race can be exercised until that action exists.

### Proposed minimum

- Add a dedicated action such as `POST /reservations/:id/cancel` for authenticated CUSTOMER with RESERVATION_CANCEL_OWN only. Use the authenticated customer ID in the lookup and conditional write. Do not accept a caller-supplied owner or generic target status. Return the same 404 for missing and foreign reservations. Leave staff confirmation under RESERVATION_MANAGE.
- Recommend starting with **future PENDING reservations with zero deposit, no paid or refunded deposit history, no table allocation and no linked session**. Check the actual amount and status together because the zero-deposit default is PENDING. Require the server's current instant to precede the reservation time. This limited rule is a proposal. The owner must decide the cutoff, timezone, equality boundary and any earlier lead time.
- Keep CONFIRMED bookings under staff control until the owner specifies whether customer cancellation is allowed, how notice works and how to release a table safely. COMPLETED is terminal. A repeat from the authenticated owner of an already cancelled booking may return the recorded result without a second mutation or audit. Do not grant staff customer credentials or reuse a self-service action for staff exceptions.
- A paid, refunded, ambiguous or nonzero deposit needs a separate policy for authorization, refunds, forfeiture and records. Cancellation must never silently move money. Decide whether a reason is required, who can handle exceptional or confirmed cancellations, and whether the operator needs a separate audited staff action.
- In one transaction re-read ownership, eligibility, current time, deposit, version and session link under lock. Use an expected version and conditional transition from the approved state. Coordinate confirmation and session opening on the same reservation row. When a table is involved, acquire its lock first in the established order, then lock and revalidate the reservation before creating a session. Avoid locking a reservation and then seeking a table lock. The losing transition returns a conflict and cannot leave a cancelled reservation attached to a new session.
- Write a single proposed `RESERVATION_CANCELLED` audit with actor, reservation ID, former and new state, time and approved reason. Avoid guest contact details. Preserve the booking. No direct table or deposit mutation in the minimal flow.

**Impact and tests.** Grant the existing code only to CUSTOMER after approval. The minimum path can reuse the enum, updatedAt and AuditLog without new columns. Review any later requirement for structured cancellation history or deposits separately. Test unauthenticated, wrong role, foreign ID, owner, cutoff just before/at/after, each status, default zero and nonzero deposits, paid and refunded states, linked table/session, replay, two cancellations, confirmation versus cancellation, session opening versus cancellation and audit rollback. Preserve customer list isolation, waiter scope and existing staff status controls.

## 6. Implementation order, approval gates and recovery

|Order|Work after separate approval|Evidence required before moving on|
|---|---|---|
|1 · Decisions|Record A's operator, roster scope, active coverage and shift rules. Review B's authority, mixed-tender scope and evidence. Decide C's two-person process and D's state, cutoff and deposit rules.|Signed-off role/action and state-transition tables. Each unresolved path remains closed independently.|
|2 · Preflight and design|Recheck branch, file changes, exact isolated identity, cluster, migration history, grants and affected data. Inspect assignment duplicates, missing references, ambiguous refunds, pending transfers and linked bookings read-only.|Stop on identity or history mismatch. Separate review of additive schema and permission changes with explicit before/after deltas and recovery plans.|
|3 · A and B|Harden assignment reads, writes and atomic handoff before enabling grants. Validate B's append-only evidence and stale-decision contract while keeping UNKNOWN unavailable.|Unit and database concurrency tests, exact record ownership, no new implicit grants, safe replay and audit rollback.|
|4 · C and D|Implement manual verification with bill/payment serialization and owner cancellation with reservation coordination. Keep each handler denied until its own safeguards and grant are ready.|Negative authorization first, then approved positive tests against the isolated target. No unrelated payment or reservation effects.|
|5 · Acceptance|Review and approve application of each migration separately. Run the full backend suite, type check, isolated Prisma and build checks, role matrix, Manager regression and fixture cleanup verification.|Reconcile every changed route and grant, test evidence and database fingerprints. Return for owner review before any Phase 2 work.|

**Change control.** Issue A's two-code minimum would add two MANAGER mappings. The optional waiter roster adds one. C and D would each add one mapping under the recommendations. B's proposed distinct authority needs a separately approved definition and mapping. These are independent estimates against the recorded baseline. Do not apply them as a bundle. Recompute actual deltas before approval. Existing migration files stay immutable. Prepare no migration or seed as part of this review.

**Regression file map.** Extend the applicable existing suites only during a later implementation task.

|Scope|Files under `backend/`|
|---|---|
|Permission source, guards and editor|`src/auth/tests/permission.guard.spec.ts`, `src/prisma/seed-role-permissions.spec.ts`, `src/modules/admin/tests/admin.service.spec.ts`|
|Assignment and serving|`src/modules/operations/tests/operations.service.spec.ts`, `src/modules/operations/tests/serving.service.spec.ts`, `src/modules/operations/tests/lifecycle-locks.spec.ts`|
|Closure, settlement and transfers|`src/modules/finance/tests/closure.service.spec.ts`, `src/modules/finance/tests/finance.service.spec.ts`|
|Reservations and session interaction|`src/modules/workflows/tests/workflows.service.spec.ts`, `src/modules/operations/tests/operations.service.spec.ts`|
|Isolated identity, HTTP and concurrency|`test/phase1/preflight.mjs`, `test/phase1/runtime.mjs`, `test/phase1/workflows.mjs`|

The existing preflight explicitly pins migration count, checksums and grant totals. For any later authorized change, preserve the pre-change assertions and introduce a separately reviewed post-change expectation. Never relax the checks to accept arbitrary history. Fixture creation and exact-ID cleanup require authorization for that campaign. Check the source mappings, actual grant inventory and six-role HTTP matrix independently.

**Recovery.** Before deployment, establish a verified recovery point on the approved target. Fail the entire transaction on an audit or state conflict. If a released workflow fails, stop new transitions and use a reviewed forward correction to withdraw only affected new grants. Preserve recorded assignments, decisions, verification evidence and cancellation history. Do not revive old waiter access, reverse a financial determination, reopen sessions, undo a customer cancellation or delete audits automatically. Escalate ambiguous rows for owner review. Keep settlement UNKNOWN unavailable until trustworthy evidence is restored. Reverify unrelated permissions, prior checksums and ownership boundaries before re-enabling access.

**Stop point.** The four proposals await owner review. There is no new authority to implement, migrate, change persistent data or begin web integration.
