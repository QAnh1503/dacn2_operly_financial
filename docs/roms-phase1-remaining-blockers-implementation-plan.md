# ROMS Phase 1 · Remaining blockers implementation plan

**Draft for owner review. No implementation or migration is authorized.** Phase 1 remains blocked. Use the decision IDs in the [owner policy record](roms-phase1-owner-policy-decisions.md). The [blocker review](roms-phase1-remaining-blockers-review.md) documents current behavior.

The release order below prioritizes physical table access and the financial evidence contract. The proposed settlement permission, verifier rules, optional roster and cutoff still require decisions. Keep each affected path closed until its own acceptance criteria are met.

## 1. Baseline and permission budget

Before drafting, the branch was `main` at `0de98322747111c55e77456704dbcbe19c7e963c`. The full Git inventory had 24 modified, 18 deleted and 104 untracked entries, with no staged changes. All 11 local migration SQL hashes matched the history recorded in the [last isolated acceptance report](roms-phase1-final-acceptance-report.md). The [six-role test matrix](roms-phase1-six-role-api-acceptance.md) shows all six roles denied assignment and verification access. Customer reservation cancellation and settlement-decision endpoints are absent. The existing `POST /customer/orders/:id/cancel` uses `ORDER_CANCEL_OWN` for orders only.

The following projections use the **last verified** 50 codes and 117 distinct role/permission pairs. No database was queried for this plan. The actual deployment baseline must be checked again. All counts assume no unrelated additions or removals.

The saved grants cover 46 distinct codes across 117 pairs (40 + 34 + 13 + 11 + 13 + 6). The source catalog contains 28 base definitions and 22 additional definitions. The four unassigned codes in A, C and D already appear in `prisma/migrations/20261215120000_batch2_permissions/migration.sql`. A1 reuses A’s view code. B alone proposes a new code. ADMIN already has BILL_VIEW. The current editor and seed policy still block all four unassigned codes.

|Issue|Proposed change|New codes|New mappings|
|---|---|---:|---:|
|A|MANAGER receives `WAITER_ASSIGNMENT_VIEW` and `WAITER_ASSIGNMENT_MANAGE`|0|2|
|A1 option|WAITER receives `WAITER_ASSIGNMENT_VIEW` for own active rows only|0|1|
|B2 proposal|Define `BILL_SETTLEMENT_DECIDE` and assign only to ADMIN, subject to independence|1|1|
|C|MANAGER receives `PAYMENT_VERIFY_TRANSFER`|0|1|
|D|CUSTOMER receives `RESERVATION_CANCEL_OWN`|0|1|

|Scenario|Codes|Mappings|ADMIN|MANAGER|CASHIER|CHEF|WAITER|CUSTOMER|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|Last verified|50|117|40|34|13|11|13|6|
|A only|50|119|40|36|13|11|13|6|
|A with own roster|50|120|40|36|13|11|14|6|
|B only, proposed authority|51|118|41|34|13|11|13|6|
|C only|50|118|40|35|13|11|13|6|
|D only|50|118|40|34|13|11|13|7|
|A + C + D|50|121|40|37|13|11|13|7|
|A + C + D with own roster|50|122|40|37|13|11|14|7|
|All four|51|122|41|37|13|11|13|7|
|All four with own roster|51|123|41|37|13|11|14|7|

The single-issue rows start from the same baseline. The combined default adds one definition and five mappings. A1 adds one more mapping. The new B code is a proposal, so A + C + D is the relevant projection if B is deferred. C1 affects method-specific authorization without changing PAYMENT_PROCESS mappings. Recalculate if the owner selects a different reviewer, role set or separate read permission.

### Shared authorization and file boundaries

All file paths in this plan are relative to `backend/`. Endpoint paths share the prefix `/api/v1`. Rows marked new describe proposals. Existing route names identify the integration points. Their planned behavior still needs approval.

|File or endpoint|Planned responsibility|
|---|---|
|`src/auth/permission-policy.ts`|Replace single-role matching where necessary with explicit allowed role sets. Keep unapproved codes in the unresolved set. For WAITER_ASSIGNMENT_VIEW, A1 off allows MANAGER alone and A1 on allows MANAGER and WAITER. Restrict WAITER_ASSIGNMENT_MANAGE and PAYMENT_VERIFY_TRANSFER to MANAGER, RESERVATION_CANCEL_OWN to CUSTOMER and BILL_SETTLEMENT_DECIDE to the approved reviewer role.|
|`src/prisma/seed-role-permissions.ts`, `src/prisma/seed.ts`|Update definitions and explicit source mappings only for released decisions. Verify the seed consumes the same restrictions. Exclude restricted codes from broad ADMIN defaults. No seed run as a deployment mechanism.|
|`src/modules/admin/admin.service.ts`, `src/modules/admin/admin.controller.ts`, `src/modules/admin/dto/admin.dto.ts`|Validate the full proposed set at `PATCH /admin/roles/:id/permissions` before replacing anything. Reject unknown or duplicate codes, wrong-role grants and unresolved options. Keep the advisory lock via `$executeRaw`, active Admin recheck, protected Admin codes and audit. Return a code-specific denial without changing current mappings.|
|`src/auth/guards/permission.guard.ts`, `src/auth/guards/roles.guard.ts`, `src/auth/strategies/jwt.strategy.ts`|Preserve current database identity and all-of permission checks. Reuse the guards and explicit role metadata. Test them without introducing token-based grants, hardcoded exceptions or relaxed policies.|
|`prisma/schema.prisma`|All structural changes below are proposals. No schema change is approved. Retain all applied files under `prisma/migrations/`. Separate future migration artifacts require their own approvals.|

For each release, ensure the editor can never broaden the allowed role set. In particular ADMIN receives no assignment, transfer-verification or customer-cancellation access. Do not let a permission administrator self-enable the proposed sensitive settlement power before the B release gate. Preserve ORDER_SERVE exclusively for WAITER and BILL_CLOSE exclusively for CASHIER. Every new operation must recheck actor eligibility and record ownership under the relevant locks. MANAGER assignment mutations require WAITER_ASSIGNMENT_MANAGE even if the actor can view the roster. A waiter must never receive that code through any editor or seed path. Return 401 without valid identity, 403 for missing authority and a uniform 404 for inaccessible customer records.

### Proposed shared transaction contract

Today, serving locks table → session → parent order → active assignment (shared row lock). Closure locks table → session → sorted orders → sorted bills → sorted payments. Session opening reads the reservation without a row lock. The combined sequence below adds coordination for the proposed workflows.

Use `src/modules/operations/lifecycle-locks.ts` and its serializable transaction helper where appropriate. Keep the maximum of three total attempts for recognized transaction conflicts. Revalidate on every attempt. Never retry a stale business decision as a new one.

- When acquiring multiple business locks, follow table → reservation if applicable → dining session → orders sorted by ID → assignment when needed → bills sorted by ID → payments sorted by ID → refund evidence in stable ID order → settlement revision. Skip unrelated rows. A path that starts lower in this order must not later acquire an earlier lock. Locate IDs first, then re-read their relationships after locking.
- Existing session opening takes the assignment lock early. Align that flow with the reservation order before enabling D. Keep the QR table/session relationship check ahead of any submitted session lock. Preserve serving's parent-order and active-assignment rechecks.
- Commit state, actor, operation identity and corresponding audit together. Roll back on stale checks, authorization loss or audit failure. Bind any replay to the same authenticated actor and resource, and compare normalized inputs. Return a previous result only after checking present access. Never log raw financial evidence, credentials or QR tokens.

## 2. A · Primary waiter and atomic handoff

**Decisions A1–A4.** The default proposal permits at most one active assignment per table. Retain ended rows. Shared coverage would require a different constraint and a separate decision.

**Files.** Extend `src/modules/operations/operations.controller.ts`, `src/modules/operations/operations.service.ts` and `src/modules/operations/dto/operations.dto.ts`. Review `src/modules/workflows/workflows.service.ts` for assigned reservation visibility and `src/modules/admin/admin.service.ts` for waiter deactivation or role changes. If shift boundaries affect coverage, coordinate with `src/modules/attendance/attendance.service.ts`. Use TableWaiterAssignment, Table, User, ShiftAssignment and AuditLog.

|Endpoint|Contract|
|---|---|
|GET `/operations/waiter-assignments`|MANAGER sees current and ended rows. Optional WAITER query fixes waiterId to the authenticated user and endedAt to null. Reject attempts to widen scope. Omit other staff details.|
|POST `/operations/waiter-assignments`|MANAGER supplies tableId, active waiterId and optional matching shiftAssignmentId. Reject self-assignment and an already covered table. Require an operation ID and an expected roster version for delayed creates.|
|POST `/operations/waiter-assignments/:id/reassign` · new|MANAGER supplies the replacement waiter, optional shift and a reason if required under A4. The path ID is the expected active row. Derive the table from that row.|
|PATCH `/operations/waiter-assignments/:id/end`|MANAGER ends that specific active row. Apply the occupied-table rule once A2 is decided. No physical deletion.|

Move the pre-transaction waiter, table and shift checks into the locked operation. Serialize on the table. Re-read active session state and lock the current assignment before a conditional end using its ID, table and null endedAt. Recheck the target's current role, active flag and shift ownership, coordinating with staff changes. A stale ID, concurrent replacement or repeat end must never target the latest row by table alone. Reject with 409 and write no audit. For handoff, create a new row in the same transaction and correlate `WAITER_TABLE_ASSIGNMENT_ENDED` and `WAITER_TABLE_ASSIGNED` using one operation ID. Failure leaves the original active.

Propose a partial unique index on TableWaiterAssignment.tableId for unended rows. Existing indexes are nonunique. For delayed creates, compare a server-issued version of the retained assignment IDs and end states under the table lock. A newly ended cycle must change that version even if the table is vacant again. Inspect duplicates and orphaned coverage before preparation. Stop on conflicts and retain all history for owner resolution.

**Tests and acceptance.** Race two creates, two ends, handoff against handoff, target deactivation, handoff versus serve, failed replacement and audit failure. A serving write must either finish under the old assignment before handoff or be denied after it. Verify access after commit on GET `/operations/tables`, `/operations/tables/:id`, `/operations/sessions`, `/operations/sessions/:id`, `/orders`, `/orders/:id` and `/reservations/mine`. Also test POST `/operations/sessions`, POST `/orders`, POST `/orders/:orderId/items/:itemId/serve` and PATCH `/operations/tables/:id/status`. Accept A only after a MANAGER provisions and hands off through HTTP, the outgoing waiter loses scope even with an existing token, the replacement gains only approved access, history and attribution survive, and no unauthorized role can manage an assignment.

## 3. B · Bill-wide settlement evidence

**Decisions B1–B4.** The existing Payment, Refund and RefundRequest records cannot establish discharge. A recorded refund execution or the reported payment totals do not supply the missing decision. Keep the existing unavailable path until an independent reviewer can establish the full obligation.

**Files.** Extend `src/modules/finance/finance.controller.ts`, `src/modules/finance/finance.service.ts` and `src/modules/finance/dto/finance.dto.ts`. Keep the new operations within FinanceService unless a separate provider is reviewed. Use the shared lock helper and `prisma/schema.prisma`. Leave revenue reporting logic independent of closure.

|Endpoint|Proposed behavior|
|---|---|
|GET `/bills/:id/settlement-decisions` · new|Eligible reviewer with BILL_SETTLEMENT_DECIDE and BILL_VIEW reads protected history and the current revision and evidence version. Return only authorized reference metadata.|
|POST `/bills/:id/settlement-decisions` · new|Same permissions and independent reviewer. Accept a new finding, correction or withdrawal with expected versions, operation ID, evidence references and reason.|
|POST `/bills/:id/close` · existing|CASHIER with BILL_CLOSE consumes the latest valid decision only when REFUNDED evidence is needed. The client cannot select or override a decision.|
|GET `/bills` and GET `/bills/:id`|Keep restricted evidence out of routine responses. Show a minimal eligibility result to an authorized closer if required.|

### Proposed schema and evidence ownership

|Record|Proposed fields and constraints|
|---|---|
|Bill|Monotonic settlementEvidenceVersion for any change that affects evidence. Initializing a counter creates no decision.|
|BillSettlementDecision · new|UUID, billId and decidingUserId with restricted foreign keys, per-bill revision, previous decision ID, operation ID, action, disposition, evidence version, manifest format version, manifest, SHA-256 digest, reason, decision timestamp and applicable expiry. Unique (billId, revision) and (billId, operationId). Enforce same-bill predecessor and a single linear sequence.|
|Decision action|DECIDE or CORRECT requires SETTLED or OUTSTANDING. WITHDRAW appends a reasoned event without a disposition. Never update or delete a prior finding. UNKNOWN is the effective state when no usable latest finding exists.|
|AuditLog|Append the decision ID, actor, revision, action, prior and new disposition, reason, evidence version, safe reference IDs and time. Use a separate consumption audit linked to the bill and session to preserve compatibility with the exact legacy closure audit payload.|

B3 must establish custody, access, expiry, retention and holds before the restaurant can rely on those originals. The server constructs a versioned manifest covering the bill, every tender, verified transfer, payment status, relevant RefundRequest and legacy Refund IDs, actions and evidence versions. Include provider or restaurant reference identifiers and the supporting discharge or outstanding-balance record. Validate each relationship against the locked bill. Reject unrelated or omitted evidence. A digest helps detect alteration. It cannot authenticate a document, prove completeness or replace an authorized decision.

For mixed payments or multiple refunds, require one finding on the whole remaining bill obligation. A receipt for one line, a refund amount, a bank credit or a legacy row cannot stand in for the whole finding. Preserve both refund histories separately. No automatic backfill, speculative balance calculation or ledger synchronization.

### Decision, invalidation and closure

1. Check the active reviewer and all exclusions in B2 against stable user IDs, including prior roles and legacy participants. Missing actor evidence or lack of an independent person leaves UNKNOWN. Use the same bill and payment locking order for review and closure.
2. Lock the bill and relevant rows. Compare the requested revision, evidence version and server-reconstructed manifest with the current values. A repeated identical operation returns its recorded revision without reactivating it. A new duplicate decision, conflicting operation ID, stale predecessor or wrong snapshot returns 409. Authorize corrections and withdrawals explicitly. Append the event and audit atomically.
3. Advance the evidence version in the same transaction for any relevant change, including a change later reversed. Coordinate POST `/bills/:id/payments`, PATCH `/payments/:id/transfer-verification`, POST `/refund-requests`, PATCH `/admin/refund-requests/:id/decision` and POST `/admin/refund-requests/:id/execute` on the bill before payment or refund locks. Several refund paths currently start with payment or request lookups. Re-read under the common locks before writing. Include bill corrections and every authorized historical import path. Require an auditable custodian withdrawal or invalidation before replacing external evidence. Unavailable sources, untracked writers, expired proof or a manifest mismatch leave the case UNKNOWN.
4. Preserve existing replay for an already closed session with matching audit. For a new close, revalidate the single applicable PAID bill, served lines and totals, PAYING session, OCCUPIED table and current access. Keep 409 `BILL_CLOSURE_REFUND_PENDING` and `BILL_CLOSURE_REFUND_APPROVED`. Pending payments also block. EXECUTED, REJECTED and legacy rows alone never veto closure.
5. Without REFUNDED payments keep ordinary successful-receipt coverage. With REFUNDED payments evaluate only the latest revision under lock. Never search backwards for a favorable result. A valid bill-wide SETTLED finding satisfies this evidence check only. OUTSTANDING yields proposed 409 `BILL_CLOSURE_OBLIGATION_OUTSTANDING`. UNKNOWN keeps 501 `BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE`. Verify the closer is independent of the settlement reviewer. On success record the consumed revision with the existing CLOSED and CLEANING transitions. On failure leave the bill, payments, refunds, session and table unchanged. Later corrections require separate review and never reopen a session.

**Tests and acceptance.** Cover all request statuses, legacy-only records, ordinary cash, multiple REFUNDED payments, mixed tenders, withdrawn, absent, expired, ambiguous and cross-bill evidence, skipped revisions, duplicate keys, reversal to an old value, reviewer conflicts, role changes, missing provenance and failed audit writes. Race review versus review, refund, verification and close. Require live proof of one valid SETTLED close, OUTSTANDING conflict, unchanged UNKNOWN state, safe historical replay and a single linked consumption record. B stays blocked if any relevant writer or evidence change can escape invalidation.

## 4. C · Manual bank-transfer verification

**Decisions C1–C3.** Use `src/modules/finance/finance.controller.ts`, `src/modules/finance/finance.service.ts` and `src/modules/finance/dto/finance.dto.ts`. Extend CreatePaymentDto and TransferVerificationDto where necessary. `FinanceService.verifyBankTransfer` throws 501 if reached. The last verified grants denied all six roles at the guard with 403. A permission grant alone cannot complete the workflow.

|Endpoint|Proposed contract|
|---|---|
|POST `/bills/:id/payments`|Retain PAYMENT_PROCESS. C1 is open for BANK_TRANSFER. Preserve ADMIN, MANAGER and CASHIER cash submissions. Record the authenticated submitter in Payment.cashierId, preserve the unique non-null transactionCode check, reserve capacity and keep the payment PENDING. Do not disturb other cash permissions.|
|PATCH `/payments/:id/transfer-verification`|MANAGER with PAYMENT_VERIFY_TRANSFER only. Check the actor ID differs from the stored submitter, even after role changes. No ADMIN fallback or self-verification. Restrict to a pending bank transfer.|
|GET `/bills/:id`|Existing BILL_VIEW projection can identify pending payments. Keep evidence and private account details out of ordinary bill views.|

**Evidence contract.** Require a server-captured reviewer ID and time, payment and bill IDs, declared outcome, nonblank reason, operation ID, source type, immutable record locator and version, masked receiving-account identifier, bank transaction reference, amount, currency, relevant bank event time with offset and bank outcome. Match the submission to the restaurant-controlled evidence under C2. Currency is not recorded on Payment, so require an approved authoritative currency source. For FAILED require explicit evidence of definitive non-credit for that exact transfer. Delays, conflicts, missing proof or a customer screenshot alone leave the payment PENDING. No gateway, scraping or external bank integration.

**Transaction.** Locate the bill, lock it, then lock payments in ID order and recheck payment ownership, submitter, method, current state, reference, bill eligibility, competing tenders and evidence. A conditional PENDING-to-terminal update must affect one row. Record transferVerifiedById, transferVerifiedAt and transferVerificationNote and a structured audit together. On SUCCESS apply the existing successful-receipt rules to update partial or full bill status once. FAILED releases only the payment capacity reserved by that transfer. Dining reservations are unaffected. Do not change a prior cash payment or use verification to settle REFUNDED obligations. Invalidate B evidence where applicable.

Use a stable operation ID and normalized evidence identity, serialized on the payment. Return the original result for the same actor and identical retry without repeating the audit, collection or evidence-version increment. Reject conflicting terminal decisions with 409. Inconclusive review attempts may be audited separately without a terminal result. A retry with changed evidence needs a new operation ID. Prevent a bank evidence reference from being credited to a second payment.

**Storage decision.** Existing transfer columns and AuditLog can retain masked proof metadata if the approved external locator is immutable and the existing unique transactionCode is the canonical bank reference. If those conditions fail, require a separately approved append-only transfer evidence record with restricted payment and reviewer links, unique operation identity and unique bank credit identity. Do not infer verification from historical SUCCESS rows. Keep verification closed until proof custody, replay and uniqueness are enforceable.

**Tests and acceptance.** Cover CASHIER submission, method-specific restrictions for ADMIN and MANAGER, unchanged cash permissions, missing or duplicate references, wrong method or bill, self-verification after a role change, no independent reviewer, mismatched account, currency, amount or date, screenshot-only, proven failure and success. Exercise partial and final payments, evidence reuse, simultaneous opposite outcomes, verification versus another payment and close, replay and failed audit rollback. Accept only with one terminal transition and audit per successful verification, no duplicate credit and PENDING preserved on inconclusive evidence.

## 5. D · Customer-owned reservation cancellation

**Decisions D1–D3.** Extend `src/modules/workflows/workflows.controller.ts`, `src/modules/workflows/dto/workflows.dto.ts` and `src/modules/workflows/workflows.service.ts`. Coordinate `createSession` in `src/modules/operations/operations.service.ts`. Reuse Reservation, ReservationStatus, DepositStatus, DiningSession and AuditLog.

|Endpoint|Planned behavior|
|---|---|
|POST `/reservations/:id/cancel` · new|Active CUSTOMER with RESERVATION_CANCEL_OWN. Accept a replay identifier and a reason if required under D3. Derive ownership from authentication. Reject supplied owner, target status, amount and refund instructions.|
|PATCH `/reservations/:id/confirm`|Keep ADMIN and MANAGER confirmation under RESERVATION_MANAGE. Lock and conditionally confirm only a still-PENDING reservation.|
|POST `/operations/sessions`|When reservationId is supplied, lock the table then reservation and recheck CONFIRMED, matching allocation and no prior session before opening.|
|POST `/reservations`, GET `/reservations/mine`, GET `/reservations/availability`|Preserve authenticated creation, customer and assigned-waiter privacy, and provisional availability. No automatic table release.|

**Eligibility and privacy.** Lock only a row matching both reservation ID and authenticated customer ID. Return the same 404 body for an unknown and a foreign ID, including on retry. Require PENDING, future booking, approved cutoff, no allocated table, no linked session and proven absence of paid or refunded deposit history. Check the server instant after waiting for the lock. Keep the path disabled until D1 specifies the timezone, lead time and equality rule. The future-time check always excludes the booking instant.

Current depositAmount and depositStatus alone cannot prove past events. For verified zero-deposit bookings use an owner-approved history source or a documented invariant covering every writer since creation. No such proof means no automatic cancellation. If necessary, seek a separate forward-only deposit history design. A new history table alone cannot establish the past for legacy bookings. Do not reconstruct it from guessed defaults.

**Transaction.** The self-service path accepts only unallocated bookings and never requests a table lock after the reservation lock. An allocation or session path needing both locks takes the table first. Serialize confirmation, cancellation, deposit changes and session linking on the same reservation. Verify the current version and perform a conditional owner-scoped PENDING → CANCELLED transition. A competing incompatible transition returns a conflict. An identical authorized retry follows the replay rule. Write one `RESERVATION_CANCELLED` audit with actor, time, old and new status, any required reason and operation identity. Replay only a matching cancellation by that owner. Preserve deposits and sessions, including in failure and replay cases.

**Tests and acceptance.** Test anonymous and other-role denials, two customers, indistinguishable missing/foreign responses, future and past bookings, immediately before, exactly at and immediately after cutoff, timezone conversion, all four statuses, zero, nonzero, paid, refunded and unknown deposits, allocated and session-linked reservations. Race duplicate cancellation, confirmation, allocation, deposit changes and session creation. Require one successful eligible cancellation with one audit, identical safe replay, no orphaned session or money movement and unchanged staff confirmation. D cannot close while the cutoff or source of deposit history remains unresolved.

## 6. Dependencies, delivery and separate approval gates

|Order|Work item|Dependency or stop condition|
|---|---|---|
|1|Resolve A1–A4 and B1–B4 first, then C1–C3 and D1–D3. Document the selected role matrix and data owners.|A can proceed independently of B. Agree on common lock order before editing shared code.|
|2|Design the shared allowlists and actor checks, retaining default denial. Prepare A's handoff design and D's reservation coordination together.|A and D both affect session opening. D also needs deposit provenance. Neither requires settlement authority.|
|3|Design B's decision model and common finance locking before enabling C. Inventory every writer and establish evidence custody.|B and C share payment locking and evidence invalidation. B does not require bank integration. A pending transfer still prevents closure.|
|4|After separate authorization, deploy compatible structural changes, then guarded application changes. Keep grants closed until each path is ready.|Release A, B, C and D independently. C must honor the B invalidation contract whenever both are present.|
|5|Prove negative cases first, then approved mappings and positive cases on the isolated target. Re-run all previously accepted workflows.|Refresh the role/route matrix, migration ledger and evidence report. Owner review of results precedes any Phase 2 decision.|

### Migration and execution controls

1. **Policy and implementation gate.** Obtain recorded owner choices and explicit authorization for application work. Policy review alone authorizes no code, schema, grants, seed or test writes.
2. **Preparation gate.** Obtain explicit permission to prepare each specific forward-only migration. Separate A's uniqueness constraint, B's schema, conditional C or D evidence structures, and the issue-specific code or grant deltas. Treat optional A1 as a separate choice. No historical SQL edits or automatic backfills. Inspect duplicates, missing evidence and existing unexpected grants before drafting changes.
3. **Independent review gate.** Present the exact proposed files, SQL, checksum, order, constraints, affected rows, before/after role sets, compatibility and recovery point. Retain denial for all unreleased combinations. Check that a migration runner cannot apply unrelated pending work.
4. **Application gate.** Require separate explicit owner approval for each migration checksum and exact target. Preparation approval never authorizes application. Independently verify container ID, loopback binding, database, role, version, OID, system ID, migration history, all permission sets and actual pending files. The previous isolated target was `roms_phase2b_test_20261215_131643_38b348` on 127.0.0.1 port 55432. Use the verified identity controls in `test/phase1/preflight.mjs` without dotenv overrides. Stop on any mismatch. Never connect to the main database or historical restore. Confirm only expected deltas after each approved step.
5. **Test-write gate.** Seek separate approval for run-tagged isolated fixtures and exact-ID cleanup. Deployment, test data and any permission-editor write test require their own applicable authority. No ad hoc grants, persistent seed runs or runtime bypasses.

### Regression and integration evidence

|Area|Existing suites or harness to extend|
|---|---|
|Shared access| `src/auth/tests/permission.guard.spec.ts`, `src/auth/tests/roles.guard.spec.ts`, `src/modules/admin/tests/admin.service.spec.ts`, `src/prisma/seed-role-permissions.spec.ts`|
|A| `src/modules/operations/tests/operations.service.spec.ts`, `src/modules/operations/tests/serving.service.spec.ts`, `src/modules/operations/tests/lifecycle-locks.spec.ts`|
|B and C| `src/modules/finance/tests/finance.service.spec.ts`, `src/modules/finance/tests/closure.service.spec.ts`|
|D| `src/modules/workflows/tests/workflows.service.spec.ts`, `src/modules/operations/tests/operations.service.spec.ts`|
|Isolated verification| `test/phase1/preflight.mjs`, `test/phase1/runtime.mjs`, `test/phase1/workflows.mjs`, `test/phase1/build.mjs`|

The current preflight pins 11 migrations, 50 codes and exact per-role counts after Batch 9.5. Preserve that checkpoint and add separately reviewed expectations for each authorized stage. Compare full code sets and checksums as well as counts. Never make the harness accept arbitrary totals.

For each release run focused unit, controller and service suites, then full Vitest, TypeScript no-emit, Prisma validation, client generation and a Nest build in an isolated copy. Run real HTTP tests with six authenticated roles and additional distinct people for independence and ownership. Include all-of denial, malformed input, stale credentials, role changes, audit rollback, concurrency, replay, QR and Manager regression. Use assignments created through the real API when A is enabled. Recompute eligible and denied pairs from the final route inventory. Record exact commands, exit codes, passed, failed and skipped cases separately for mocks and live tests. Verify cleanup by comparing database fingerprints against the post-migration baseline.

### Rollback, recovery and final acceptance

- Abort on unexpected rows, history drift, contract mismatch or failed audit writes. Roll back the transaction. On a released defect, suspend the affected actions, retain evidence and use a separately approved forward correction for only the new grants. Verify compatibility before rolling back an application version.
- **A** preserves ended rows and the last committed primary waiter. Resolve ambiguous coverage by reviewed handoff, never by reactivating old access automatically.
- **B** returns uncertain cases to UNKNOWN through a reviewed withdrawal or invalidation. Preserve all versions and closed-session evidence. **C** keeps unverified submissions pending. Investigate terminal errors against bank evidence without replaying money movement or silently changing payments.
- **D** preserves cancellation and deposit history. Resolve any booking error through staff review without automatic reinstatement, table allocation or refund.
- Accept each issue only with its decisions, authorized migrations, complete tests and unchanged unrelated data documented. Require a fresh Phase 1 acceptance review covering all four issues and any remaining limitations. **Stop for owner review. Phase 2 is NOT STARTED.** Preserve the Manager frontend, existing routes and working cash and analytics workflows throughout.
