# Phase 1 · Reservation payment ownership proposal

**Design for review only.** The application still requires a bill for every payment. No deposit collection or refund path has been enabled. The [example DDL](reservation-payment-link.example.sql) is outside the migration tree. It contains no data conversion, permission changes or refund actions. Its SHA-256 is `f7332d468b0390de90ed357dba96f479f22a0be74f2d0a2504a8ba43df14005c`.

## Owner policy and current gap

An authenticated CUSTOMER who successfully cancels their own eligible reservation at least five hours before its start qualifies for **100% of the successfully collected deposit with zero cancellation fee**. A customer with no collected deposit needs no refund. Preserve the original cancellation even when financial records require review. MANAGER decides a request. CASHIER records actual execution after approval. These are separate events.

- In the [current schema](../../backend/prisma/schema.prisma), every Payment requires a bill and a cashier. The bill requires a dining session. A session can reference one reservation through a nullable unique FK. A booking can have no session and no table. The path through a later session does not prove any earlier deposit.
- [WorkflowsService](../../backend/src/modules/workflows/workflows.service.ts) prices food using server-side menu prices and retains lines and totals in the creation audit. Above VND 300,000 the requirement is exactly half of the food total. At or below the threshold, including no food, the requirement is zero. An unrepresentable exact half is rejected. Neither the required amount nor PENDING, PAID or REFUNDED on a booking identifies a receipt.
- The owner cancellation locks by reservation and authenticated customer, then checks PENDING, no table, no session and the inclusive five-hour cutoff. Offset-free input uses Asia/Ho_Chi_Minh. Compare elapsed instants after taking the lock. The current write changes status to CANCELLED and audits actor, time and deposit fields. An audited owner replay returns the cancellation. Staff confirmation remains separate. There is no refund request in this path.
- A matching person, reference text, amount, date, later bill, transaction description or audit annotation cannot establish payment ownership. Never make a synthetic session, bill, payment, refund or success event to fill the gap.

## Design choice

| Option | Integrity and implementation cost |
|---|---|
| **Two nullable Payment FKs with exclusive ownership** | Recommended for these two owners. Ordinary FKs check existence. One row check enforces exactly one owner. Existing bill rows need no reclassification. All readers must tolerate a nullable bill after rollout. |
| Shared payment owner table | Useful for multiple future owner types. It needs additional IDs, joins, lifecycle rules, conversion of current bills and another mechanism to ensure exactly one real owner. No present need justifies that complexity. |
| Polymorphic type and ID | An ordinary FK cannot enforce membership in two different tables. Application-only checks leave dangling references or require trigger machinery. |
| Separate association table | Retaining a required bill prevents pre-session collection. Making the bill optional also requires cross-table enforcement of exclusive ownership under concurrency. |

The example adds nullable UUIDs `payments.reservation_id` and `deposit_operation_id`, and makes `bill_id` nullable. The existing bill FK remains ON DELETE RESTRICT and ON UPDATE CASCADE. Apply the same actions to the reservation FK. Restrict deletion of payments with financial history and preserve the existing RefundRequest-to-Payment FK. Do not delete or transfer receipts when a booking is cancelled, seated, completed or later billed. Prohibit owner and operation-key changes in all write interfaces and restrict direct writes. XOR alone cannot prevent a deliberate reassignment from one valid owner to another.

| Bill | Reservation | Deposit operation | Valid |
|---|---|---|---|
| Present | Absent | Absent | Existing bill receipt |
| Absent | Present | Present | Proposed deposit receipt |
| Present | Present | Any | Rejected by owner check |
| Absent | Absent | Any | Rejected by owner check |
| Present | Absent | Present | Rejected by operation check |
| Absent | Present | Absent | Rejected by operation check |

Both checks compare boolean `IS NOT NULL` expressions, so SQL NULL cannot evade either check. Every existing non-null bill row satisfies both with the new columns null. The example retains the partial unique transaction-code index. Its new partial unique index on reservation and operation supports lookup by reservation and concurrent retries without imposing one payment for the life of a booking.

For a future Prisma update, make both `Payment.billId` and its relation optional with explicit restricted deletion. Add optional `reservationId`, corresponding relation and `depositOperationId`, the inverse Reservation payments collection and the partial unique index. Preserve custom checks in reviewed SQL and verify their catalog definitions. The current Prisma model and generated client have none of these proposed additions.

## Collection and evidence

1. For any future approved deposit collection, resolve the reservation under a row lock, authenticate the permitted collector, recompute the required amount from trusted records and recheck eligibility and available capacity. Keep bill endpoints bill-only. The reservation owner, cashier, amount collected and bank evidence must come from server-validated sources.
2. Bind a stable UUID to one collection intent before the first attempt. Reuse it across retries. Under lock, compare owner, actor, tender, amount and reference with the saved operation. Return a proven replay and reject conflicting reuse. A new key alone cannot authorize a second collection. Include pending amounts in capacity controls and reconcile uncertain provider results before retrying. Preserve the existing unique transaction code for non-null values. A different key on a different capture is allowed only within approved collection policy and capacity.
3. Serialize payment collection, transfer verification, cancellation, refund decision and execution for the same reservation. Locate IDs first, then lock reservation → payments in ascending ID order → refund requests in ascending ID order. Re-read ownership and financial history after locking. Abort on drift or conflicting updates. All writers must lock the parent to prevent an unseen new receipt. Keep the existing bill → payment → request order on the bill path. Retry the whole transaction within existing limits and with the same operation IDs. Never retry an external payout as a side effect of a transaction retry.
4. The [standalone assessment](../../backend/src/modules/finance/reservation-deposit-evidence.ts) accepts only a hypothetical trusted snapshot. It cannot load records, authenticate anyone, assert that the input set is complete, acquire locks, reserve money or write an audit. The adapter must verify the authenticated principal, original transition, pre-order evidence and a complete set of reservation-owned rows. Supply the original locked eligibility instant, never a later retry time or a guess from related events. Record that instant in the cancellation audit in a future integration. Do not infer it for historical records.
5. The assessment checks the current owner cancellation rules, exclusive reservation FK and operation ID. It rejects repeated payment IDs, operation IDs or transfer codes. It uses existing decimal receipt checks. Cash qualifies only for the amount retained after change. For a transfer, require a distinct verifier, valid matching official credit evidence and the unique submission for this payment and cashier. Validate the MANAGER decision and actor audit at the service boundary. A screenshot, timeout or missing transaction cannot establish credit or definitive failure.
6. A clean set of successful captures yields one proposed amount per Payment, each for its full original capture. A required amount is only a consistency check. No expected amount is substituted for missing money. Multiple proven captures are represented separately because each request has a single Payment FK. The example models that possibility without enabling a split-deposit endpoint.

| Assessment | Future action |
|---|---|
| INELIGIBLE | No automatic request. Enforce current owner and lifecycle rules at the cancellation boundary. |
| NO_COLLECTION | No refund for no recorded collection or an unpaid pending or failed attempt. A pending transfer stays unresolved. If later credited, surface the cancellation for reconciliation. |
| REVIEW / UNLINKED_PAID | Display an explicit exception when PAID has no trustworthy linked receipt. Keep the cancellation, amount and history. Do not backfill or guess. |
| REVIEW / OWNERSHIP, DUPLICATE, HISTORY or EVIDENCE | No automatic write. Check for a proven replay first. Route conflicting links, missing or unsupported evidence, amount discrepancies, partial captures, pending exposure alongside success and prior returns or decisions to review. Never auto-reopen a rejection or pay twice. |
| PROPOSE | Full net cash retained or verified transfer value for each proven receipt. No cancellation fee. Only an independent authorized transaction can create requests. |

Historical paid bookings remain unresolved until independently established evidence and separately authorized remediation exist. Keep old bill payments attached to bills. For a future cancellation with unresolved evidence, put the reason and identifiers in the existing cancellation audit and surface it to MANAGER through existing oversight. A financial review flag is neither a refund nor forfeiture. The current utility returns the flag in memory only.

## Reusing RefundRequest safely

- **Initiation.** In the future cancellation transaction, persist the successful reservation transition and audit first. For clean eligible receipts create a PENDING RefundRequest per payment and its request audit in that same database transaction. Leave booking and financial statuses independent. A technical insert or audit failure rolls the transaction back for a safe retry. Uncertain evidence follows the review path without a request. Reuse the real customer actor for cancellation-origin provenance if approved for `requesterId`. This would be an internal consequence of an authorized owner cancellation. Give the customer no direct refund endpoint access. Confirm attribution and staff visibility before implementation because today's manual requests come from CASHIER.
- **Identity and retries.** Use the existing request UUID primary key with a deterministic, namespaced UUID derived server-side from the cancellation purpose, reservation ID and payment ID. Check under lock for an exact matching request and cancellation audit before calling the assessment on replay. Return an existing matching outcome in any state, including rejection. Treat inconsistent or partial sets as review. A key collision with different evidence is a conflict. Re-read after a unique conflict in a fresh transaction. Apply the existing capacity checks to all non-rejected reservations of funds, executed returns and legacy refunds. Disallow arbitrary deposit requests through the bill route. This key convention requires future integration and does not exist in the example DDL or current helper.
- **Decision.** Keep the original Payment and the current `refund_requests.payment_id` FK. MANAGER may approve or reject a PENDING request with a note and a distinct reviewer identity. Recheck payment ownership and eligibility under lock, then conditionally update one request and audit it. No decision moves funds or sets EXECUTED. Retain rejection and review history.
- **Execution.** Only CASHIER may record an actual payout with an execution reference after a proven MANAGER approval. Recheck the cancellation, paid amount, capacity, approval audit, actor separation and legacy history. Require APPROVED and no execution timestamp in the conditional update. Record executor, timestamp, reference and audit together. Return an already recorded matching result or reject a differing replay. Never create a second legacy refund. Preserve original deposit and receipt data. Show the refund outcome from history without overwriting the original collection.
- **External failure.** An update count prevents double recording but cannot prove whether a bank or cashier already paid. Require one payout intent per request, a stable provider idempotency key where supported and reconciliation on uncertain results. Never dispatch money from the retry loop or invent a reference. The current service records execution and has no provider integration.

## Compatibility before enabling writes

| Area | Required work and regression boundary |
|---|---|
| FinanceService and bank verification | `lockPayment` currently locks the located bill, then payment with that bill ID. A null equality would miss the intended lock. Select an exclusive owner branch, verify the actual locked rows and recheck ownership. Verification currently compares a bill ID in the submission audit, loads a paying bill and updates its balance. A reservation branch must verify the reservation submission and must never touch a bill. |
| Controllers, DTOs and history | Keep existing bill routes and DTOs requiring a real bill. Reject mixed owner fields and client-supplied refund amounts for cancellation. Use a discriminated owner in future authorized detail responses. Keep cashier, manager and customer projections separate. Review cashier discovery of approved cancellation requests because the current personal list filters by requester. Preserve staff booking workflows. |
| Refund helpers | `createPendingRefund` accepts optional reservation audit metadata and relies on its caller for validation. Metadata is no proof. Do not simply pass an ID. Recheck payment owner, authorized origin, request replay and history under lock. Preserve manual bill requester and audit fields. |
| Reporting, reconciliation and exports | Scope bill collections, closure, promotions, splits and printed receipts to bill payments. Review independent Payment and Refund queries in revenue analytics, including trends and sales breakdown. Exclude deposits from dining revenue and keep deposit returns out of bill totals. Show the two kinds of activity separately without counting a request and a legacy return twice. Decide how a later seated booking uses a deposit before enabling collection. Never silently credit a later bill or reparent a receipt. |
| History and deletion | Preserve the existing IDs, cashier, amounts, actor, approval, timestamp and audit history. Add reservation and payment identifiers to the applicable audit context. No destructive cascades, implicit settlement, new refund table or additional approval layer. |

## Deployment and recovery under separate approvals

1. Review operation identity, attribution, access to approved requests, handling of split or late receipts and the eventual application of a deposit to a dining bill. No automatic allocation rule is assumed. Obtain explicit schema and deployment approval. Keep this design independent from permission work.
2. Verify the isolated target and migration history afresh. Capture counts, FK/index definitions and recoverable backups. Check locks and table size. ALTER TABLE and index creation can block writers. The example uses a short lock timeout, a validating scan and a transactional index build. Evaluate a staged approach for larger data sets.
3. After separate approval, prepare the real schema and migration, generate compatible clients in isolation and test them before rollout. Keep deposit creation disabled through the schema expansion. Existing non-null bill writes remain valid. Old readers can fail once any null bill ID exists. Upgrade all consumers, including background jobs and reports, before enabling the first deposit.
4. Check the installed constraints, unchanged historical bill references, rollback behavior and exclusive ownership. Enable only after the owner accepts full isolated tests and the authorization gates. A failed transaction must leave no partial DDL. On later failure stop deposit writes, retain compatible readers and reconcile receipts, refunds and in-flight payouts. Never drop links or restore a required bill column while reservation payments exist. Use an independently reviewed forward correction.

## Acceptance still required

| Scenario | Required evidence |
|---|---|
| Constraints and compatibility | Existing bill rows and transaction-code uniqueness survive. Reject neither owner, dual owner, missing FK targets, invalid operation IDs and restricted deletes. Preserve bill APIs and finance history under mixed traffic. |
| Ownership and clocks | Real authenticated own cancellation at exactly five hours succeeds, one millisecond less fails. Verify offset parsing, midnight, allocation, staff confirmation, foreign owners, stale retries and lock contention. |
| Collection proof | Include no preorder, VND 300,000, above threshold, cash change, valid bank credit, delayed or failed transfer, duplicate references, ambiguous histories, unlinked PAID, amount mismatch and partial returns. No unsupported request or fee. |
| Atomicity and replay | Race collection, cancellation, confirmation, verification, decision and execution. Show a single cancellation audit and one request per receipt. Inject request, audit and provider failures. No duplicate payout, false success, lost history or unauthorized self-approval. |
| Live accounting and access | Confirm MANAGER-only review, CASHIER-only execution, no customer manual refund rights, complete request visibility, unaffected staff operations, unchanged bill totals and separate deposit reporting. |

The unit suite exercises the assessment and existing billing helpers in memory. Actual DDL, PostgreSQL behavior, HTTP authorization and external financial outcomes require independent acceptance.
