# ROMS Phase 1 · Master roadmap gap audit

## A. Executive status

**Phase 1 remains open.** Two batches meet their defined acceptance checks. Six have implementation gaps. One is waiting for deployment of the approved role policy. The immediate priorities are preventing duplicate financial records, closing gaps in permission editing and rejecting malformed input before it changes prices, orders or stock.

| Batches | COMPLETE | IMPLEMENTED_NOT_VERIFIED | PARTIAL | NOT_IMPLEMENTED | BLOCKED |
|---:|---:|---:|---:|---:|---:|
| 9 | 2 | 0 | 6 | 0 | 1 |

The nine batches in the owner's current request define scope. The earlier *Complete Phase 1 · Database & Backend Core* Stage 1 and 2 checklists supply the acceptance checks. The later six-role responsibilities and final financial and reservation decisions govern where older reports differ. QR, serving, closure and Issues A–D belong to the relevant rows below. They do not add batches.

**How to read the results.** COMPLETE requires working behavior and relevant verification. IMPLEMENTED_NOT_VERIFIED means the implementation exists but a material check is missing. PARTIAL means a required behavior is incomplete or a defect was found. NOT_IMPLEMENTED means no working path was found. BLOCKED identifies work that needs a specific external approval or dependency. A batch with fixable gaps stays PARTIAL even if some actions are blocked. Each feature below has one status. Adjacent capabilities outside the defined checks are identified separately to avoid adding requirements.

### Evidence and limits

- **Current tree.** `main` at `0de98322747111c55e77456704dbcbe19c7e963c`. All 1,008 files in the previous recovery snapshot matched at entry. Git showed 28 modified, 18 deleted, 126 untracked, none staged. Existing tracked diff SHA-256 `17e3da9a081414175944df545a44d2e4f8d9bb0cccdc7c69de41435426bc6910`. Only this report was added.
- **Source and routes.** Inspected [AppModule](../../backend/src/app.module.ts), controllers, DTOs, services, guards, [schema](../../backend/prisma/schema.prisma) and [migration SQL](../../backend/prisma/migrations/). A TypeScript syntax-tree inventory matched **102 unique method/path pairs** to the [saved route matrix](../roms-phase2-web-handoff.md), including permission sets, role eligibility and guard metadata. Seven routes are public. The four proposed grant additions change eligibility for exactly four routes. Route access alone does not establish ownership or business success.
- **Unit evidence.** The [last matching verification](roms-phase1-payment-link-recovery-report.md) recorded 512 passing tests in 32 files, backend and frontend no-emit checks and offline schema validation. Counts by source area are Auth 21, permission mapping 11, Catalog 6, Operations 144, Workflows 25, Inventory 2, Finance 138, Attendance 41, Admin 40 and Analytics 84. Finance includes 30 isolated proposal cases. Reviewed test assertions alongside source. No full-suite rerun was needed for unchanged files.
- **Integration evidence.** [Preflight](../../backend/test/phase1/preflight.mjs#L86), [runtime](../../backend/test/phase1/runtime.mjs#L171) and [workflows](../../backend/test/phase1/workflows.mjs) show what the [saved isolated run](../roms-phase1-completion-report.md#L85) actually asserted. It recorded 309 checks, 929 HTTP requests, 95 anonymous denials, 420 excluded role/route pairs, 111 allowed GET pairs and 33 matching table fingerprints after cleanup. **97 of 102** routes had a 2xx. The four pending grants and Admin permission replacement account for the five exceptions. References to **W** below are line numbers in `backend/test/phase1/workflows.mjs`.
- **Version boundary.** Compared with the live build source `roms-phase1-build-gXHfKm`, the production difference is FinanceService and its extracted payment evidence and refund helpers. The remaining differences are the isolated deposit assessment and two test files. Historical financial HTTP successes require a focused check on the final build. No current database state, new live acceptance or deployment is inferred. This audit used local files, metadata, in-memory validation and service doubles only.

## B. Nine-batch status matrix

| Batch and scope | Status | Existing implementation and verification | Remaining work and dependency |
|---|---|---|---|
| 1B · Single restaurant | COMPLETE | Forward removal, no active branch dependency, isolated catalog check | Preserve the chain. No new migration. |
| 2 · Six-role authorization | BLOCKED | Live grant and eligibility checks, saved denial matrix and four-route projection | Deploy only after approval. Check effective access with the corrected Batch 9 editor and revised preflight. |
| 3 · Menu, categories, availability | PARTIAL | Public and staff catalog plus tested visibility. Malformed prices pass validation. | Correct DTO handling with 4–6 and align preorder availability with 5. |
| 4 · Tables, sessions, orders, assignments | PARTIAL | Assignment handoff, QR, ownership, serving and lifecycle tested. Invalid quantity accepted. | Fix order inputs, close the service-to-payment handoff and address the reservation handoff with 5. Keep Issue A intact. |
| 5 · Kitchen, order status, reservations | PARTIAL | Preparation, private bookings and confirmation work. Priority, booking continuity and deposit handling are incomplete. | Finish existing workflow gaps. Owner cancellation needs Batch 2. Deposit refunds depend on 7 and separate schema approval. |
| 6 · Inventory, movements, receipts | PARTIAL | Receipt and stock transactions exist. Boolean values can pass as stock increments. Some receipt assertions are missing. | Fix input handling and prove persisted receipt, quantity, cost, audit and rollback together. |
| 7 · Billing, payments, refunds | PARTIAL | Cash, discounts, splits, refund requests and closure exist. Partial retries duplicate effects. | Resolve retries and reporting. Verify the current build, then test real grants and separately approved deposit work. |
| 8 · Attendance and shifts | COMPLETE | Existing shift scheduling, attendance, employee concurrency, exceptions, correction and leave review have source, unit and live evidence. | Preserve the verified scope. No new attendance policy or migration. |
| 9 · Admin and user/role APIs | PARTIAL | Existing-account administration and audit work. Permission replacement accepts some cross-role combinations. | Enforce existing role boundaries and prove allowed replacement with an isolated, authorized test. |

### Database baseline shared by the nine batches

Twelve migration directories match the previous checkpoint. The saved isolated history verified all twelve names, checksums and finished states on `roms_phase2b_test_20261215_131643_38b348`. The current audit did not connect. The sequence below identifies which schema evidence each batch uses.

| Migration group | Effect |
|---|---|
| `20261117000000`, `20261118131352`, `20261124000000`, `20261215000000` | Base business tables, historical branch addition, operations and leave changes, then forward removal of branches and restaurants. Catalog and inventory reuse existing tables. |
| `20261215120000`, `20261215130000`, `20261216100000` | Permission catalog and policy changes, Order customer ownership and TableWaiterAssignment history. |
| `20261217100000`, `20261218100000`, `20261218110000` | Payment reference uniqueness and RefundRequest, shift permissions and attendance exceptions. |
| `20261218120000`, `20261218130000` | WAITER serving and CASHIER closure, then MANAGER assignment grants and one active waiter per table. Both are in the saved applied history. Do not rerun them. |

### Feature evidence and acceptance work

Module references point into [backend/src](../../backend/src/). The relevant DTOs, services and tests sit alongside each controller. Paths use the `/api/v1` prefix. The [six-role matrices](roms-phase1-permission-migration-review.md) contain the complete code lists for all roles.

#### 1B · Single restaurant

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Active schema, queries and migration continuity | COMPLETE | [Removal migration](../../backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/migration.sql) removes both dependencies. No branch or restaurant key appears in current business source or Prisma models. Runtime lines 202–203 checked the live public catalog for obsolete tables and columns. Preflight lines 86–99 checked history. No branch permission, route or frontend selector is required. Retain these assertions. |

#### 2 · Authorization

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Authentication, current-role resolution and all-of enforcement | COMPLETE | [Auth](../../backend/src/auth/) exposes login, refresh, logout and profile. Login and refresh DTOs, JWT strategy, RolesGuard and [PermissionGuard](../../backend/src/auth/guards/permission.guard.ts#L24) use active accounts, freshly loaded grants, current policy and every declared permission. Missing policy on a permission-protected route fails closed. Auth/guard tests and runtime lines 205–266 cover refresh contention and denials. Preserve. |
| Stored role matrix and the four positive paths | BLOCKED | Role, Permission and RolePermission have a composite mapping key. Saved counts below match the current policy projection. The grant and eligibility check rejects stale ADMIN restaurant rights. The four positive actions cannot pass until deployment. Verify role denials and authorized operations with real grants after approval. |
| Manager reporting and AI access | COMPLETE | All 16 analytics routes retain MANAGER and ANALYTICS_VIEW or REPORT_VIEW. These grants survive the proposal. Controller tests, the GET matrix and W29–51 cover access and existing actions. Keep the current clients. Financial accuracy is assessed in 7. |

| Role | Saved | Effective | Proposed | Delta |
|---|---:|---:|---:|---|
| ADMIN | 40 | 3 | 3 | Remove 37 stale entries. Keep ADMIN_USER_MANAGE, ROLE_MANAGE, PERMISSION_MANAGE. |
| MANAGER | 36 | 34 | 36 | Remove BILL_CREATE and PAYMENT_PROCESS. Add REFUND_APPROVE and PAYMENT_VERIFY_TRANSFER. Preserve all 34 effective grants. |
| CASHIER | 13 | 13 | 14 | Add REFUND_EXECUTE only. |
| WAITER | 13 | 13 | 13 | None |
| CHEF | 11 | 11 | 11 | None |
| CUSTOMER | 6 | 6 | 7 | Add RESERVATION_CANCEL_OWN only. |
| **Total** | **119** | **80** | **84** | **50 codes, 39 removals, four additions.** |

#### 3 · Menu and availability

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Category maintenance, public visibility and availability | COMPLETE | [Catalog](../../backend/src/modules/catalog/) lines 49–118 and 207–239 in the service filter inactive categories and unavailable items, check references and limit the public projection. GET catalog categories, items and detail are public. MANAGER has MENU_MANAGE. MANAGER and CHEF have MENU_AVAILABILITY_MANAGE. Six tests and W54–63, 143–144, 239–245 cover validation, hiding and restoration. Preserve these paths. |
| Dish, price and recipe editing | PARTIAL | POST/PATCH `catalog/manage/menu-items` and item detail use Create/UpdateMenuItemDto and RecipeInputDto. Manager edits write transformed values. The new input checks below accepted false and blank prices as zero. Reject invalid types before conversion and test price, cost and ingredient quantities without excluding legitimate numeric zero where allowed. |
| Consistent orderability | PARTIAL | Public catalog and [order creation](../../backend/src/modules/operations/operations.service.ts#L603) require availability and an active category. [Reservation pricing](../../backend/src/modules/workflows/workflows.service.ts#L174) filters only item availability. Apply the same eligibility check and test a hidden category in all three paths. |

#### 4 · Dining operations

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Table and session lifecycle | COMPLETE | [OperationsService](../../backend/src/modules/operations/operations.service.ts#L81) scopes Table and DiningSession reads, locks session opening, rejects active-table conflicts and checks the observed cleaning timestamp. TABLE_VIEW, SESSION_VIEW, SESSION_MANAGE and TABLE_STATUS_UPDATE govern `operations/tables` and `operations/sessions`. W115–133, 222–236 and 324–326 cover active state, cleanup, stale replay and reuse. Preserve. |
| Assigned service and history | COMPLETE | MANAGER-only assignment list/create/reassign/end use WAITER_ASSIGNMENT_VIEW and WAITER_ASSIGNMENT_MANAGE, operation ID, roster version, active ID and transactional audit. [Issue A SQL](../../backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql) enforces uniqueness where ended_at is null. W117–124, 164–192, 347–361 and 381–383 prove replay, handoff, revocation, conflict and termination. No repeat migration or optional coverage changes. |
| QR, shared sessions and individual order ownership | COMPLETE | [QR service](../../backend/src/modules/operations/qr.service.ts), rate guard and [customer order path](../../backend/src/modules/operations/operations.service.ts#L481) require authenticated CUSTOMER, ORDER_CREATE_CUSTOMER, valid persistent token, occupied table and one matching open session before its conditional lock. ORDER_VIEW filters individual ownership. ORDER_CANCEL_OWN locks against preparation. W134–163, 386–390 and the QR and concurrency suites cover mismatch, per-process user/IP limits and shared-session isolation. Preserve. |
| Order entry and pricing | PARTIAL | ORDER_CREATE for MANAGER or assigned WAITER and the customer route share OrderItemInputDto. The DTO accepted true as quantity 1. Validate both entry points before Order and OrderItem writes, retain server prices and reject empty, duplicate or hidden lines. |
| Waiter call for payment | NOT_IMPLEMENTED | The controller inventory has no assigned waiter call-for-payment action. CASHIER billing moves the session to PAYING. Complete the approved handoff within existing operations, preserving cashier-only billing and rejecting stale or unassigned callers. |

#### 5 · Kitchen and reservations

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Queue, preparation, serving and parent state | COMPLETE | [WorkflowsService](../../backend/src/modules/workflows/workflows.service.ts#L46) permits CHEF and MANAGER through KITCHEN_VIEW and KITCHEN_MANAGE. GET kitchen/queue and PATCH kitchen/order-items/:id/status enforce PENDING → COOKING → READY under the parent lock. Only an assigned WAITER with ORDER_SERVE can serve a whole READY line. W157–163, 193–202 and 255–260 plus serving and preparation tests cover skipped states, races, one audit and final-line advancement. Preserve. |
| Chef prioritization | NOT_IMPLEMENTED | Queue sorts by creation time. No priority operation exists. Complete the approved kitchen prioritization behavior within the queue. The DTO's rejectionReason does not enable rejection. Retain the present transition restrictions where no rejection rule is authorized. |
| Availability, creation and staff confirmation | PARTIAL | Public availability checks capacity and exact-time conflicts and labels the answer provisional. CUSTOMER creation and RESERVATION_VIEW scope records to owner, assigned WAITER or MANAGER. MANAGER confirmation uses RESERVATION_MANAGE with one audited winner. W104–113, 248–249 and workflow tests support those paths. Fix party-size coercion and inactive-category preorders. Test both roles and stale confirmation. No new booking-duration rule. |
| Confirmed booking to session | PARTIAL | [Booking creation and confirmation](../../backend/src/modules/workflows/workflows.service.ts#L189) leave tableId empty. [Session opening](../../backend/src/modules/operations/operations.service.ts#L155) requires a confirmed booking already linked to that table. No current API assigns it. The unit case starts with a preallocated record. Complete the existing staff handoff and prove one booking cannot start multiple sessions. Do not expand waiter rights. |
| Owner cancellation | BLOCKED | PATCH reservations/:id/cancel checks authentication, CUSTOMER, ownership, pending and unallocated state, absence of a session and the inclusive five-hour boundary in Asia/Ho_Chi_Minh. [Unit cases](../../backend/src/modules/workflows/tests/workflows.service.spec.ts#L150) cover cutoff, retry and ownership. W106 was denied. After RESERVATION_CANCEL_OWN, verify success, foreign denial, one millisecond inside the cutoff, confirmation race and audited replay. |
| Preorder requirement calculation | COMPLETE | Server prices preorders and records lines and the requirement in creation history. No food or ≤ VND 300,000 requires zero. Above that threshold requires exactly 50%. Workflow unit cases and W364–366 cover the boundary and an unpaid requirement. Keep payment proof separate. |
| Collected-deposit refund | BLOCKED | Payment requires Bill, which requires DiningSession. There is no pre-session receipt FK. [Isolated assessment](../../backend/src/modules/finance/reservation-deposit-evidence.ts) has no production caller. After separate approval, link actual receipts, flag unlinked PAID and conflicting evidence for review, and create one pending RefundRequest per proven capture. Apply **100% with zero fee**, MANAGER decision then separate CASHIER execution. No collection means no refund. Preserve cancellation, original receipt and audit independently. No inferred links or fabricated history. |

#### 6 · Inventory

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Item and movement reads | COMPLETE | [InventoryController](../../backend/src/modules/inventory/inventory.controller.ts#L26) exposes items, detail and low-stock reads to MANAGER and CHEF with INVENTORY_VIEW. MANAGER has INVENTORY_MANAGE for movements and writes. The allowed GET matrix and W64–72 cover item and movement access. Keep the threshold comparison and read boundaries. |
| Receipt and adjustment input | PARTIAL | [Inventory DTOs](../../backend/src/modules/inventory/dto/inventory.dto.ts#L17) validate scale, ranges and uniqueness after conversion. Booleans and blank values reached numeric fields. Two unit cases and W67–71 cover duplicate lines and negative resulting stock. Reject malformed quantities and prices before conversion and assert no writes on validation failure. |
| Receipt details, balance and audit atomicity | IMPLEMENTED_NOT_VERIFIED | [InventoryService](../../backend/src/modules/inventory/inventory.service.ts#L79) creates StockReceipt, nested StockReceiptDetail, InventoryItem increments, StockMovement with balanceAfter and audit in a serializable transaction. POST receipts and adjustments succeeded. W73–82 rolls back a separate direct quantity/audit update. It never fails the receipt path itself. Check multi-line extensions and stored total versus audit precision, per-line movements, balance and actor. Fail a later line and prove all related records roll back. |

#### 7 · Billing, payments and refunds

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Bill creation, partial cash, change and final payment | IMPLEMENTED_NOT_VERIFIED | [FinanceService](../../backend/src/modules/finance/finance.service.ts#L184) uses CASHIER BILL_CREATE and PAYMENT_PROCESS, served-line checks, bill locks and decimal collections. W193–210 tested one bill, partial tender, final contention and change. Exercise the extracted receipt code in the next isolated run, including a failed audit. |
| Partial collection and refund-request retries | PARTIAL | The direct service check below found duplicate effects with capacity left. CASHIER REFUND_REQUEST uses payment-level locks and a capacity aggregate. Those cannot identify a retried request. Add stable operation identity and verify one effect per intent after lost responses and concurrent submissions. Preserve legitimate equal amounts from distinct intents. Do not deduplicate by amount, actor or time. |
| Direct split and discounts | COMPLETE | [Bill adjustments](../../backend/src/modules/finance/bill-adjustments.service.ts), ManagerService promotions and the adjustment DTOs preserve original/child history, allocate exact shares and allow authorized codes. CASHIER requests and applies a special discount after separate MANAGER review with BILL_VIEW and PROMOTION_MANAGE. W285–325 and 16 adjustment tests cover rejection, contention, binding, totals and sibling close. Preserve direct splits without a new approval. |
| History and receipt data | COMPLETE | BILL_VIEW permits MANAGER oversight and scoped CASHIER detail. W268–276, 295–300 and 312–315 check separation, history and split links. Split children have amounts without invented line attribution. Preserve receipt data. No new physical printing or UI work in this audit. |
| Bank verification | BLOCKED | CASHIER can submit a pending transfer. W367–380 confirmed no bill credit and denial for every role. MANAGER-only [verification](../../backend/src/modules/finance/finance.service.ts#L506) requires independent matching official evidence. After PAYMENT_VERIFY_TRANSFER, verify matching receiving account, amount and VND credit from official bank history or a statement. Only definitive bank failure, rejection or reversal can fail a transfer. Missing or ambiguous evidence stays pending. Deny self-verification, screenshots alone and replayed credit. |
| Refund review and execution | BLOCKED | W264–279 proves a request and open-request block. Decision and execution have unit coverage. After REFUND_APPROVE and REFUND_EXECUTE, prove a distinct MANAGER can approve or reject and only CASHIER can separately record actual approved execution once with a reference and audit. Preserve requester-scoped history. No ADMIN finance or automatic payout. |
| Refund Policy A and closure | IMPLEMENTED_NOT_VERIFIED | [Receipt evidence](../../backend/src/modules/finance/payment-evidence.ts) and [closure](../../backend/src/modules/finance/finance.service.ts#L420) compare captured amounts less change and proven completed returns to adjusted final amounts. Pending and approved requests block. Rejected requests have no financial effect. Executed and legacy rows alone do not veto. REFUNDED needs coherent coverage. W213–236 and 43 closure cases cover unknown evidence, legacy shortfall, recollection and replay. Verify covered and outstanding REFUNDED, conflicting histories and executed-return cases on the current build. Failure must leave bill, session and table unchanged. Successful BILL_CLOSE closes once and leaves CLEANING. |
| Revenue and refund consistency | PARTIAL | [Revenue analytics](../../backend/src/modules/analytics/revenue-analytics.service.ts#L300) queries legacy Refund rows independently at lines 314, 459, 677, 798 and 1049. Execution updates RefundRequest only. Bill-level net evidence can diverge from report totals. Test a completed request without a legacy row across detail and period reports. Include proven returns once, surface ambiguous overlaps and keep existing reporting periods. No synchronized ledger or synthetic legacy rows. |

#### 8 · Attendance and shifts

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Scheduling and roster | COMPLETE | [AttendanceService](../../backend/src/modules/attendance/attendance.service.ts#L28) reads Shift, scopes ShiftAssignment by actor, validates active staff and rejects duplicates. SHIFT_VIEW applies to restaurant staff. MANAGER has SHIFT_MANAGE and STAFF_VIEW. W85–89 and 328–340 prove scheduling and roster exclusions. Keep the existing-shift contract. |
| Attendance, exceptions, concurrency and checkout | COMPLETE | [Policy](../../backend/src/modules/attendance/attendance-policy.ts), attendance records and service apply employee → assignment → attendance locks, ATTENDANCE_SELF, actual time, 30 minutes early inclusive, late arrival without inferred status, overnight windows and checkout after shift end. Exceptions default off and require both development/test and explicit enablement. W90–103, 328–338 and 41 unit cases cover one concurrent winner, foreign denial, checkout sequence, no unrelated shift, markers and production denial. Preserve. |
| Corrections and existing leave review | COMPLETE | MANAGER ATTENDANCE_VIEW and ATTENDANCE_CORRECT protect records and audited reasoned correction. [ManagerService](../../backend/src/modules/workflows/manager.service.ts#L25) checks LEAVE_APPROVE, another employee and a pending request. W95–97, 333 and 339–343 verify correction history, leave decision and stale denial. Preserve. |

**Batch 8 scope boundary.** Shift-template editing and employee leave submission are each NOT_IMPLEMENTED. W85 and W341 insert the shift and leave request directly. The earlier employee review included both gaps. The recovered attendance checklist and the approved Manager leave responsibility cover scheduling and decisions on existing requests. No new workflow or grant is assumed.

#### 9 · Administration

| Feature | Status | Evidence and remaining work |
|---|---|---|
| Existing users, role assignment, lists and audit | COMPLETE | [AdminController](../../backend/src/modules/admin/admin.controller.ts) exposes eight routes. ADMIN_USER_MANAGE protects paginated and filtered safe account projections, activation and audit metadata. ROLE_MANAGE covers roles and reassignment. PERMISSION_MANAGE covers definitions and replacement. W16–27 and 344–345 plus 40 Admin tests cover validation, last active Admin, invalid role, self-elevation denial, audit and actor reread after the transaction advisory lock. Preserve the `$executeRaw` fix. |
| Admin QR security | COMPLETE | POST admin/tables/:id/qr/rotate requires ADMIN and ADMIN_USER_MANAGE. [Token generation](../../backend/src/modules/operations/qr-token.ts) uses 32 random bytes and preserves tokens on upsert. Rotation and audit share one transaction and a total of three attempts. QR tests and W133–141 verify retry limits, redaction, no-store and invalidation. No rotation required here. |
| Role editor boundaries | PARTIAL | [AdminService](../../backend/src/modules/admin/admin.service.ts#L98) validates known codes and protects system rights but relies on [permission policy](../../backend/src/auth/permission-policy.ts) for role eligibility. The offline check below found management codes eligible for CUSTOMER. Enforce the approved separation in the shared policy and editor, test excluded roles and preserve authorized Manager rights. No such grant exists in either reviewed matrix. |
| Positive permission replacement | IMPLEMENTED_NOT_VERIFIED | PATCH admin/roles/:id/permissions has mock success coverage. W26–27 uses only rejected cases. Prove one valid atomic replacement, actor recheck, audit, rollback and immediate guard effect in an authorized disposable environment. Never edit persisted role mappings to force an unrelated test through. |

[Existing-account scope](../roms-phase1-batch9-acceptance.md) excludes general user, role and permission creation. Customer self-registration and general configuration APIs are **NOT_IMPLEMENTED** in this controller inventory. No additional creation or configuration workflow is assumed in these nine acceptance checks.

### New checks that changed the assessment

1. **DTO conversion.** Used `node -` in backend with the source-matched scratch DTO classes and [the application's ValidationPipe options](../../backend/src/main.ts#L24), without starting Nest. Six of nine checks accepted malformed numeric inputs. CreateMenuItemDto price `false` and UpdateMenuItemDto price `""` became 0. CreateStaffOrderDto quantity `true` and CreateReservationDto partySize `true` became 1. A receipt line with quantity `true` and unitPrice `""` became 1 and 0. StockAdjustmentDto quantityDelta `true` became 1. Controls rejected string availability, boolean preorder quantity and zero adjustment with HTTP validation status 400. No persistence was attempted.
2. **Repeat intent.** Used `node --import tsx --input-type=module` with caching disabled, current FinanceService and in-memory doubles only. Two identical cash requests of 25 against 100 produced two records totaling 50. Two identical requests of 5 against the same 25 payment produced two pending records. Four audit calls resulted. This demonstrates missing retry identity while capacity remains. It does not demonstrate duplicate payout or real database activity.
3. **Future grants.** The same offline call to permissionAllowedForRole returned true for CUSTOMER with MENU_MANAGE, INVENTORY_MANAGE and SHIFT_MANAGE. It rejected ORDER_SERVE, BILL_CLOSE and REFUND_APPROVE. The corresponding management routes rely on permissions without an independent Manager-only role check. This is a potential future editor mistake. No unauthorized current access was observed.

### Frontend dependency boundary

The existing [Manager screens](../../frontend/src/screens/manager/) use local data for menu, tables, orders, reservations, inventory, staff and finance. The [API clients](../../frontend/src/api/) support authentication, revenue and profitability. The existing auth prompt still mentions ADMIN for analytics, though the server requires MANAGER. Preserve the 58 frontend files and 413 read-only reference files. These dependencies do not prove live operational integration or require UI work for this audit.

## C. Cross-batch dependencies

- **Authorization comes first.** Batch 2 controls access across all nine batches. Batch 9 can replace grants, so its checks must preserve that policy. The current [preflight](../../backend/test/phase1/preflight.mjs#L91) expects 12 migrations and 119 grants. Runtime lines 172–201 and W106, 372–380 assume the old eligibility. Add an explicit post-deployment expectation before the next authorized live run. Keep the original identity, checksum, negative and cleanup assertions.
- **Service lifecycle.** Batch 3 determines which items Batches 4 and 5 may accept. Booking assignment feeds session opening. Served lines feed 7, then closure allows 4 to clean and reuse the table. The assignment and kitchen locking conventions are already verified.
- **Finance.** Grant review and receipt ownership are separate. The permission SQL requires exactly 12 finished migrations. Apply it first only if approved. Any intervening migration invalidates that precondition and requires renewed review. Deposit work needs trustworthy payment ownership before 5 can initiate a request through 7. Ordinary bill corrections and offline tests can proceed independently.
- **Independent work.** Batch 6 shares numeric validation concerns with 3–5. It has no deployment dependency on the financial proposals. Batches 1B and 8 need regression protection only.

## D. Prioritized remaining work

**This is a proposed sequence. Implementation waits for owner review.**

| Priority | Work that can proceed after plan approval | Completion evidence |
|---|---|---|
| P0 · Protect permissions and money | Test and correct the three cross-role editor cases. Define stable retry identity for partial cash and refund requests in existing workflows. Reconcile executed requests with financial reports without copying refund history. | Rejected edits cause no grant or audit change. Retries have one effect and distinct legitimate intents succeed. Manager detail and period totals agree on controlled examples. |
| P1 · One validation and integrity pass | Correct numeric handling across 3–6, align preorder visibility, verify receipt precision and exercise rollback through the actual service. | Six bad payloads rejected before mutation, three rejection controls retained, legitimate values still work. Multi-line stock, cost and audit assertions pass. |
| P1 · Complete existing operational handoffs | Address waiter payment calls, kitchen priority and confirmed-booking allocation in the current modules. Retain the existing responsibility split and assignment history. | A new booking reaches exactly one valid session. Assigned service can signal payment without billing access. Queue ordering is testable and legal item transitions remain unchanged. |
| P1 · Prepare one targeted acceptance run | Update the isolated harness for explicitly known checkpoints and current sources. Keep all approval-dependent actions disabled until authorized. | A fresh build matches source. Preflight rejects wrong target or unexpected history. Tests distinguish missing grants from allowed business actions. |
| P2 · Gated acceptance | After the corresponding approvals, verify the four granted routes, Admin replacement in isolation, financial races and deposit workflow. Combine cases in one authorized run where compatible. | Record real HTTP results, before/after financial state, permission matrix, audit counts, concurrency outcomes and exact cleanup. Reuse unaffected evidence. |

## E. Approval gates

1. **Implementation plan.** The owner requested review of this plan before further changes. Source fixes and in-memory tests can proceed after that review without deploying either SQL artifact.
2. **Permission deployment.** [Reviewed SQL](20261218140000_phase1_role_permissions.sql), SHA-256 `4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366`, remains unapplied. Require explicit approval for the exact isolated target, all 39 removals and four additions. Independently verify current identity and history first. Keep applied migrations untouched.
3. **Reservation payment ownership.** Approval covers the [proposal](roms-phase1-reservation-payment-link-proposal.md), [example DDL](reservation-payment-link.example.sql) and isolated support only. Obtain separate approval for the actual schema, integration and deployment. If retry identity also needs a storage change, submit that actual delta for review before changing storage. Keep it out of the grant SQL.
4. **Live writes.** Use only the designated, identity-verified isolated environment and authorized data scope. The earlier tagged-fixture permission excludes persistent grant edits. Obtain separate permission for any successful editor test that changes real mappings, or use a disposable transactional test with no persistent change. No temporary grants to unlock other workflows.

The role split, five-hour boundary, 100% refund, zero fee, Refund Policy A and Issue A are settled. No further owner decision on those rules is requested.

## F. Measurable Phase 1 exit criteria

- [ ] All nine matrix rows meet the defined checks. No remaining required feature lacks implementation, verification or approval. Preserve the 1B catalog assertion, assignment index and Batch 8 attendance regression cases.
- [ ] All six real roles match the 50-code, 84-mapping target after approval with no duplicates or orphans. Reconcile all current routes and any approved changes. Show positive and negative evidence for the five previously unverified writes, including denial of self-approval, self-verification and ADMIN finance.
- [ ] Reject the six malformed inputs, retain the three controls, and prove stock receipt atomicity. Verify booking to session, QR ownership, handoff revocation, priority, serving, payment call, billing, cleaning and reuse on the final build.
- [ ] Confirm duplicate and concurrent financial requests do not double-record money. Verify pending, failed and verified transfers, discount decisions, split history, refund rejection, approval and execution, and successful or refused closure against actual net evidence. Check reports against completed returns.
- [ ] Show a successful owner cancellation exactly five hours ahead and refusal one millisecond later. Demonstrate zero refund without collection, a review flag for unlinked or inconsistent history, one full fee-free request per proven deposit capture and one separate approved execution. Preserve actor, timestamps and prior records.
- [ ] Retain passing current-source unit, type, schema and build evidence. Verify real transaction rollback, documented cleanup and unchanged unrelated fingerprints. Preserve the Manager frontend, generated artifacts, original Git changes and reference tree. No Phase 2 or 3 work is part of this exit.

**Audit boundary.** No application, frontend, test, schema, migration or configuration files changed. No database, container, seed, persistent write, migration execution, commit or push. Both review proposals remain separate and unapplied. Await owner approval of the prioritized plan.
