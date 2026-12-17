# ROMS · Phase 1 completion and evidence

**PARTIAL · Phase 1 is not ready to close.** Source supports the owner's latest decisions. The isolated database still has the post-Issue-A grants. Four approved actions lack an effective grant. Their successful HTTP paths and real database races require separately authorized deployment and acceptance. Phase 2 has not started.

## A. Workspace recovery

- `E:\DACN2` remained on `main` at `0de98322747111c55e77456704dbcbe19c7e963c`. No staged changes, branch change, reset, cleanup of user work, commit or push. The initial short status and full untracked listing were recorded before edits. The latter had 151 entries (24 modified, 18 deleted, 109 untracked). Final listing has 162 (28 modified, 18 deleted, 116 untracked). All initial status entries remain.
- Reviewed all 42 initial tracked diffs, including the generated Prisma edits, frontend relocation, authentication and seed edits. The full captured HEAD diff had SHA-256 `86bc30dd7472314991081ed2805ded7299df085618a429c9497234800d00e78d`. The final tracked diff has 46 paths and SHA-256 `17e3da9a081414175944df545a44d2e4f8d9bb0cccdc7c69de41435426bc6910`. The appendices distinguish pre-existing work from this continuation, including files already untracked at resumption.
- Recovered nine files. Eight source/test files differed from `roms-phase1-build-gFyTtJ` and matched `roms-phase1-build-SZOvwR`. The expanded HTTP scenarios in the ninth file were outside that build's source snapshot. The last identifiable interruption was after those scenarios were edited, without retained proof of the expanded run's completion. Its exact last executed instruction is unknown. Earlier 60, 28, 131 and 418 test results are historical only.
- Preserved the served-line checks, receipt validation, lock ordering, payment-link rereads, booking confirmation concurrency protections and waiter restrictions. The recovered work still assumed administrative financial actions, an unavailable REFUNDED path and undecided transfer/cancellation policy. The latest owner answers supersede those assumptions and the older settlement proposal. No new settlement authority, role, permission code, schema, migration, seed execution or frontend implementation.

**Recovered files**

- `backend/src/modules/finance/dto/finance.dto.ts`
- `backend/src/modules/finance/finance.service.ts`
- `backend/src/modules/finance/tests/closure.service.spec.ts`
- `backend/src/modules/finance/tests/finance.service.spec.ts`
- `backend/src/modules/operations/operations.service.ts`
- `backend/src/modules/operations/tests/operations.service.spec.ts`
- `backend/src/modules/workflows/tests/workflows.service.spec.ts`
- `backend/src/modules/workflows/workflows.service.ts`
- `backend/test/phase1/workflows.mjs`

## B. Issue A

`20261218130000_issue_a_manager_waiter_assignments` remains finished. Local and stored SHA-256 match `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc`. The historical run reported 242 live checks across 88 routes and 33 restored fingerprints. Independent preflight verified all 12 migration checksums, zero pending migrations, the active-only unique table index (ended_at IS NULL), no overlapping primary assignments, 50 permission codes, 119 grants and 36 MANAGER grants. The migration was neither recreated nor rerun. The current functional regression includes duplicate creates, atomic handoff, stale replays, manual termination, history, revocation and assigned serving.

## C. Six-role verification and deployment gap

Current requests need both an actual database grant and eligibility under the application policy. Effective profile permissions use the same filter. The Admin editor rejects forbidden combinations and retains the advisory lock through `$executeRaw`. Changes to seed definitions are source intent only. Running a seed is not a permission migration.

| Role | Stored | Effective now | Proposed | Verified responsibility and missing access |
|---|---:|---:|---:|---|
| ADMIN | 40 | 3 | 3 | Accounts, roles, permissions, QR security and metadata-only audit. Existing stale restaurant grants are denied. No general configuration API was added. |
| MANAGER | 36 | 34 | 36 | Restaurant supervision, staff, shifts, leave decisions, menu, prices, inventory, assignments, reports, analytics, promotions, bills and special discount decisions. Refund decisions and transfer verification still lack grants. |
| CASHIER | 13 | 13 | 14 | Billing, payments, history, receipt data, direct split, discounts and refund requests. Execution after MANAGER approval lacks its grant. |
| WAITER | 13 | 13 | 13 | Current primary assignment gates tables, sessions, orders and serving. No assignment management. |
| CHEF | 11 | 11 | 11 | Kitchen queue, preparation through READY, menu availability and limited inventory reads. No finance or system administration. |
| CUSTOMER | 6 | 6 | 7 | Public menu, authenticated QR, owned orders and reservations. Customer cancellation lacks its grant. |
| Total | 119 | 80 | 84 | Same six roles and 50 codes. |

**Exact proposed delta for later review** Remove only the following 37 stale ADMIN mappings from the verified inventory, leaving ADMIN_USER_MANAGE, ROLE_MANAGE and PERMISSION_MANAGE.

`ANALYTICS_VIEW`, `ATTENDANCE_CHECKIN`, `ATTENDANCE_CORRECT`, `ATTENDANCE_SELF`, `ATTENDANCE_VIEW`, `BILL_CREATE`, `BILL_VIEW`, `INVENTORY_MANAGE`, `INVENTORY_VIEW`, `KITCHEN_MANAGE`, `KITCHEN_VIEW`, `LEAVE_APPROVE`, `LEAVE_REQUEST`, `MENU_AVAILABILITY_MANAGE`, `MENU_MANAGE`, `MENU_VIEW`, `ORDER_CANCEL`, `ORDER_CREATE`, `ORDER_VIEW`, `PAYMENT_PROCESS`, `PROMOTION_MANAGE`, `RECIPE_MANAGE`, `REFUND_APPROVE`, `REFUND_EXECUTE`, `REFUND_PROCESS`, `REPORT_VIEW`, `RESERVATION_MANAGE`, `RESERVATION_VIEW`, `SESSION_MANAGE`, `SESSION_VIEW`, `SHIFT_MANAGE`, `SHIFT_VIEW`, `STAFF_MANAGE`, `STAFF_VIEW`, `TABLE_MANAGE`, `TABLE_STATUS_UPDATE`, `TABLE_VIEW`.

Remove MANAGER BILL_CREATE and PAYMENT_PROCESS. Add MANAGER REFUND_APPROVE and PAYMENT_VERIFY_TRANSFER, CASHIER REFUND_EXECUTE and CUSTOMER RESERVATION_CANCEL_OWN. This removes 39 mappings and adds four. No grant was temporarily enabled. No deployable migration was generated. Review exact SQL and impact separately before any deployment. Positive tests must use real approved grants. Keep the current application restrictions during any recovery so obsolete grants cannot restore operational ADMIN access.

## D. Finance and Issue B

- MANAGER can list all bills without the old 200-row cap, inspect payments by status, both refund histories, requests and decisions, adjustments, actor/timestamp history and reconciliation. Single-bill detail reads use a repeatable snapshot. CASHIER receives the operational payment projection, receipt data and own discount status. A split child has amounts and a parent link without invented line allocation. No browser printing or printer transport was implemented. The uncapped list may need pagination for large datasets.
- CASHIER can split one unpaid original before tendering. Net shares and the explicit shares of any existing discount must each conserve the original amounts. A serializable transaction locks the session and bill, voids the retained parent, creates children and records links in both directions. No approval or new table. No recursive splits. Closure locks the table, session, orders, bills and all session payments, checks the split audit, original, sibling amounts, served subtotal, refunds and every paid child. The first child by ID is the stable session closure key. Every sibling replays that same result.
- The existing promotion ID and code paths validate active dates, minimum, cap and discount type. CASHIER may use an authorized code directly. Special discounts use the existing BILL_CREATE and PROMOTION_MANAGE plus BILL_VIEW for Manager review. Immutable request, decision and application events retain bill, actors, timestamps, reason and amount. The locked bill row advances even on a decision. A changed actor role cannot permit self-approval. Cross-bill use, amount substitution, duplicate application, stacking and payment with an unresolved request are rejected. The supported lifecycle requires a positive remaining charge. Full write-offs would need a defined zero-value close path.
- CASHIER requests a refund. MANAGER approves or rejects, with a separate audit and no execution. CASHIER then records actual execution with the existing execution reference, conditional APPROVED-to-EXECUTED transition and audit. The recorded MANAGER decision is required. Older ADMIN decisions cannot be treated as MANAGER approval. No new payout integration or automatic payment-status rewrite. Existing approved records without that proof and potential overlaps with legacy returns require review. The old ADMIN routes were retired.
- Reconciliation now uses actual collections. For each successful or refunded tender, deduct cash change and documented completed refunds. Count executed request amounts with execution evidence and legacy completed returns once. Failed payments add nothing. Pending transfers reserve capacity without credit. Compare the decimal net amount to the final adjusted bill. A refunded tender without an amount, payments with overlapping legacy and executed histories and no shared identity, invalid evidence or amounts outside captured capacity produce unavailable balances and block closure. No inferred settlement or second ledger.
- Pending and approved refund requests retain their distinct 409 closure errors. Rejected requests never reduce credit. Completed histories do not veto closure by existence. Documented shortfalls return 409 BILL_OUTSTANDING_BALANCE, inconsistent histories return 409 BILL_PAYMENT_HISTORY_INCONSISTENT. A demonstrably covered REFUNDED case can close. A positive proven balance may be collected in a paying session. A closed session is never reopened automatically. Historical analytics retain their prior aggregation sources. Check those totals separately against bill-level net collections before presenting a unified net refund metric.

## E. Issue C · Bank transfers

The owner designated MANAGER. CASHIER submits amount, transaction code and receiving account identifier. The audit stores digests for the destination and transaction, plus amount and the restaurant's VND currency. MANAGER manually attests official bank history or a bank statement. The application compares the receipt, original submission, amount, currency, destination and transaction. It requires an evidence reference and a distinct person. No authenticated bank API exists here. A screenshot, timeout or missing match cannot credit or fail the payment.

Only CREDITED maps to SUCCESS. Only a matched definitive FAILED, REJECTED or REVERSED outcome maps to FAILED. Missing or ambiguous evidence keeps PENDING. Invalid DTOs can return 400 without mutation. The conditional transition, bill update and evidence audit share a transaction. No bank evidence was fabricated in the live test. The system cannot authenticate a human's statement or independently prove control of the account. Historic transfers without matching evidence require review. Later reversals of already finalized payments are outside this pending-transfer endpoint. Positive HTTP verification needs PAYMENT_VERIFY_TRANSFER.

## F. Issue D · Reservations

The new customer-only PATCH cancellation scopes the lock and conditional update to the authenticated owner and returns the same 404 for foreign and absent IDs. It uses the existing pending, unallocated, unlinked lifecycle boundary. Confirmed bookings remain with staff. Completed bookings are ineligible. The staff confirmation operation remains separate. A proven previous cancellation by the owner can replay safely. The audit retains actor, reservation, timestamp and recorded deposit fields.

Offset-free times use Asia/Ho_Chi_Minh (UTC+07). Explicit offsets represent instants. The cutoff is inclusive at five elapsed hours and is checked after locking on each attempt. Existing reservation timestamps are preserved. Deposit existence, including PAID or REFUNDED history, does not by itself disqualify a booking. Cancellation only changes reservation status. No receipt, refund, forfeiture, release or table change follows.

Optional food pre-order lines on creation are priced from available menu records and retained with the reservation creation audit. No food or totals up to and including VND 300,000 require zero deposit. Above that threshold the requirement is exactly half. An unrepresentable exact half is rejected instead of silently rounded. The existing deposit amount represents the requirement at creation and status stays pending. A required amount does not establish receipt. There is no dedicated reservation-to-payment or pre-order relation in this schema. Dining-session bills do not identify deposit payments. Prior deposits can only be reported as recorded, without inferring settlement. This does not block an otherwise eligible cancellation. No deposit payment, kitchen fulfillment, automatic refund or forfeiture workflow was added.

## G. Manager frontend and AI

All 58 existing frontend files outside dependencies and Next output retained their initial hashes. The [complete feature inventory and route matrix](roms-phase2-web-handoff.md) covers 17 navigation entries, seven operational screens, eight intelligence screens, profile and logout. Revenue analytics and dish profitability already call live analytics clients. Overview, revenue forecast, demand forecast, inventory optimization, anomalies and recommendations still use local presentation data despite related APIs. Preserve the existing cards and interactions, including unsupported PO dispatch, raw-log drilldowns and rule actions. No frontend or read-only reference content was edited.

## H. Verification

Commands ran from `backend` unless a different working directory is shown. Counts overlap. Only the last run for the current files is acceptance evidence.

| Command | Final result | Exit |
|---|---|---:|
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/finance src/modules/operations src/modules/workflows src/auth src/modules/admin src/prisma` | 346 passed in 16 files | 0 |
| `pnpm exec vitest run --no-cache --configLoader runner` | 479 passed in 30 files | 0 |
| `pnpm exec tsc --noEmit --incremental false` | Backend no emit | 0 |
| `node test/phase1/build.mjs` | Prisma 7.10.1 validation and scratch generation, source equality check and Nest build. 354 compiled files in roms-phase1-build-gXHfKm | 0 |
| `node test/phase1/runtime.mjs roms-phase1-build-gXHfKm --isolated-fixtures` | 309 checks, 102 controller routes, 929 HTTP requests | 0 |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` from frontend | Installed TypeScript, independent of Next's type-skip setting | 0 |
| `node E:\DACN2\frontend\node_modules\next\dist\bin\next build --webpack --debug` from build/roms-phase1-web-kgyf5o | Isolated Next 16.4.6 production build, three static pages generated | 0 |

**Build isolation.** The backend script copies source, schema and build manifests to a new ignored directory. It invokes Prisma validate and generate with `--schema prisma/schema.prisma` there and compiles using the local Nest CLI. Freshly generated client files were not byte-identical as a set. The script therefore recopied the existing 40 client files into the scratch tree and verified complete source equality before compilation. The live harness independently verified the build inputs. No use of stale backend/dist for acceptance. The frontend scratch build copied app, components, src, lib, public, App.tsx and build configuration, linked installed dependencies, disabled telemetry and omitted local environment files.

**Earlier failures and limits.** The frontend pnpm shim could not launch its configured version. Direct installed TypeScript passed. A build inside node_modules failed and a temporary copy on C: hit cross-drive webpack resolution. The fresh E: copy passed. The first fixture harness stopped before writes because it required write mode even for a read-only identity transaction's COMMIT. The revised guard accepts that read-only commit and independently checks writes. A new reservation test initially imported Decimal from enums, failing typecheck and 15 tests. Importing the generated client fixed it. Earlier 293 and 302 check runs preceded the last policy edits. Neither is counted toward final coverage.

### Database proof

- Only `roms_phase2b_pg16_20261215_131643_38b348` at `127.0.0.1:55432`, ID `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`, volume `roms_phase2b_data_20261215_131643_38b348`. PostgreSQL 16.15, cluster `roms_isolated_20261215_131643_38b348`, internal `172.21.0.2:5432`, system identifier `7719519442926030882`, database `roms_phase2b_test_20261215_131643_38b348`, OID 16389, non-superuser `roms_test_app_20261215_131643_38b348`.
- `prisma7.config.ts` and main load dotenv. A string value of false can enable override. The old isolated deployment config uses PINNED_URL. Neither launcher ran. Build subprocesses inherited a limited environment with no database URL. The HTTP harness cleared database and dotenv overrides, used protected local isolated credentials, bootstrapped AppModule directly on loopback and verified the Prisma adapter's real transaction identity. No Prisma migration subprocess ran.
- Final run `p1-7371f5b9-6a8` used 515 Docker and same-connection identity checks including transaction commits. Checks cover environment URL, driver endpoint, actual ID, volume, binding, server identity, role and database. Preflight inspected migration checksums and parsed SQL without binding or executing migration statements. No access to roms_proj_db or roms_phase2_restore_20261215_194105. No durable role edits, temporary grants or migration changes.
- Run-tagged data and exact-ID cleanup only. Full preflight objects matched after cleanup, with **33/33 table fingerprints identical**, zero residual tagged users and zero other clients. Relative to the older pre-Issue-A report, only role_permissions and _prisma_migrations differ, as expected. The isolated container was returned to stopped with its volume attached.
- The role matrix verified 95 anonymous denials, 420 excluded role-route pairs and 111 eligible GET pairs. 97 of 102 routes saw a 2xx. Customer cancellation, transfer verification, refund decision and execution had no eligible grant. The role permission editor was intentionally tested only with non-mutating cases. Each route's current eligibility is in the handoff.
- Concurrent writes showed one winner for a bill, final payment, refund capacity, split, discount request, decision and application. Competing claim requests returned 201 and 409. Competing sibling closure requests returned one consistent result and one closure audit. A legacy refund exposed a one-unit shortfall against a 200-unit bill, blocked closure, then allowed collection of the remainder once. A REFUNDED record without a completed amount left state unchanged. Separate unit fixtures cover both covered and underpaid REFUNDED tenders. Pending transfers reserve capacity. All six roles failed the live verification guard. Pre-order pricing was tested without recording a deposit payment.

### Preservation

The original 321 normal compiled outputs, 40 generated client files, all six files in the ignored preparation directory including its three preparation artifacts, 413 reference files and 58 frontend files outside dependency/build caches match their respective resumption SHA-256 hashes. All pre-existing migrations, schema and environment files also match. The only seed changes were source mappings and role/permission wording. New build copies are isolated from the regular outputs. Git reports existing line-ending warnings on Windows. The original deletions and moved frontend files were left in place.

## I. Phase 1 exit decision

| # | Area | Result | Evidence or remaining limit |
|---|---|---|---|
| 1 | Single restaurant | PASS | Schema and live check for obsolete restaurant or branch tables and columns. |
| 2 | Six-role permissions | PARTIAL | Runtime denials and source rules verified. Stored grants still need the delta in C. |
| 3 | Menu and categories | PASS | Manager category, dish, details and list operations. |
| 4 | Menu availability | PASS | Manager and Chef availability, public hiding and invalid input checks. |
| 5 | Tables and sessions | PASS | Open, pay, close, clean, stale version, replay and reuse. |
| 6 | Customer QR ordering | PASS | Authenticated resolution, mismatched session, rate limiting, individual ownership and rotation. |
| 7 | Waiter assignment and serving | PASS | Active unique index, handoff and revocation, line serving and parent advancement. |
| 8 | Kitchen workflow | PARTIAL | Existing queue and cooking-to-ready flow verified. No explicit priority or rejection operation in the current controller/service. |
| 9 | Cashier billing and payments | PARTIAL | Cash, change, balances and pending transfers verified. Successful verification and definitive failure still require the Manager grant. Receipt data only. |
| 10 | Bill splitting and history | PASS | Direct cashier split, amounts, links, duplicate contention, sibling closure and replay verified. |
| 11 | Special discounts | PASS | Fixed and percentage requests, rejection, approval, actor guard, original-bill binding, immutable terms and replay protections. |
| 12 | Refund requests and approvals | PARTIAL | Live request and capacity race verified. Decision and execution are unit-tested but their positive live routes are blocked. |
| 13 | Financial visibility and consistency | PARTIAL | Bill histories, net collection and ordinary closure verified. Positive end-to-end transfer and executed-refund reconciliation need live grants. Historic ambiguous rows require review. |
| 14 | Inventory operations | PASS | Item reads, receipts, movements, adjustment, invalid stock and rollback tested. |
| 15 | Employees, shifts and attendance | PARTIAL | Roster, assignments, check-in, check-out, correction and leave review verified. No employee leave submission or full shift definition editor. |
| 16 | Reservations | PARTIAL | Availability, ownership, confirmation, pre-order pricing and cancellation rules tested. Live cancellation awaits its grant. Deposit receipt linkage is unavailable. |
| 17 | Security, audit and authorization | PARTIAL | Role denials, audit minimization and lifecycle history verified. No successful live grant mutation test. Four grants and system configuration coverage remain. |
| 18 | Manager web and AI preservation | PASS | Byte-identical source and assets, inventory, typecheck and production build. No visual or browser-flow acceptance claimed. |

**Exit gate.** Four actions are BLOCKED in the current database even though the business choices are resolved. Review and authorize the exact permission migration separately, then verify real Manager refund decisions, Cashier execution, Manager bank review and Customer cancellation. Repeat ownership, competing writes, rollback, audit and cleanup checks using authorized isolated data. Confirm remaining product gaps explicitly before closing. Deposit refund or forfeiture is a separate decision unrelated to eligibility. No Phase 2 implementation has begun.

## J. Web integration handoff

See the [Phase 2 handoff](roms-phase2-web-handoff.md) for screens, components, navigation, account behavior, role boundaries, client contracts, backend methods, unsupported interactions and recommended sequence.

## Evidence appendix

### Complete Git inventory at recovery

`git --no-optional-locks status --short --untracked-files=all`. All these entries persist at final verification.

```text
 M backend/.env.example
 M backend/prisma/schema.prisma
 M backend/src/app.module.ts
 M backend/src/auth/auth.module.ts
 M backend/src/auth/auth.service.ts
 M backend/src/auth/tests/auth.service.spec.ts
 M backend/src/generated/prisma/browser.ts
 M backend/src/generated/prisma/client.ts
 M backend/src/generated/prisma/commonInputTypes.ts
 M backend/src/generated/prisma/enums.ts
 M backend/src/generated/prisma/internal/class.ts
 M backend/src/generated/prisma/internal/prismaNamespace.ts
 M backend/src/generated/prisma/internal/prismaNamespaceBrowser.ts
 M backend/src/generated/prisma/models.ts
 M backend/src/generated/prisma/models/Attendance.ts
 M backend/src/generated/prisma/models/Order.ts
 M backend/src/generated/prisma/models/Payment.ts
 M backend/src/generated/prisma/models/ShiftAssignment.ts
 M backend/src/generated/prisma/models/Table.ts
 M backend/src/generated/prisma/models/User.ts
 M backend/src/modules/analytics/analytics.controller.ts
 M backend/src/prisma/seed.ts
 M frontend/App.tsx
 M frontend/src/components/AuthPromptPanel.tsx
 D frontend/src/screens/account/AccountViews.tsx
 D frontend/src/screens/ai/AnomalyDetectionScreen.tsx
 D frontend/src/screens/ai/DemandForecastingScreen.tsx
 D frontend/src/screens/ai/InventoryOptimizationScreen.tsx
 D frontend/src/screens/ai/OverviewScreen.tsx
 D frontend/src/screens/ai/ProfitabilityAnalysisScreen.tsx
 D frontend/src/screens/ai/RecommendationEngineScreen.tsx
 D frontend/src/screens/ai/RevenueAnalyticsScreen.tsx
 D frontend/src/screens/ai/RevenueForecastingScreen.tsx
 D frontend/src/screens/ai/profitabilityDateRange.ts
 D frontend/src/screens/ai/shared.tsx
 D frontend/src/screens/operations/FinanceManagementScreen.tsx
 D frontend/src/screens/operations/InventoryManagementScreen.tsx
 D frontend/src/screens/operations/MenuManagementScreen.tsx
 D frontend/src/screens/operations/OrderManagementScreen.tsx
 D frontend/src/screens/operations/ReservationManagementScreen.tsx
 D frontend/src/screens/operations/StaffManagementScreen.tsx
 D frontend/src/screens/operations/TableManagementScreen.tsx
?? Roms_6roles/
?? backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/migration.sql
?? backend/prisma/migrations/20261215120000_batch2_permissions/migration.sql
?? backend/prisma/migrations/20261215130000_batch2a_permission_policy_hardening/migration.sql
?? backend/prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/migration.sql
?? backend/prisma/migrations/20261217100000_batch7_billing_refunds/migration.sql
?? backend/prisma/migrations/20261218100000_batch8_attendance_shifts/migration.sql
?? backend/prisma/migrations/20261218110000_batch8_attendance_exceptions/migration.sql
?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql
?? backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql
?? backend/src/auth/decorators/permissions.decorator.ts
?? backend/src/auth/guards/permission.guard.ts
?? backend/src/auth/permission-policy.ts
?? backend/src/auth/tests/permission.guard.spec.ts
?? backend/src/generated/prisma/models/RefundRequest.ts
?? backend/src/generated/prisma/models/TableWaiterAssignment.ts
?? backend/src/modules/admin/admin.controller.ts
?? backend/src/modules/admin/admin.module.ts
?? backend/src/modules/admin/admin.service.ts
?? backend/src/modules/admin/dto/admin.dto.ts
?? backend/src/modules/admin/tests/admin.service.spec.ts
?? backend/src/modules/analytics/tests/analytics.controller.spec.ts
?? backend/src/modules/attendance/README.md
?? backend/src/modules/attendance/attendance-policy.ts
?? backend/src/modules/attendance/attendance-records.ts
?? backend/src/modules/attendance/attendance.controller.ts
?? backend/src/modules/attendance/attendance.module.ts
?? backend/src/modules/attendance/attendance.service.ts
?? backend/src/modules/attendance/dto/attendance.dto.ts
?? backend/src/modules/attendance/tests/attendance-records.spec.ts
?? backend/src/modules/attendance/tests/attendance.service.spec.ts
?? backend/src/modules/catalog/catalog.controller.ts
?? backend/src/modules/catalog/catalog.module.ts
?? backend/src/modules/catalog/catalog.service.ts
?? backend/src/modules/catalog/dto/catalog.dto.ts
?? backend/src/modules/catalog/tests/catalog.service.spec.ts
?? backend/src/modules/finance/dto/finance.dto.ts
?? backend/src/modules/finance/finance.controller.ts
?? backend/src/modules/finance/finance.module.ts
?? backend/src/modules/finance/finance.service.ts
?? backend/src/modules/finance/tests/closure.service.spec.ts
?? backend/src/modules/finance/tests/finance.service.spec.ts
?? backend/src/modules/inventory/dto/inventory.dto.ts
?? backend/src/modules/inventory/inventory.controller.ts
?? backend/src/modules/inventory/inventory.module.ts
?? backend/src/modules/inventory/inventory.service.ts
?? backend/src/modules/inventory/tests/inventory.service.spec.ts
?? backend/src/modules/operations/dto/operations.dto.ts
?? backend/src/modules/operations/dto/qr.dto.ts
?? backend/src/modules/operations/guards/qr-rate-limit.guard.ts
?? backend/src/modules/operations/lifecycle-locks.ts
?? backend/src/modules/operations/operations.controller.ts
?? backend/src/modules/operations/operations.module.ts
?? backend/src/modules/operations/operations.service.ts
?? backend/src/modules/operations/qr-token.ts
?? backend/src/modules/operations/qr.controller.ts
?? backend/src/modules/operations/qr.service.ts
?? backend/src/modules/operations/tests/lifecycle-locks.spec.ts
?? backend/src/modules/operations/tests/operations.service.spec.ts
?? backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts
?? backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts
?? backend/src/modules/operations/tests/qr.service.spec.ts
?? backend/src/modules/operations/tests/serving.service.spec.ts
?? backend/src/modules/operations/tests/waiter-assignments.service.spec.ts
?? backend/src/modules/workflows/dto/workflows.dto.ts
?? backend/src/modules/workflows/tests/workflows.service.spec.ts
?? backend/src/modules/workflows/workflows.controller.ts
?? backend/src/modules/workflows/workflows.module.ts
?? backend/src/modules/workflows/workflows.service.ts
?? backend/src/prisma/seed-role-permissions.spec.ts
?? backend/src/prisma/seed-role-permissions.ts
?? backend/test/phase1/build.mjs
?? backend/test/phase1/preflight.mjs
?? backend/test/phase1/runtime.mjs
?? backend/test/phase1/workflows.mjs
?? docs/roms-batch95-backend-test-report.md
?? docs/roms-batch95-batch10-baseline-report.md
?? docs/roms-batch95-implementation-plan.md
?? docs/roms-batch95-post-stage1-audit.md
?? docs/roms-batches-2-9-policy-decisions.md
?? docs/roms-phase1-batch1b-8-acceptance.md
?? docs/roms-phase1-batch9-acceptance.md
?? docs/roms-phase1-batch95-acceptance.md
?? docs/roms-phase1-final-acceptance-report.md
?? docs/roms-phase1-issue-a-implementation-report.md
?? docs/roms-phase1-owner-policy-decisions.md
?? docs/roms-phase1-regression-report.md
?? docs/roms-phase1-remaining-blockers-implementation-plan.md
?? docs/roms-phase1-remaining-blockers-review.md
?? docs/roms-phase1-six-role-api-acceptance.md
?? docs/roms-phase1-stage0-baseline.md
?? frontend/src/screens/manager/account/AccountViews.tsx
?? frontend/src/screens/manager/ai/AnomalyDetectionScreen.tsx
?? frontend/src/screens/manager/ai/DemandForecastingScreen.tsx
?? frontend/src/screens/manager/ai/InventoryOptimizationScreen.tsx
?? frontend/src/screens/manager/ai/OverviewScreen.tsx
?? frontend/src/screens/manager/ai/ProfitabilityAnalysisScreen.tsx
?? frontend/src/screens/manager/ai/RecommendationEngineScreen.tsx
?? frontend/src/screens/manager/ai/RevenueAnalyticsScreen.tsx
?? frontend/src/screens/manager/ai/RevenueForecastingScreen.tsx
?? frontend/src/screens/manager/ai/profitabilityDateRange.ts
?? frontend/src/screens/manager/ai/shared.tsx
?? frontend/src/screens/manager/operations/FinanceManagementScreen.tsx
?? frontend/src/screens/manager/operations/InventoryManagementScreen.tsx
?? frontend/src/screens/manager/operations/MenuManagementScreen.tsx
?? frontend/src/screens/manager/operations/OrderManagementScreen.tsx
?? frontend/src/screens/manager/operations/ReservationManagementScreen.tsx
?? frontend/src/screens/manager/operations/StaffManagementScreen.tsx
?? frontend/src/screens/manager/operations/TableManagementScreen.tsx
```

### Additional final status entries

The full final inventory is the preceding list plus these eleven entries. No status entries were removed.

```text
 M backend/src/modules/analytics/analytics.module.ts
 M backend/src/modules/analytics/dish-profitability.controller.ts
 M backend/src/modules/analytics/revenue-analytics.controller.ts
 M backend/src/modules/analytics/tests/revenue-analytics.controller.spec.ts
?? backend/src/modules/finance/bill-adjustments.controller.ts
?? backend/src/modules/finance/bill-adjustments.service.ts
?? backend/src/modules/finance/tests/bill-adjustments.spec.ts
?? backend/src/modules/workflows/manager.controller.ts
?? backend/src/modules/workflows/manager.service.ts
?? docs/roms-phase1-completion-report.md
?? docs/roms-phase2-web-handoff.md
```

### Exact continuation file inventory

35 existing files were edited. Seven new paths were created, including the two reports. Cache and scratch outputs are excluded.

```text
edit backend/src/auth/auth.service.ts
edit backend/src/auth/guards/permission.guard.ts
edit backend/src/auth/permission-policy.ts
edit backend/src/auth/tests/auth.service.spec.ts
edit backend/src/auth/tests/permission.guard.spec.ts
edit backend/src/modules/admin/admin.controller.ts
edit backend/src/modules/admin/admin.service.ts
edit backend/src/modules/admin/dto/admin.dto.ts
edit backend/src/modules/admin/tests/admin.service.spec.ts
edit backend/src/modules/analytics/analytics.controller.ts
edit backend/src/modules/analytics/analytics.module.ts
edit backend/src/modules/analytics/dish-profitability.controller.ts
edit backend/src/modules/analytics/revenue-analytics.controller.ts
edit backend/src/modules/analytics/tests/revenue-analytics.controller.spec.ts
edit backend/src/modules/attendance/attendance.service.ts
edit backend/src/modules/attendance/README.md
edit backend/src/modules/attendance/tests/attendance.service.spec.ts
edit backend/src/modules/finance/dto/finance.dto.ts
edit backend/src/modules/finance/finance.controller.ts
edit backend/src/modules/finance/finance.module.ts
edit backend/src/modules/finance/finance.service.ts
edit backend/src/modules/finance/tests/closure.service.spec.ts
edit backend/src/modules/finance/tests/finance.service.spec.ts
edit backend/src/modules/operations/operations.service.ts
edit backend/src/modules/operations/tests/operations.service.spec.ts
edit backend/src/modules/workflows/dto/workflows.dto.ts
edit backend/src/modules/workflows/tests/workflows.service.spec.ts
edit backend/src/modules/workflows/workflows.controller.ts
edit backend/src/modules/workflows/workflows.module.ts
edit backend/src/modules/workflows/workflows.service.ts
edit backend/src/prisma/seed-role-permissions.spec.ts
edit backend/src/prisma/seed-role-permissions.ts
edit backend/src/prisma/seed.ts
edit backend/test/phase1/runtime.mjs
edit backend/test/phase1/workflows.mjs
new  backend/src/modules/finance/bill-adjustments.controller.ts
new  backend/src/modules/finance/bill-adjustments.service.ts
new  backend/src/modules/finance/tests/bill-adjustments.spec.ts
new  backend/src/modules/workflows/manager.controller.ts
new  backend/src/modules/workflows/manager.service.ts
new  docs/roms-phase1-completion-report.md
new  docs/roms-phase2-web-handoff.md
```

### Final test files

| Suite | Passed |
|---|---:|
| `src/auth/tests/auth.service.spec.ts` | 5 |
| `src/auth/tests/permission.guard.spec.ts` | 13 |
| `src/auth/tests/roles.guard.spec.ts` | 3 |
| `src/modules/admin/tests/admin.service.spec.ts` | 40 |
| `src/modules/analytics/tests/analytics.controller.spec.ts` | 8 |
| `src/modules/analytics/tests/date-range-query.dto.spec.ts` | 9 |
| `src/modules/analytics/tests/date-range.util.spec.ts` | 11 |
| `src/modules/analytics/tests/dish-profitability.controller.spec.ts` | 4 |
| `src/modules/analytics/tests/dish-profitability.service.spec.ts` | 12 |
| `src/modules/analytics/tests/revenue-analytics.controller.spec.ts` | 5 |
| `src/modules/analytics/tests/revenue-analytics.service.spec.ts` | 7 |
| `src/modules/analytics/tests/revenue-consistency.spec.ts` | 1 |
| `src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts` | 14 |
| `src/modules/analytics/tests/revenue-trends.service.spec.ts` | 13 |
| `src/modules/attendance/tests/attendance-records.spec.ts` | 5 |
| `src/modules/attendance/tests/attendance.service.spec.ts` | 36 |
| `src/modules/catalog/tests/catalog.service.spec.ts` | 6 |
| `src/modules/finance/tests/bill-adjustments.spec.ts` | 16 |
| `src/modules/finance/tests/closure.service.spec.ts` | 43 |
| `src/modules/finance/tests/finance.service.spec.ts` | 46 |
| `src/modules/inventory/tests/inventory.service.spec.ts` | 2 |
| `src/modules/operations/tests/lifecycle-locks.spec.ts` | 8 |
| `src/modules/operations/tests/operations.service.spec.ts` | 18 |
| `src/modules/operations/tests/order-preparation-concurrency.spec.ts` | 7 |
| `src/modules/operations/tests/qr-rate-limit.guard.spec.ts` | 5 |
| `src/modules/operations/tests/qr.service.spec.ts` | 46 |
| `src/modules/operations/tests/serving.service.spec.ts` | 33 |
| `src/modules/operations/tests/waiter-assignments.service.spec.ts` | 27 |
| `src/modules/workflows/tests/workflows.service.spec.ts` | 25 |
| `src/prisma/seed-role-permissions.spec.ts` | 11 |

### Table fingerprints

Each value is the same before and after the final fixtures. The preflight compares row counts and the MD5 of the ordered row digests. An empty table has no aggregate digest.

| Table | Rows | Before and after |
|---|---:|---|
| _prisma_migrations | 12 | 9c17d999c0490e6e1b02ce48fe0b9b7f |
| ai_anomalies | 1 | c1315db4062036508389f27276ab8885 |
| ai_forecasts | 2 | 0b0843d11b2fa24d768d7295166238e2 |
| ai_recommendations | 1 | 2e38b2b60f908cb46a7d14fc3803a0c7 |
| attendances | 6 | d322b7120e923555bbcc8fef0d27373d |
| audit_logs | 0 | empty |
| bills | 157 | 025887af16bf8664106dd02b7481568f |
| categories | 6 | 74096f4e38d6a1c64b91f882274b0383 |
| dining_sessions | 162 | 1faeba6beae1aa9029e9fc2cf03ec4c2 |
| dish_profitability | 1 | 9bd805b8b66af7c5fc77a98ac67e67bb |
| inventory_items | 14 | 31f522b67b25ee9211369f9ac3cbde0f |
| leave_requests | 3 | 3aeb929e4139f8947716077e8e5247ce |
| menu_items | 11 | 22a233daa7c09c17a59e009993137eeb |
| order_items | 799 | 15e1d1c918b74a9a1c9a0385ca152e08 |
| orders | 162 | 2526ed119cbdfedbf79dc6389714d972 |
| payments | 151 | 4917b3113676d23cbd903eb6d4525022 |
| permissions | 50 | 6c7a6c944d478d60d52565c5de026b1e |
| promotions | 3 | 97a5c2ffc26f74104c9e3773aeb2d6d3 |
| recipes | 31 | c002a7c015e082853f61631ec8a14a83 |
| refresh_tokens | 63 | bc6a08c324bc949ff910ab0a8b823d00 |
| refund_requests | 0 | empty |
| refunds | 5 | 1a2045c2e43b86607694c53d0de0917e |
| reservations | 1 | 40e01eac26348c10aff931efe79f9a23 |
| role_permissions | 119 | 3012e2f3a5dcd5a590e6ea157b73a35d |
| roles | 6 | 39d9444546e33107fa4cdaf3550a31a5 |
| shift_assignments | 6 | 2de2449940e1fab350eaa4ab77d1fab3 |
| shifts | 2 | be74df74c5b1431c1405bca9492afe1b |
| stock_movements | 2 | 5dc53a88adfedc8ebe1bddeaa56c5996 |
| stock_receipt_details | 14 | 004a10dd78b3714d0f38a19cf01c02df |
| stock_receipts | 2 | d0c4ccc156d77646787ac2a6b16fb5c0 |
| table_waiter_assignments | 0 | empty |
| tables | 10 | e4f30d82809e8a2bcf7f4cc975aa3397 |
| users | 7 | 62a5e8771c55daa11bd1b8b9b9db128f |
