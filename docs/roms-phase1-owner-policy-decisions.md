# ROMS Phase 1 · Owner policy decisions

**For owner review · Phase 1 remains blocked.** This record separates the proposed operating rules from the decisions still needed. For these four proposals, the settlement design direction and Refund Policy A are approved. The reviewer, schema and grants still require owner decisions. No new authority, implementation, migration, data change or Phase 2 work follows from this document.

See the [blocker review](roms-phase1-remaining-blockers-review.md) for current behavior and the [implementation plan](roms-phase1-remaining-blockers-implementation-plan.md) for file paths, projected grants, tests and release gates.

|Issue|Proposed operating rule|Decision needed before release|
|---|---|---|
|A · Waiter assignment|One active primary waiter per table. MANAGER controls changes.|Optional personal roster, handoff and lifecycle rules|
|B · Refunded payments|Only a current, independently evidenced decision can resolve the bill's obligation.|Reviewer authority, independence, evidence custody and versioning|
|C · Bank transfers|CASHIER submits and a different MANAGER manually checks restaurant bank evidence.|Submission scope, conclusive failure and evidence rules|
|D · Reservation cancellation|CUSTOMER cancels only an eligible reservation they own.|Cutoff, equality and reliable deposit history|

## A. Waiter assignment

**Proposed default.** An unassigned table may have no waiter. At most one primary WAITER may be active per table. A MANAGER can view the entire roster and history, create assignments, transfer responsibility and end assignments. Preserve each ended row, its actors and timestamps. Shared coverage requires a separate decision.

|Actor|Assignment view|Create, reassign, end|
|---|---|---|
|MANAGER|All current and historical rows|Yes|
|WAITER|Off by default. If approved, only their own active rows.|Never, including self-assignment|
|ADMIN, CASHIER, CHEF, CUSTOMER|None|None|

The proposed grants are `WAITER_ASSIGNMENT_VIEW` and `WAITER_ASSIGNMENT_MANAGE` for MANAGER. The sole optional addition is `WAITER_ASSIGNMENT_VIEW` for WAITER. The editor must reject every other combination, including ADMIN catch-all grants. The existing assigned-table view works independently of the optional roster.

A handoff ends the expected assignment and creates its replacement in one transaction. An old request cannot affect the successor. The previous waiter loses table-scoped access on commit. Existing orders retain their original customer and staff attribution. Recommend an atomic handoff for occupied tables so active service is never left uncovered.

**Open decisions**

- **A1.** Enable the optional WAITER roster now or keep it off? If enabled, show only table, assignment time and the waiter's own shift reference.
- **A2.** Adopt single coverage and require handoff while a session is open or paying? Any shared coverage needs separate rules for access, responsibility and safe removal.
- **A3.** Should a shift ending, deactivation or role change end coverage? Recommend explicit handoff before deactivation or role change, no silent revival on reactivation and no automatic session closure.
- **A4.** Should the incoming waiter see only the current service or previous closed sessions too? Recommend current service only. Define whether a handoff reason is mandatory.

## B. REFUNDED settlement

**Approved direction.** Keep append-only, versioned findings tied to a bill and all relevant payment and refund evidence. The only affirmative dispositions are `SETTLED` and `OUTSTANDING`. Missing, stale, ambiguous, withdrawn or incomplete evidence yields `UNKNOWN`. Closure stays unavailable in that case. Historical rows receive no automatic decision. Payment status, arithmetic and a SHA-256 digest cannot establish the financial finding. A digest can help detect altered evidence.

|Condition|Closure rule under Refund Policy A|
|---|---|
|PENDING or APPROVED refund request|Block with the existing distinct business errors, even with a settlement decision.|
|EXECUTED or REJECTED request, or legacy refund|Preserve history. Existence alone does not block closure.|
|REFUNDED with OUTSTANDING|Block because an unresolved obligation was established.|
|REFUNDED with SETTLED|The evidence condition can pass. Every other applicable closure rule still applies.|
|REFUNDED with UNKNOWN|Keep the current unavailable response. Make no finding of debt or discharge.|

**Proposed evidence and authority.** The restaurant owns the evidence. An authorized custodian retains the original in a controlled, versioned repository. Require an approved restaurant adjustment, discharge or outstanding-balance record explicitly addressing the bill, supported by relevant original receipts, bank or processor records, refund execution evidence and replacement-payment records where applicable. A transfer confirmation, screenshot, free-text note or refund execution reference alone cannot determine whether the original charge is still due.

Propose one new permission, `BILL_SETTLEMENT_DECIDE`, assigned only to ADMIN, subject to independence checks. The reviewer certifies the entire bill across all tenders and refunds. Exclude the bill issuer, relevant payment submitters and verifiers, and refund requesters, reviewers and executors from deciding that case. A different CASHIER closes the session. Compare person IDs across role changes. If no independent reviewer or reliable actor history is available, leave the case UNKNOWN. An Admin's existing refund or permission-management rights confer no settlement authority.

Restrict originals to authorized custodians and eligible reviewers. Give the closer only the disposition, validity and decision reference. Keep sensitive evidence out of general logs and routine bill responses. Retain the original, its versions, decision and audit trail together through the approved retention period and any open dispute or hold. There is no approved deletion interval. Do not enable evidence collection until custody and retention are defined.

**Open decisions**

- **B1.** Approve the bill-wide scope and accepted evidence classes, including who may issue an authoritative release or outstanding-balance record. How will legacy or mixed-tender cases be escalated when documents disagree?
- **B2.** Approve the proposed independent ADMIN authority and exclusions. Is a second eligible reviewer available when the first Admin participated in the refund? Who may correct or withdraw a finding?
- **B3.** Name the custodian, approved repository, permitted readers, retention interval, hold rules, expiry and disposal process. Who records changes or revocation before the next closure attempt?
- **B4.** Approve the version and invalidation rules in the plan, and the manual process for an outstanding obligation or a correction after closure. A decision cannot itself collect money, rewrite payments or reopen a session.

## C. Bank-transfer verification

**Proposed policy.** CASHIER may submit a transfer under `PAYMENT_PROCESS`. Grant the existing `PAYMENT_VERIFY_TRANSFER` only to MANAGER. Require a different person from the submitter, even after a role change. ADMIN has no automatic verification right. Use manual review of a restaurant-controlled receiving-account statement or authenticated bank record. No external integration is proposed.

|Evidence|Action|
|---|---|
|Independent record confirms the matching credit|PENDING → SUCCESS, once|
|Independent record conclusively establishes failure under the approved criteria|PENDING → FAILED, once|
|Missing, delayed, conflicting or ambiguous evidence, or customer screenshot alone|Remain PENDING. Preserve reserved capacity and refer for review.|

Record the verification and audit together. Identical retries return the existing outcome. Conflicting attempts cannot reverse a terminal decision.

**Open decisions**

- **C1.** Is transfer submission exclusive to CASHIER? The last verified grants include PAYMENT_PROCESS for ADMIN, MANAGER and CASHIER. Recommend restricting only the BANK_TRANSFER submission branch to CASHIER, preserving existing cash handling. No broad permission removal is proposed.
- **C2.** Which bank records and transaction identifiers establish a match or definitive failure? Define acceptable account, currency and timing evidence, late credits, reversal escalation, reference reuse and who handles the absence of an independent Manager.
- **C3.** Approve reference storage, access, masking and retention. Can an immutable external locator and structured audit meet the requirement, or is a separate evidence record needed?

## D. Customer reservation cancellation

**Proposed policy.** Grant `RESERVATION_CANCEL_OWN` only to CUSTOMER. All conditions must hold together. The booking belongs to the authenticated customer, is PENDING, is still in the future, passes the approved cutoff, has no paid or refunded deposit history, has no table allocation and has no linked dining session. Missing and foreign IDs receive the same response. Record one cancellation audit, preserve the booking and return a safe replay for a proven previous cancellation by the same customer.

CONFIRMED remains under staff management. COMPLETED cannot be cancelled. Leave existing staff confirmation permissions intact. Never release a table, refund money or change deposit records as a side effect.

**Open decisions**

- **D1.** No cutoff has been approved. Choose the exact lead time, restaurant timezone and whether an instant exactly at the cutoff is eligible. A candidate for review is zero additional lead time with a strict server-time comparison before the booking instant. Equality would fail. With a positive lead time, equality at the earlier cutoff needs its own decision. Do not enable cancellation with an implicit default.
- **D2.** The model exposes current deposit amount and status. What proves that a paid or refunded deposit never existed? Recommend zero current amount, an eligible current status and trustworthy history. Missing or unreliable history cannot establish eligibility. Hold ambiguous legacy records and nonzero pending deposits for staff review.
- **D3.** Is a customer reason mandatory and what may be retained? Confirm the staff escalation path for allocated, confirmed or deposit-related cases. Any expansion of customer eligibility requires separate review.

## Review outcome

Record answers by decision ID. Unresolved choices keep the affected operations unavailable. Approval of the policies would still leave implementation, schema preparation, migration application and isolated write testing subject to their own review and authorization.
