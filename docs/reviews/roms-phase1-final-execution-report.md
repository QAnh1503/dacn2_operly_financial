# ROMS Phase 1 final execution report

17 December 2026 · Resume of the interrupted workspace · [Starting inventory and historical evidence](roms-phase1-resume-checkpoint.md)

## A. Executive summary

**5 PASS, 0 FAIL, 4 BLOCKED, 0 NOT STARTED across nine batches. Phase 1 remains open.** The current code passed 574 tests in 34 files. One isolated fixture campaign passed 387 assertions across 1,050 HTTP calls. These measures overlap. All 272 disposable records were removed by ID. Independent post-run verification matched the original content of all 33 tables, the schema fingerprint, 12 migration entries and all 119 grants.

The four unavailable operations are Manager refund review, Manager bank verification, Cashier refund execution and Customer reservation cancellation. Permission replacement on an existing role was also outside the write authorization. Bill payments and deposits still lack a safe shared ownership model. No production bank evidence was supplied.

## B. Task verdicts

| Work package | Implementation | Tests | Live verification | Verdict |
|---|---|---|---|---|
| Interrupted work and safety | Reconciled 43 prior paths, recorded full Git inventory and hashes first | Compared saved scratch source and current files, then rechecked resumed edits | Child identity and baseline checks | PASS |
| P0 cash, refund requests and write retries | Stable UUID, actor, action and canonical inputs recorded with original domain audit. A conflicting audit primary key rolls the transaction back. Serializable conflicts and unique races have three attempts total. | Financial retry tests include an overlapping commit and later status changes | Same-key and distinct partial writes, over-claim and final payment races | PASS |
| P0 refund execution | Manager approval evidence, separate Cashier execution, lock and replay check on reference | Finance service coverage | Execution and decision deny all six roles. No successful live execution | BLOCKED |
| P0 permission eligibility | Explicit eligibility shared by editor, profile, runtime and seed intent. Stored grants remain necessary | 600 role comparisons, editor and guard tests | 462 excluded pairs denied. Valid operations worked for existing eligible roles | PASS |
| P1 input validation | Raw numeric transforms, integer and precision bounds, Decimal calculations for prices, receipts, deposit, discounts, payments and totals | 33 shared numeric cases plus service and DTO suites | Invalid quantity precision rejected. Zero cost, positive amounts, negative adjustment and discounts exercised | PASS |
| P1 inventory | Manager units/items, ordered receipts and lines, movements, adjustment reasons, low stock, ingredient reports, recipe use at cooking start | Inventory and preparation services | Conditional debit, rollback, retries and both ledgers reconciled | PASS |
| P1 kitchen and waiter | Urgency ordering, pending rejection, request audit role, parent total and state, whole-line serving and assigned payment calls | Workflow, operations, service, assignment and lock tests | Contention, ownership, stale handoff and denial evidence below | PASS |
| P1 reservation and seating | Create, confirm, owner scope, exact-start conflict with capacity and occupancy, completed on linked session close | Workflow and booking regression cases | Same-start race, different start, occupied and undersized cases, allocation replay | PASS |
| P1 own cancellation and deposits | Five-hour rule, priced pre-orders, manager flags for unlinked histories | Boundary, ownership and 30 evidence tests | Own cancellation denied. No payment owner link | BLOCKED |
| P1 bill and revenue calculations | Partial, change, discounts, splits, returns by execution date, net obligation and inconsistent evidence | Closure, discount and cross-report tests | Cash, legacy history and synthetic request snapshots compared to bill and Manager reporting | PASS |
| P1 transfer settlement and real refund lifecycle | Pending reserves capacity. Manager evidence and Cashier duties separated | Service tests | No verification grant or bank evidence. No live refund decision or execution | BLOCKED |
| P1 acceptance harness | Updated existing scripts. Registration, login, QR, protected route matrix, workflows, exact cleanup | Syntax checks and read-only startup probe | Completed single authorized fixture campaign | PASS |
| P2 permission review | Unchanged review SQL, exact before and target policy compared | 50 codes × 6 roles × 2 source checks | All six prior role lists agree | PASS |
| P2 permission deployment | Four additions and 39 removals await explicit review | Static checks only | No deploy or seed | BLOCKED |
| P2 reservation payment link and deposit refunds | Exclusive-owner proposal and evidence evaluator retained. Flag paid or refunded history with no link | Pure evidence tests including full capture, ambiguous evidence and duplicate history | Current schema requires a bill for every payment | BLOCKED |
| P2 live end-to-end acceptance | Approved subset executed | Current six-role tests | Four positive routes and linked deposits unavailable | BLOCKED |
| Frontend regression and preservation | No frontend edits | Separate TypeScript and Next build | No browser or UI interaction in this backend campaign | PASS for compilation |

P2 here denotes the priority of the remaining Phase 1 tasks. No Phase 2 or Phase 3 development took place.

## C. Nine-batch acceptance

Each row covers the original batch criteria. Earlier reports were used for scope and provenance only.

| Batch | Criteria passed in this execution | Failed | Criteria blocked | Verdict |
|---|---|---|---|---|
| 1B Single restaurant | Applied removal history matches local bytes. Public schema has no restaurant or branch tables or keys. Source inspection found no active scope keys | None | None | PASS |
| 2 Six roles | 50 codes, six roles, guard denials, profile and seed ceiling, mapping checks | None | Approved responsibility matrix still differs from stored grants | BLOCKED |
| 3 Menu | Manager category, item and recipe writes, active public menu, unavailable dish hidden, Chef availability, customer recommendation projection | None | None | PASS |
| 4 Tables, sessions, orders and assignments | Issue A index, competing creates and handoffs, historical and manual end, assigned-only service, QR rotation on fixture, order privacy, payment calls, cleaning and reuse | None | None | PASS |
| 5 Kitchen and reservations | Priority, pending rejection, cooking, serving, own booking creation, staff confirmation, seating conflict, timing and pricing tests | None | Positive own cancellation and collected deposit path | BLOCKED |
| 6 Inventory | Stock units, details, conditional consumption, shortage rollback, retries, adjustments, reporting and independent sums | None | None | PASS |
| 7 Billing and refunds | Served lines, partial payments, change, discounts, direct splits, pending bank submission, refund capacity and reconciliation | None | Verified transfer, approval, execution, linked deposit lifecycle | BLOCKED |
| 8 Attendance and shifts | Existing shifts, assignments, staff ownership, competing check-ins, early/late/overnight cases, checkout, test-only exceptions, Manager correction audit and leave review | None | None in recovered acceptance criteria | PASS |
| 9 Administration | User filter, projection, activation, role change, reloaded authority after advisory lock, metadata-only audit, invalid editor requests | None | Successful persistent permission replacement excluded from owner authorization | BLOCKED |

**Batch 8 boundary.** [Original checks](../roms-phase1-batch1b-8-acceptance.md) and the [recovered scope](roms-phase1-master-roadmap-gap-audit.md) cover assignment to existing shifts and Manager decisions on existing requests. The harness inserted one shift and one leave request as fixtures. Employee leave submission and shift-template editing have no supported API and were not tested or counted as delivered. Actual timestamps are retained. There is no inferred lateness. Manager correction requires a reason. The current role ceiling excludes ADMIN from restaurant attendance.

## D. Changed files and root causes

### Resumed work

| File | Change |
|---|---|
| `backend/src/modules/finance/finance.service.ts` | Normalize UUIDs for the key fingerprint. Return the original cash success and initial request state on retry even after later financial transitions. Current status remains available through the read endpoints. |
| `backend/src/modules/finance/tests/financial-retry.spec.ts` | Verify replay cannot overwrite a later execution or refunded status. |
| `backend/src/modules/inventory/inventory.service.ts` | Normalize item UUIDs, receipt order and empty supplier consistently. Check inventory existence inside the transaction after replay detection. |
| `backend/src/modules/operations/operations.service.ts` | An already rejected line no longer falsely implies that cooking began when checking cancellation of remaining pending lines. |
| `backend/src/modules/workflows/workflows.service.ts` | Add actor role to the rejection event. Identify unlinked paid and refunded evidence in manager views and cancellation audit. |
| `backend/src/modules/workflows/tests/workflows.service.spec.ts` | Assert actor, role, state, reason and management-only review signals. |
| `backend/test/phase1/preflight.mjs` | Hash ordered public column, index, constraint, enum and user trigger definitions alongside table contents. |
| `backend/test/phase1/runtime.mjs` | Register a customer over HTTP, bind to loopback, guard the actual adapter, check migration and grant state in the fixture transaction, collect prior IDs, track exact cleanup and expose a read-only probe. |
| `backend/test/phase1/workflows.mjs` | Supply stable operation IDs for retries. Add races, denial, stock, kitchen, waiter, seating, revenue and reconciliation assertions. |
| `docs/reviews/roms-phase1-resume-checkpoint.md` | Starting state, historical counts, unresolved findings and 43 file hashes. |
| `docs/reviews/roms-phase1-final-execution-report.md` | Current results and remaining acceptance gates. |

The existing audit key and unique order-item/ingredient/movement key provide the database constraints needed for these operations. Replays require retaining the audit records. The same key on a different action, actor or changed valid payload conflicts. The live harness sends an explicit UUID for each logical operation, reuses it on retries and verifies missing-key rejection. Search found no other active frontend callers of these four writes. External clients must retain the same key across uncertain responses.

### Carried forward from the interrupted execution

These paths existed at resume. Some are also listed above where the resumed work changed them again. The two lists must not be added as independent totals.

| Path | Purpose |
|---|---|
| `backend/src/auth/auth.controller.ts` | Expose registration |
| `backend/src/auth/auth.service.ts` | Register only CUSTOMER with audit and bcrypt length check |
| `backend/src/auth/dto/register.dto.ts` | Validate raw registration fields |
| `backend/src/auth/permission-policy.ts` | Share explicit role eligibility with editor, guard and seed |
| `backend/src/auth/tests/auth.service.spec.ts` | Exercise registration and credential handling |
| `backend/src/modules/admin/tests/admin.service.spec.ts` | Test invalid grants and valid role sets |
| `backend/src/modules/analytics/analytics.controller.ts` | Customer recommendations under distinct role guards |
| `backend/src/modules/analytics/analytics.module.ts` | Register separate customer controller |
| `backend/src/modules/analytics/analytics.service.ts` | Project demand-ranked public menu data |
| `backend/src/modules/analytics/period-returns.ts` | Resolve actual refund dates and ambiguous histories |
| `backend/src/modules/analytics/revenue-analytics.service.ts` | Use actual returns across reporting periods |
| `backend/src/modules/analytics/tests/revenue-analytics.service.spec.ts` | Overview refund-query mock |
| `backend/src/modules/analytics/tests/revenue-consistency.spec.ts` | Cross-report execution-period regression |
| `backend/src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts` | Sales breakdown mock |
| `backend/src/modules/analytics/tests/revenue-trends.service.spec.ts` | Trends mock |
| `backend/src/modules/catalog/catalog.service.ts` | Validate prices and recipe quantities |
| `backend/src/modules/catalog/dto/catalog.dto.ts` | Menu and recipe DTO bounds |
| `backend/src/modules/finance/bill-adjustments.service.ts` | Decimal money, percentages and splits |
| `backend/src/modules/finance/dto/finance.dto.ts` | Finance DTO constraints |
| `backend/src/modules/finance/finance.controller.ts` | Read payment and refund operation keys |
| `backend/src/modules/finance/finance.service.ts` | Fence cash and refund requests, replay execution, complete seated bookings |
| `backend/src/modules/finance/refund-requests.ts` | Bind request creation to audit intent |
| `backend/src/modules/finance/tests/bill-refund-helpers.spec.ts` | Test capacity and audit helper |
| `backend/src/modules/finance/tests/finance.service.spec.ts` | Verify finance inputs and request flow |
| `backend/src/modules/finance/tests/financial-retry.spec.ts` | Overlap and replay tests |
| `backend/src/modules/inventory/consume-recipe.ts` | Atomic conditional recipe debits |
| `backend/src/modules/inventory/dto/inventory.dto.ts` | Stock quantity and precision checks |
| `backend/src/modules/inventory/inventory.controller.ts` | Item, receipt and reporting routes plus keys |
| `backend/src/modules/inventory/inventory.service.ts` | Ordered receipts, immutable movements, capacity and retries |
| `backend/src/modules/inventory/tests/inventory.service.spec.ts` | Consumption and rollback cases |
| `backend/src/modules/numeric.spec.ts` | ValidationPipe boundaries |
| `backend/src/modules/numeric.ts` | Exact numeric transformations and range checks |
| `backend/src/modules/operations/dto/operations.dto.ts` | Order and seating input validation |
| `backend/src/modules/operations/operations.controller.ts` | Assigned payment signals and inbox |
| `backend/src/modules/operations/operations.service.ts` | Order totals, session/table checks and payment calls |
| `backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts` | Kitchen transaction regression |
| `backend/src/modules/operations/write-intent.ts` | Shared UUID and payload audit guard |
| `backend/src/modules/workflows/dto/workflows.dto.ts` | Rejection reason, party size and reservation bounds |
| `backend/src/modules/workflows/manager.service.ts` | Promotion amounts and limits |
| `backend/src/modules/workflows/tests/workflows.service.spec.ts` | Reservation, transition and priority regressions |
| `backend/src/modules/workflows/workflows.controller.ts` | Prioritization and explicit allocation routes |
| `backend/src/modules/workflows/workflows.service.ts` | Workflow locking, kitchen decisions and deposit pricing |
| `backend/src/prisma/seed-role-permissions.ts` | Seed intent derives from the same eligibility policy |

## E. Verification results

### Backend tests, builds and checks

All commands below ran from `backend` unless specified. The two focused selections and the final run overlap. Only the final run is used as the regression total. Mocks simulate persistence and races but do not establish PostgreSQL concurrency.

| Command | Exit | Result |
|---|---:|---|
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/finance src/modules/inventory src/auth src/modules/admin src/prisma src/modules/numeric.spec.ts` | 0 | 262 passed in 13 files after retry fixes |
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/workflows src/modules/operations src/modules/catalog src/modules/analytics src/modules/attendance` | 0 | 312 passed in 21 files after workflow and reservation checks |
| `pnpm exec vitest run --no-cache --configLoader runner` | 0 | 574 passed in 34 files, no skipped or failing tests |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` | 0 | Backend no-emit after both selections and again after campaign |
| `node --check test/phase1/workflows.mjs` | 1 then 0 | Found a duplicate local name for the assignment replay. Renamed and rechecked all four harness files. |
| `foreach ($f in @('preflight','runtime','workflows','build')) { node --check "test/phase1/$f.mjs"; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }` | 0 | All syntax checks passed. The final startup change was then executed in probe and campaign modes. |
| `node test/phase1/build.mjs` | 0 | Scratch `roms-phase1-build-SdK9l9`. Prisma validate 0, scratch generate 0, Nest build 0, 378 scratch outputs |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` from `frontend` | 0 | Independent frontend TypeScript pass |
| `node node_modules/next/dist/bin/next build --webpack` from `build/roms-phase1-web-JVsADD` | 0 | Next 16.4.6, 3/3 static pages. Copied source without dotfiles, env or caches. Used a dependency junction. Project config skips type checks in Next itself. |
| Browser or UI | — | No browser interaction or Phase 2 integration. No visual acceptance claimed. |

**Prisma discrepancy.** The build ran `node ../../prisma/build/index.js validate --schema prisma/schema.prisma`, `node ../../prisma/build/index.js generate --schema prisma/schema.prisma` and `node ../../@nestjs/cli/bin/nest.js build` in a new directory under `backend/node_modules/.cache`, with the protected environment excluded. Generation produced 40 files but the bytes differed. A second scratch generation in `roms-phase1-inspect-a2mWwl` exited 0 and located the differences in `internal/class.ts` and `models/TableWaiterAssignment.ts`. The checked client's embedded schema lacks the existing partial unique index `table_waiter_assignments_one_active_idx` on table ID where the assignment has no end time. The checked Prisma schema and PostgreSQL include it. The build script copied the checked client into scratch, verified all source bytes, then built. The runtime compared all source files before startup. The new generated types were not used. No normal output or client refresh was performed.

### Individual test file results

Each file is grouped by its main verification method. Suites may include more than one style of check. All entries passed.

| File relative to backend | Main verification | Tests |
|---|---|---:|
| `src/auth/tests/auth.service.spec.ts` | Service or mock integration | 7 |
| `src/auth/tests/permission.guard.spec.ts` | Unit, DTO, guard or helper | 13 |
| `src/auth/tests/roles.guard.spec.ts` | Unit, DTO, guard or helper | 3 |
| `src/modules/admin/tests/admin.service.spec.ts` | Service or mock integration | 49 |
| `src/modules/analytics/tests/analytics.controller.spec.ts` | Controller | 8 |
| `src/modules/analytics/tests/date-range-query.dto.spec.ts` | Unit, DTO, guard or helper | 9 |
| `src/modules/analytics/tests/date-range.util.spec.ts` | Unit, DTO, guard or helper | 11 |
| `src/modules/analytics/tests/dish-profitability.controller.spec.ts` | Controller | 4 |
| `src/modules/analytics/tests/dish-profitability.service.spec.ts` | Service or mock integration | 12 |
| `src/modules/analytics/tests/revenue-analytics.controller.spec.ts` | Controller | 5 |
| `src/modules/analytics/tests/revenue-analytics.service.spec.ts` | Service or mock integration | 7 |
| `src/modules/analytics/tests/revenue-consistency.spec.ts` | Service or mock integration | 2 |
| `src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts` | Service or mock integration | 14 |
| `src/modules/analytics/tests/revenue-trends.service.spec.ts` | Service or mock integration | 13 |
| `src/modules/attendance/tests/attendance-records.spec.ts` | Unit, DTO, guard or helper | 5 |
| `src/modules/attendance/tests/attendance.service.spec.ts` | Service or mock integration | 36 |
| `src/modules/catalog/tests/catalog.service.spec.ts` | Service or mock integration | 6 |
| `src/modules/finance/tests/bill-adjustments.spec.ts` | Service or mock integration | 16 |
| `src/modules/finance/tests/bill-refund-helpers.spec.ts` | Unit, DTO, guard or helper | 3 |
| `src/modules/finance/tests/closure.service.spec.ts` | Service or mock integration | 43 |
| `src/modules/finance/tests/finance.service.spec.ts` | Service or mock integration | 46 |
| `src/modules/finance/tests/financial-retry.spec.ts` | Service or mock integration | 4 |
| `src/modules/finance/tests/reservation-deposit-evidence.spec.ts` | Unit, DTO, guard or helper | 30 |
| `src/modules/inventory/tests/inventory.service.spec.ts` | Service or mock integration | 4 |
| `src/modules/numeric.spec.ts` | Unit, DTO, guard or helper | 33 |
| `src/modules/operations/tests/lifecycle-locks.spec.ts` | Unit, DTO, guard or helper | 8 |
| `src/modules/operations/tests/operations.service.spec.ts` | Service or mock integration | 18 |
| `src/modules/operations/tests/order-preparation-concurrency.spec.ts` | Service or mock integration | 7 |
| `src/modules/operations/tests/qr-rate-limit.guard.spec.ts` | Unit, DTO, guard or helper | 5 |
| `src/modules/operations/tests/qr.service.spec.ts` | Service or mock integration | 46 |
| `src/modules/operations/tests/serving.service.spec.ts` | Service or mock integration | 33 |
| `src/modules/operations/tests/waiter-assignments.service.spec.ts` | Service or mock integration | 27 |
| `src/modules/workflows/tests/workflows.service.spec.ts` | Service or mock integration | 36 |
| `src/prisma/seed-role-permissions.spec.ts` | Unit, DTO, guard or helper | 11 |

### Isolated startup and recovery

- The first read-only Docker identity guard exited 1 because the pinned container was stopped. An initial inspection format also exited 1 on a bind mount with no volume name. The volume-specific inspection exited 0 and verified the pinned ID, data volume and configured port. `docker start c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad` exited 0. A read-only Node child using `node --import tsx --input-type=module`, `isolatedUrl()`, `preflight(true,true)`, PrismaPg and `verifyIdentity` exited 0. It matched the target and inventory. The later fingerprint check and final independent read also exited 0.
- `node test/phase1/runtime.mjs roms-phase1-build-SdK9l9 --isolated-fixtures` had two pre-fixture stops, both exit 1. First a multiline SELECT was misclassified as a mutation during read-only verification. Its whitespace was fixed. Next an extra preflight cleared the URL while the child adapter guard was active. The connection check stopped execution before root creation. The repeated inventory check now runs against the actual root transaction. Neither stop created records. No driver guard or identity comparison was disabled.
- `node test/phase1/runtime.mjs roms-phase1-build-SdK9l9 --isolated-fixtures --identity-only` exited 0 after each correction. The last read-only probe exercised both transactions, checked all 112 route definitions and reproduced the initial schema and table fingerprints.
- `node test/phase1/runtime.mjs roms-phase1-build-SdK9l9 --isolated-fixtures` then exited 0 with exactly one tagged write campaign, `p1-53dae7b0-955`. After a separate matching read and zero other client backends, `docker stop c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad` exited 0, restoring the container's stopped state.

### HTTP and PostgreSQL integration

The Nest app used an ephemeral port on `127.0.0.1`, the normal Prisma service, validation pipe and guards, and disposable signing material. 649 driver checks verified the effective URL, driver host, port, database and role, live connection facts and container binding before mutations or commits. The harness snapshots existing IDs before writes and excludes them from deletion. Role/permission state was inspected only. No actual payments, bank interactions or real QR rotations were performed.

| Measure | Observed |
|---|---|
| Assertions | 387 passed, 0 failed |
| HTTP | 112 method/path pairs reached, 107 with a successful response |
| Access checks | 104 protected routes rejected anonymous requests, 462 excluded role/route combinations denied, 116 eligible GET pairs returned 200 |
| HTTP response distribution | 200 × 239, 201 × 96, 400 × 20, 401 × 107, 403 × 490, 404 × 39, 409 × 53, 422 × 5, 429 × 1. No 5xx. Negative cases are intentional. |
| Four ungranted routes | All six roles received 403 on own cancellation, transfer verification, refund decision and execution. Anonymous received 401. |
| Admin permission update | Duplicate input returned 400 and a missing role returned 404. No valid replacement attempted on an existing role. |
| Customer and Manager | Registered via HTTP despite attempted role injection, confirmed CUSTOMER, duplicate 409, login, refresh replay, menu projections, QR, own order, shared-session isolation, recommendations, anomaly review and scan |
| End states | One audited close, completed linked booking, mandatory cleaning, re-use and stale-cleaning rejection. Pending reserve and legacy history tested independently. |

### Concurrent requests and rollback

The harness issued simultaneous HTTP requests with `Promise.all` against the isolated PostgreSQL server. The checks below describe this campaign. They are not load or multi-host stress tests.

| Operation | Observed result and durable check |
|---|---|
| Cash, refund request, receipt and stock adjustment | Each same-key pair returned 201/201 with identical JSON. One audit per key. Retrying after the response with an uppercase key replayed exactly. Changed payload returned 409 and omitted key 400 in all four categories. |
| Distinct intents | Two different keys collected 25 each. Two separate claims of 5 on one tender persisted. Two claims competing for the entire available amount returned 201/409. A final cash race returned 201/409 with 10 change. |
| Stock shortage | Two orders needed the same two ingredients. One started and one returned 409. Balances moved from 30 and 2 to 28 and 0. The losing line remained PENDING with no movement. Its first ingredient debit rolled back. An independent forced rollback also left stock and audit unchanged. |
| Duplicate cooking start | After audited replenishment, simultaneous starts on the same line returned 200/409. Each cooked line had one movement per ingredient. The two balances were 26 and 14. |
| Cooking against rejection | Cooking won 200, rejection returned 409. Checked the stored status and exactly two ingredient movements. Rejecting a cooking line did not reverse stock. |
| Rejection and serving | Trimmed reason, actor, role, old and new values and timestamp verified. A sibling stayed pending with total 200. The final-line case cancelled its parent at zero. Urgent queue excluded rejected siblings. Whole-line serve returned 200/200 with one audit and one served parent. |
| Ledger totals | First item 7 movements, independently summed 18 and stored 18. Second item 11 movements, independently summed 8 and stored 8. Receipt detail, zero unit price, staff report and correction checked. |
| Reservation and seating | Competing confirmations and same-start allocations each returned 200/409. Single allocation audit after replay. Occupied and undersized refused. A booking one minute later could use that table. Concurrent opens returned 201/409. |
| Waiter handoff | Competing creates and replacements each had one winner. Partial unique index rejected direct duplicate. Old waiter lost access, stale manual end denied. Two payment calls returned 201/201 with one assignment-scoped signal visible to cashier. |
| Billing | Bill race 201/409. Underpayment, unproven REFUNDED history and pending claims blocked closure. Failure snapshot unchanged. After legacy refund of 1, top-up of 1 restored full coverage. Closure replay returned 200/200 with one audit. Split siblings closed once. |
| Discounts and attendance | One Manager decision and one application. Cross-role denial, promotion and split relationships checked. Check-in race 201/409, foreign shift refused, actual checkout and reasoned correction audited. |
| Transfer | Duplicate synthetic reference 201/409. Missing evidence left one PENDING, no verifier, no credit. This does not establish real bank settlement. |
| Revenue | On separate disposable request histories, adding APPROVED left returned and net amounts unchanged. Adding EXECUTED for 3 moved period returns from 1 to 4 and net receipts down 3. Bill returned 4 and outstanding 3. No legacy mirror created for that execution. Positive workflow remains blocked. |

The reporting comparison inserted two distinct tagged historical examples on a synthetic tender. It did not call the restricted endpoints or transition an actual approval into execution. Service tests separately verify execution timing and cross-period consistency across overview, trends and breakdown.

## F. Database and migration status

### Target and fingerprints

- Isolated test endpoint `127.0.0.1:55432/roms_phase2b_test_20261215_131643_38b348`, database OID `16389`, user `roms_test_app_20261215_131643_38b348`, non-superuser.
- Docker `roms_phase2b_pg16_20261215_131643_38b348`, ID `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`. Volume `roms_phase2b_data_20261215_131643_38b348` at the PostgreSQL data directory. Only the loopback binding mapped to 5432.
- PostgreSQL 16.15, server `172.21.0.2/32:5432`, cluster `roms_isolated_20261215_131643_38b348`, system identifier `7719519442926030882`. The saved identity, live child, adapter, Docker and migration checks agreed.
- The normal backend .env points at a protected database. The runtime isolated its URL, dropped inherited PG, database and dotenv overrides, never used the normal startup entry point and rechecked the connection inside the child. No connection to `roms_proj_db` or `roms_phase2_restore_20261215_194105`. No secrets, account records, QR values or token contents are included here.
- Public schema SHA-256 before `9502ae0e34047e8d94e50e9246fa80c71de9a183a55d01ca50da80c05c18d989`, after `9502ae0e34047e8d94e50e9246fa80c71de9a183a55d01ca50da80c05c18d989`. Includes columns, indexes, constraints, enums and user triggers. This is a definition fingerprint, not a full cluster backup.
- Row fingerprints use sorted MD5 values of JSONB rows and an aggregate MD5 per table with independent row counts. Empty tables have a null aggregate. The complete before and after preflight objects compared equal. The separate read after cleanup also matched the original read.

| Public table | Rows before / after | Before | After |
|---|---|---|---|
| `_prisma_migrations` | 12 / 12 | 9c17d999c0490e6e1b02ce48fe0b9b7f | 9c17d999c0490e6e1b02ce48fe0b9b7f |
| `ai_anomalies` | 1 / 1 | c1315db4062036508389f27276ab8885 | c1315db4062036508389f27276ab8885 |
| `ai_forecasts` | 2 / 2 | 0b0843d11b2fa24d768d7295166238e2 | 0b0843d11b2fa24d768d7295166238e2 |
| `ai_recommendations` | 1 / 1 | 2e38b2b60f908cb46a7d14fc3803a0c7 | 2e38b2b60f908cb46a7d14fc3803a0c7 |
| `attendances` | 6 / 6 | d322b7120e923555bbcc8fef0d27373d | d322b7120e923555bbcc8fef0d27373d |
| `audit_logs` | 0 / 0 | empty | empty |
| `bills` | 157 / 157 | 025887af16bf8664106dd02b7481568f | 025887af16bf8664106dd02b7481568f |
| `categories` | 6 / 6 | 74096f4e38d6a1c64b91f882274b0383 | 74096f4e38d6a1c64b91f882274b0383 |
| `dining_sessions` | 162 / 162 | 1faeba6beae1aa9029e9fc2cf03ec4c2 | 1faeba6beae1aa9029e9fc2cf03ec4c2 |
| `dish_profitability` | 1 / 1 | 9bd805b8b66af7c5fc77a98ac67e67bb | 9bd805b8b66af7c5fc77a98ac67e67bb |
| `inventory_items` | 14 / 14 | 31f522b67b25ee9211369f9ac3cbde0f | 31f522b67b25ee9211369f9ac3cbde0f |
| `leave_requests` | 3 / 3 | 3aeb929e4139f8947716077e8e5247ce | 3aeb929e4139f8947716077e8e5247ce |
| `menu_items` | 11 / 11 | 22a233daa7c09c17a59e009993137eeb | 22a233daa7c09c17a59e009993137eeb |
| `order_items` | 799 / 799 | 15e1d1c918b74a9a1c9a0385ca152e08 | 15e1d1c918b74a9a1c9a0385ca152e08 |
| `orders` | 162 / 162 | 2526ed119cbdfedbf79dc6389714d972 | 2526ed119cbdfedbf79dc6389714d972 |
| `payments` | 151 / 151 | 4917b3113676d23cbd903eb6d4525022 | 4917b3113676d23cbd903eb6d4525022 |
| `permissions` | 50 / 50 | 6c7a6c944d478d60d52565c5de026b1e | 6c7a6c944d478d60d52565c5de026b1e |
| `promotions` | 3 / 3 | 97a5c2ffc26f74104c9e3773aeb2d6d3 | 97a5c2ffc26f74104c9e3773aeb2d6d3 |
| `recipes` | 31 / 31 | c002a7c015e082853f61631ec8a14a83 | c002a7c015e082853f61631ec8a14a83 |
| `refresh_tokens` | 63 / 63 | bc6a08c324bc949ff910ab0a8b823d00 | bc6a08c324bc949ff910ab0a8b823d00 |
| `refund_requests` | 0 / 0 | empty | empty |
| `refunds` | 5 / 5 | 1a2045c2e43b86607694c53d0de0917e | 1a2045c2e43b86607694c53d0de0917e |
| `reservations` | 1 / 1 | 40e01eac26348c10aff931efe79f9a23 | 40e01eac26348c10aff931efe79f9a23 |
| `role_permissions` | 119 / 119 | 3012e2f3a5dcd5a590e6ea157b73a35d | 3012e2f3a5dcd5a590e6ea157b73a35d |
| `roles` | 6 / 6 | 39d9444546e33107fa4cdaf3550a31a5 | 39d9444546e33107fa4cdaf3550a31a5 |
| `shift_assignments` | 6 / 6 | 2de2449940e1fab350eaa4ab77d1fab3 | 2de2449940e1fab350eaa4ab77d1fab3 |
| `shifts` | 2 / 2 | be74df74c5b1431c1405bca9492afe1b | be74df74c5b1431c1405bca9492afe1b |
| `stock_movements` | 2 / 2 | 5dc53a88adfedc8ebe1bddeaa56c5996 | 5dc53a88adfedc8ebe1bddeaa56c5996 |
| `stock_receipt_details` | 14 / 14 | 004a10dd78b3714d0f38a19cf01c02df | 004a10dd78b3714d0f38a19cf01c02df |
| `stock_receipts` | 2 / 2 | d0c4ccc156d77646787ac2a6b16fb5c0 | d0c4ccc156d77646787ac2a6b16fb5c0 |
| `table_waiter_assignments` | 0 / 0 | empty | empty |
| `tables` | 10 / 10 | e4f30d82809e8a2bcf7f4cc975aa3397 | e4f30d82809e8a2bcf7f4cc975aa3397 |
| `users` | 7 / 7 | 62a5e8771c55daa11bd1b8b9b9db128f | 62a5e8771c55daa11bd1b8b9b9db128f |

### Applied history

All 12 were finished, unrolled back and matched the exact local SQL checksums. Zero pending files inside Prisma discovery. No migration, schema change, seed, existing grant update or role replacement was performed. The two reviews below are outside that directory.

| Applied migration | SHA-256 |
|---|---|
| `20261117000000_init_operly_v2` | `da0306fae5f518b8d8e86ffa16a4d28dc1971f0dcfee88afe2af2ee9de3ac115` |
| `20261118131352_add_restaurants_and_branches` | `bf9d06e319a36bdcd1464aa7358046d60c364e7d87baa803f79682be21e5d0b5` |
| `20261124000000_phase4_operations_and_leave_requests` | `bfa73158443e11561943fc04f29b20ff7c708895effe856415dc46d063e853cd` |
| `20261215000000_remove_restaurants_and_branches` | `9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732` |
| `20261215120000_batch2_permissions` | `ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78` |
| `20261215130000_batch2a_permission_policy_hardening` | `19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac` |
| `20261216100000_batch4_order_customer_waiter_assignments` | `84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774` |
| `20261217100000_batch7_billing_refunds` | `4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266` |
| `20261218100000_batch8_attendance_shifts` | `35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95` |
| `20261218110000_batch8_attendance_exceptions` | `e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d` |
| `20261218120000_batch95_serving_bill_closure_permissions` | `8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00` |
| `20261218130000_issue_a_manager_waiter_assignments` | `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc` |

### Permission proposal

[Exact SQL](20261218140000_phase1_role_permissions.sql) · [Full matrices, removal rationale and recovery](roms-phase1-permission-migration-review.md)

SHA-256 `4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366`. The six live role lists match the prior SQL matrix exactly. The source policy and seed intent match every target cell. The guarded transaction locks the grant table, checks the reviewed history and catalog, verifies the original matrix, deletes precisely 39 obsolete grants, inserts four and verifies all 84. No role or permission is added or removed. No duplicate pair was found. Joined lists account for all 119 rows. The prior serving, closure and assignment migrations remain applied once.

| Role | Stored | Proposed | Added | Removed |
|---|---:|---:|---|---|
| ADMIN | 40 | 3 | — | ANALYTICS_VIEW, ATTENDANCE_CHECKIN, ATTENDANCE_CORRECT, ATTENDANCE_SELF, ATTENDANCE_VIEW, BILL_CREATE, BILL_VIEW, INVENTORY_MANAGE, INVENTORY_VIEW, KITCHEN_MANAGE, KITCHEN_VIEW, LEAVE_APPROVE, LEAVE_REQUEST, MENU_AVAILABILITY_MANAGE, MENU_MANAGE, MENU_VIEW, ORDER_CANCEL, ORDER_CREATE, ORDER_VIEW, PAYMENT_PROCESS, PROMOTION_MANAGE, RECIPE_MANAGE, REFUND_APPROVE, REFUND_EXECUTE, REFUND_PROCESS, REPORT_VIEW, RESERVATION_MANAGE, RESERVATION_VIEW, SESSION_MANAGE, SESSION_VIEW, SHIFT_MANAGE, SHIFT_VIEW, STAFF_MANAGE, STAFF_VIEW, TABLE_MANAGE, TABLE_STATUS_UPDATE, TABLE_VIEW |
| MANAGER | 36 | 36 | PAYMENT_VERIFY_TRANSFER, REFUND_APPROVE | BILL_CREATE, PAYMENT_PROCESS |
| CASHIER | 13 | 14 | REFUND_EXECUTE | — |
| WAITER | 13 | 13 | — | — |
| CHEF | 11 | 11 | — | — |
| CUSTOMER | 6 | 7 | RESERVATION_CANCEL_OWN | — |

ADMIN retains user, role and permission management. Restaurant staffing, table operations, kitchen, attendance, inventory, reservation management and finance belong to restaurant roles. Removing Manager bill creation and payment processing preserves the Cashier boundary. Manager keeps oversight, adjustment review, reporting, AI, assignments and operating access. Cashier gains execution only. Customer gains own cancellation only. Chef and Waiter lists stay intact. The code already rejects obsolete grants without authorizing absent ones.

Offline check from backend, exit 0. The input is read as text. Nothing was submitted for deployment.

```powershell
@'
const fs=require("fs");
const sql=fs.readFileSync("../docs/reviews/20261218140000_phase1_role_permissions.sql","utf8");
const parse=tag=>JSON.parse(sql.split("$"+tag+"$")[1]);
const codes=parse("codes"),before=parse("prior"),after=parse("target");
const {permissionAllowedForRole}=require("./node_modules/.cache/roms-phase1-build-SdK9l9/dist/auth/permission-policy.js");
const {buildRolePermissionsMapping}=require("./node_modules/.cache/roms-phase1-build-SdK9l9/dist/prisma/seed-role-permissions.js");
const map=buildRolePermissionsMapping(codes);
const check=ok=>{if(!ok)throw Error("policy mismatch")};
check(codes.length===50&&new Set(codes).size===50&&Object.keys(map).length===6);
let n=0;
for(const role in map){
 for(const r of [before[role],after[role],map[role]])check(r.length===new Set(r).size && r.every(code=>codes.includes(code)));
 for(const c of codes){
  const wanted=after[role].includes(c);
  check(permissionAllowedForRole(c,role)===wanted);
  check(map[role].includes(c)===wanted);
  n+=2;
 }
}
console.log({cells:n,prior:Object.values(before).flat().length,proposed:Object.values(after).flat().length});
'@ | node
```

For an independently approved future rollout, compare the output below with the exact prior or target arrays in the reviewed artifact. Expect 50 codes, 119 then 84 pairs and no orphans or duplicates. This supplemental verification SQL was not used to make changes.

```sql
SELECT count(*) FROM public.permissions;
SELECT count(*) AS pairs, count(DISTINCT (role_id, permission_id)) AS distinct_pairs
FROM public.role_permissions;
SELECT r.name, count(p.id), array_agg(p.code ORDER BY p.code COLLATE "C")
FROM public.roles r
LEFT JOIN public.role_permissions rp ON rp.role_id=r.id
LEFT JOIN public.permissions p ON p.id=rp.permission_id
GROUP BY r.name ORDER BY r.name;
SELECT count(*) AS orphans
FROM public.role_permissions rp
LEFT JOIN public.roles r ON r.id=rp.role_id
LEFT JOIN public.permissions p ON p.id=rp.permission_id
WHERE r.id IS NULL OR p.id IS NULL;
```

### Reservation ownership proposal

[Separate SQL example](reservation-payment-link.example.sql) · [Design, constraints and recovery](roms-phase1-reservation-payment-link-proposal.md) · SHA-256 `f7332d468b0390de90ed357dba96f479f22a0be74f2d0a2504a8ba43df14005c`.

Every persisted payment requires a bill. The isolated baseline had 151 payments and one PENDING reservation. There were zero PAID or REFUNDED reservations to investigate there. A payment with no reliable reservation key cannot be attributed by inference. The proposal adds a reservation FK, makes the bill FK nullable, enforces exactly one owner, requires a deposit operation UUID only for reservation payments and uniquely indexes reservation plus operation. Existing bill relationships remain intact. There is no guessed backfill. A future migration must preserve original receipts and require verified provenance for any historical association.

For an eligible PENDING owner cancellation at least five hours before the start in Asia/Ho_Chi_Minh, cancellation remains separate. The due amount is zero without pre-orders or at totals up to 300,000 VND and 50% strictly above. The intended refund is 100% of verified captured deposits with zero fee. The evaluator refuses unsupported, duplicate or conflicting history. Unlinked PAID and REFUNDED entries are marked for Manager review. No fabricated refund, approval, ledger synchronization or new settlement entity was introduced.

### Exact disposable record manifest

Tag `p1-53dae7b0-955`. Live root records carried the tag or were linked through the run's exact parent IDs. The process retained a pre-existing ID exclusion set. Cleanup selected run descendants, checked exclusion, deleted by primary-key lists and checked the affected counts inside one transaction. All 272 IDs below are distinct. These are synthetic database primary keys, including IDs for the refresh-token rows, with no token contents. Rolled-back attempts do not appear. Original stock and audit histories were left intact.

<details>
<summary>272 created and 272 removed, grouped by Prisma model</summary>

```text
auditLog (138 created, 138 deleted)
0150605b-d316-4733-a56a-dbba17b898ad
01d90eea-70ee-43e4-b64b-af8fc31995c1
03526120-45c3-4ab9-b455-9a0d788a9527
050032ed-04aa-4e04-8fc6-cb8d4c8a9f53
097533d0-263d-4911-9459-618751416c83
09fbd181-8f54-4c0d-8eed-b59900ebd472
0c63e24b-a167-4e19-9f48-a7a4443726d0
0e030aae-8e47-4b9c-abc6-9b569e7e306e
0fbd0f81-77c9-4181-9274-ac0fcaf9aba4
12ae5d57-d97b-4a41-8caa-5a6be4dc8dd2
12b55546-b011-4ce3-ac3b-38a874f7dfd8
12cb154a-db03-4563-adaf-e37f3195929b
15b3b6aa-250e-4e13-8993-7a06de593c2b
18bbb73b-973a-4b26-b713-cb961aa91de8
19b54bb8-5dc2-4b91-bd36-ed542c0c3f59
1a96243d-77fc-41ef-a418-218909a7047c
1aa6606e-7871-400b-a557-65b007d2e14d
1c11ed47-e32d-4425-82e6-fb4a79427524
1c151cbd-28c8-44f9-9588-9c660344c025
1c2e44b4-2503-4f22-a8f8-62d9a4f8daae
1dd7abcf-2dea-4536-861a-4fcdd4a49516
1e539696-563c-42f3-bb8f-7a8cc33178f7
226ae458-e822-4c54-8cb0-08464bc8f294
231b4427-f292-4e80-a592-9eed49ae4349
2c2d2bb2-7af6-4db0-b4a3-086b52dd5d86
2ced7446-e823-4f68-8d7b-9098f8bc1ac3
2e23ba3c-41df-43f3-a667-121359288124
2fd516eb-e255-4cd7-bcd4-3b2b07f1221e
308820b4-60ab-4879-ae2b-181db6c0fddc
30e389e7-7d63-4643-b81a-da5086be8d2b
31eb337a-0cec-41a6-a43f-781bc07b5a7c
33ac46f3-715e-49f9-aac9-2df179b4d023
35056558-1a11-4594-b4e7-646179481846
35fa030b-5487-4729-ac29-cb6458bda8a9
3767c10f-6a08-409d-8097-df4f5806bae3
392e7854-bf1a-44d7-a5bb-2d89be1c2713
395dacc1-e7c9-4667-a16f-c912e9fcb633
3c532c57-cfc5-4a28-9e87-a9dd8e7afae2
3f18aa2e-fd3c-4a85-b48a-f03023865e02
3f301597-59c0-4d7c-b238-210983bba380
3f4341e1-4ef5-4a74-a258-40548659835d
3f9429ec-8e68-4125-8d9e-09249a1777ae
425bff78-5e41-46b3-8c7c-9230eb109797
43d269a7-e5b3-41d4-8a7c-049190487214
45722efb-faac-418f-8c8a-f2b0a3b3e39c
45be8857-4ec1-45d1-ac3e-eb3fe9f766ae
45f7c709-4dd8-4a78-809d-23f08dc98f44
486bd0eb-b5ad-4dea-aefb-cc8b5ff77a2f
49b220fd-db4b-4fed-be30-eecb98abd3e2
4e2aee1b-3e7b-4d0d-8364-33bbcb162cab
50c793a8-d9c1-48df-a948-0cec3375fa25
51e9d3c7-baa0-4626-a641-cef326b9685a
5668d7a4-58c3-411e-b489-bbc91e82da38
5a21f58b-233f-4dc8-915b-d4f9a62dfaae
5c24a43a-5457-4f7a-8f02-442345a70141
5d1534a3-4a0b-4fce-a0c7-52f98da27552
60ad7282-f43e-4af6-9ba6-991c006d83d6
63e9c379-27bb-4b95-891f-f241c94db364
65a41a9b-bc5f-4ab0-92ea-b0a63dae7e1e
67a1641e-1dd4-455d-ad29-b98c6706105d
67fb4b58-24a7-4343-82a6-08b55bcd1acc
6893d544-3a35-4158-8a01-b8fd25f48d90
68af05e6-4945-4d64-a33b-a89651370a39
6a0d1dba-1ad3-42b5-b7af-25e0d1e319f9
6ec6e36f-4c49-44d8-83f9-a54115051a55
71ec5b0f-1555-44d0-9f59-e751c6883d5f
73134bc9-4136-4f8a-92e3-5079f40449f0
73c8c657-1ba5-4031-8c7c-1f7f51cd4dfe
77881e2d-24d9-41c4-a20c-9e07a3a86b66
797a4756-a9db-4a28-b6b1-4127e17c9267
7cb58bfc-8dc2-42f1-8b91-7e7ebaea1bc5
7d6e6891-0fd8-4615-8868-5612fb6639a7
8070ddb5-9124-4659-b01b-fd34aba48663
8268b987-b37a-443e-a92b-9992d3b09d52
85856433-2faf-4d87-b7c3-2a918f4d268e
8820b45f-d615-4252-b431-44bd94691638
8ace71a1-42a3-4075-9872-059d1288c4e2
8d79708a-3438-4eec-9632-da19baec6ee6
92c2cffc-a2a1-47f4-ae88-0cc56b1221ef
94835fc5-4475-413a-b3cb-d961396d169a
961c2822-c694-481f-928c-44d54d57bd92
99c46c61-e88a-483c-bcb0-bb68c6716498
99ff44ce-286a-46f2-a24f-6135a9ab5d2a
9bea42ea-9ccc-4229-93de-adcb6ef79acb
9c0edd86-be67-4c84-b2ab-740f711894a8
a208520a-aa20-43c8-9d2f-30f557341c41
a2a58775-49c7-4736-9d56-4e966af8ed7a
a2e94417-92fa-4ade-81f5-097856da1af1
a3de4742-dca8-4a5f-a968-40d467696210
a4d44167-ee1d-4e3b-acce-9c15a35f2b95
a515ff64-7743-4f31-a4ac-108d2df5ff44
a51ee0e4-b7f6-4506-a269-2649e1a6b7e1
a8d66c73-f0c6-4065-a2ef-166cbd50d49f
a98ff95e-b0f4-4491-8781-839194e4ad78
a9b57f8d-c917-4111-86a7-1153e1e16bd0
a9c505de-285c-4a9e-8d9d-cf3af2e01354
aab05fda-c742-4928-a89b-f69e0176b492
ad5c97b7-cc3a-4875-9d11-d56dd80ed072
b30380bb-a073-4455-a2eb-ade0c21194d9
b82f412a-4c32-464a-83e7-b313b07e2d09
b97c5bac-112d-4074-98a3-979ea9c18159
bf3f7594-bc9a-47b9-b83a-ed553dab16aa
c5ac4be5-a167-46d5-8841-a977be1967f3
c5d8b0c1-fdd3-459c-92cc-c860448fa19a
c5e1a884-f843-4272-809f-d075dde23412
c71984b0-14ce-4ac2-acb2-8d70079ec4e2
c88b75f4-8521-49b0-aa2e-be025e97c007
ca2c73e8-d1e8-4619-b3e9-7b8edcd8cb46
cb0bd71f-7ff9-41e3-b861-5da3e8418d4c
cd6dc6c2-cdcb-4624-af89-48f4ceb16b67
d51b312e-e587-468f-be58-3622f304e051
d53d3332-e5e8-41cc-a781-84fa9b96732e
d5a435f0-1103-471e-bf38-7abc0a734178
d5ae3145-b847-4ae2-a73f-bd569fe6a322
dc62146c-6631-4217-afd4-3526387f5c09
dd575ea0-5757-49ef-82dd-2a09174afe95
de52a2d4-cd3e-4f7f-b823-55c12b85679a
df134bd8-95a6-4e35-bece-16a0c826c59b
e292248c-9596-40dd-a389-e65b44c55e36
e30c104f-e6d9-44a6-a748-9f57f281f53f
e3c7aeef-72e5-4fd8-a0a7-4c32c084dfad
e4586e24-25f7-41fc-8513-961af5a74c93
e520d9eb-92f7-4c3b-b592-f9e36accd8d7
e65183e1-fe1d-45e1-a565-db39c52a65f2
e661421f-e64d-4814-8da3-e0b7abd9646b
e72b49d2-ed45-4ea5-af0e-3ac36636552a
e7bed8f8-e78e-49a6-8635-5184367eeae5
ea384f8b-9c0c-431d-a48b-d726df22e506
ed2877a5-5bc0-4bf8-9b69-78eae64dd723
efc76240-24e8-48fb-94e0-456054df918d
f1eee344-efde-4473-86a3-a3e0d2f1e3c6
f5170408-326a-4196-9f5d-9764d44af1ec
f88bf61e-7e86-4de9-a449-485306492def
f9b84c1d-c790-41e4-b33a-4d4b2d1e241c
fadc04e2-2fec-4e68-9ab5-e6c1e3f0e073
fde91427-f07f-4de6-a9f3-ae3b0d3d7475
fe4d0407-b1b0-4b3c-b058-5025d3707589
ffc840de-438a-4ccd-9166-eec40727c00d

aiAnomaly (1 created, 1 deleted)
4fe9097e-90ed-4d27-b800-752f61072113

aiRecommendation (1 created, 1 deleted)
aecc2588-9cfd-47f9-b10d-c5c687954422

refreshToken (15 created, 15 deleted)
21d3bf08-1c0c-4b45-a3eb-0104cabd12bc
58316324-55bc-45cc-9301-13b3aaee6e24
5a28c7e1-06b0-43ca-89eb-eac18844b907
5b84a022-0716-4b09-867b-eb0105788b76
620615b8-c543-41d1-8f4a-c0c6d28fe70a
6879050b-9385-461b-bd64-89db80f926f6
adc9f433-0de0-48d6-950f-48511148898b
aeecc78f-b09d-4b98-8d15-46a8a388d0cd
c560f723-b683-47a9-b0d3-7c6c4873585e
c6b6e28e-1997-4f26-a72c-7de68c2ec4f4
d9a1e03a-239b-4df2-a3e5-debfc6e1f35e
e226c0db-0396-4319-b3c1-cd58af1331f9
e3c83d98-be7c-42fa-85c6-4927ab495656
e886c322-922e-4fcb-816f-4967dd8a2e02
f96a9c44-0f92-4b21-84a7-39f561cf6eff

refundRequest (5 created, 5 deleted)
309c78a8-4e21-4279-b3cf-4186805c4df8
53d9a4ce-1aca-4851-a5c4-9dc99b9752e7
b1ac3370-1731-4214-838a-5b72e3a2459a
d65ff2da-fddd-43f8-9c76-0134d05cc256
fcc75854-2f12-46ed-9fd4-1a98438f7a52

refund (1 created, 1 deleted)
3c8affeb-f641-4ecf-8d99-099980622848

payment (9 created, 9 deleted)
291ac1d6-4334-4536-b4a0-d989a77a6450
2eda0939-1e1a-483a-a802-19c1b918cba2
31b3ca44-8a5d-492b-809a-befe565de2ec
3e29714d-ee4d-4d59-86f0-83184485036c
4665393d-4cbd-4ef4-b0b5-d71e2a72d211
5c4ce3e2-0632-4575-a674-524ef5c9c32a
5cd6da40-68cc-4d0d-a40e-dd00cf07a4e2
63fb1193-e7ca-4b75-a29e-7dc5aea4594a
ba1c8bcc-2d17-4fc4-9c58-491341b83f14

bill (7 created, 7 deleted)
1343fc03-fec8-4bc0-b39d-45de153fce0e
16b84016-206b-408b-9bdb-a265d54b80f1
16cbf7fe-8033-453b-ad1b-853e3a74ac1d
2f3a24c8-b5e4-4a0d-af5e-ff9ac6c4683c
a903a739-4f36-472d-b12d-e61280ca54ef
d9ac760e-d741-4b24-bef3-4d09830113dc
f69a2f0e-b978-4a36-9c01-b5d6c8829925

promotion (1 created, 1 deleted)
b0fd1f6a-5b5a-4ea3-b1d0-bbfc5dc3e19e

leaveRequest (1 created, 1 deleted)
cc1ed2a6-3be3-48c1-9c87-93e9d58ecb28

stockMovement (18 created, 18 deleted)
1710037a-a04f-4881-a7b9-711ec1e9a4fa
2c905d46-0df9-4742-b990-be190941e2b4
3b0b8e7e-559b-4b64-8524-e42b15484c11
44e08e74-be41-4aa4-9ac6-e2315540fade
54202d5f-1e4b-4594-8772-6493afd03add
6282745c-9ab8-40d9-a3ea-8a3a7455f18e
6849632d-943f-48f5-be4e-ba997f6ee008
69daee3c-05af-4d3d-8966-11c73250fbff
6caa14e5-d1ee-4632-b43c-b71afb64a411
8377b17c-372b-4333-9830-5dadccd862a3
984a02c6-f134-4c2a-881e-87e26d3a2832
9c7f3eee-74e4-45d0-9582-506e624862b5
a85fdd08-0ced-4d0a-ace4-5e7935e4a4bf
c3d533fa-04c7-42fb-82d5-69738f0f83f3
cb9d8dfc-9808-4361-88f5-54686510933e
edff74fb-931d-455d-86ef-09d1ec39e366
f8f597f3-c9e1-4e59-a300-9e597e2ec760
fdf8b8e0-9f52-4e5e-a926-9192534aac64

stockReceiptDetail (3 created, 3 deleted)
5df71b38-878c-453e-9aba-3888ee173daf
7bd84b8e-527e-4e55-b93d-3c832f31e853
908796f2-97df-4731-99b7-4cd671cacf5f

stockReceipt (2 created, 2 deleted)
65291695-4135-4001-9f57-0fffbc7b1b96
7008cbd8-bf4c-4bd8-ac9c-b0c3bec0aeb9

recipe (2 created, 2 deleted)
896248d1-7727-4560-b1b3-231e2728c4d8
f8058b15-3ab2-45d3-9a14-33270fa19fab

inventoryItem (2 created, 2 deleted)
8052ab97-be17-4b76-b696-2bc12e79cc6f
dabf4e7e-645a-443b-a228-345a6d4d3a4e

orderItem (12 created, 12 deleted)
090d78a6-b61c-4a1b-96cf-e26d3fba29ce
0f62675b-2dd1-4519-af98-aae533a1bba4
283c5419-cd39-4b22-b796-a26af5cb799a
42f2d29a-8559-451b-bf20-de6ab48e4a0f
475ddb04-1a5e-48c8-8515-e5f228b8afd3
4ebb67fd-8df0-4f04-8712-46831eddbb4a
6255c6ff-cb86-47c7-9310-a937b54e0669
b4d6407a-b34d-43f7-8b28-1b928e4d9484
bc57b67a-6572-4e71-a76d-1cb1fe5f06a9
c3e82eee-8890-414d-9d3d-70e13af85065
d585b4bf-218d-4e4d-bae5-0f01902dba9f
f1144d51-8a84-4354-adad-52a42f90462e

order (8 created, 8 deleted)
19ee6a87-d047-4451-b321-e0b268022143
7e83f495-e999-46cb-8f8b-ab8c2683f810
8ec02fab-b436-4cc7-985f-13f81fe5c089
990c7a92-f221-4783-a72f-43712db89c12
9eba7aa0-751a-484c-acea-c6e6389d646c
b6368ebc-22f2-4f94-abc3-be41f7158eeb
c634a1b2-556b-4869-b736-c4f6ac2b90de
c69bae23-5e56-4862-be36-b912e4119643

menuItem (3 created, 3 deleted)
50135e79-5edf-46d8-850d-6268e018b6fb
be8bb17b-7f6e-4ea1-a44a-7b1f0f8d85d5
e3410ea6-dabd-4ef5-98a6-de1c6663483f

category (2 created, 2 deleted)
bf4f9ced-29f7-4620-be02-b7fb1f841550
d16dc8fc-68fb-48ed-9270-ea629fd356e5

diningSession (6 created, 6 deleted)
35fc92c0-673e-4b08-b678-ba4ece1ff66d
5c12a2dd-3c04-465f-8739-f30fe29ffac6
d20163d8-8ba9-4078-b140-86da330a68ea
d9f9c934-c02f-4c69-b199-035be271b8a5
da9d2fe8-2928-4b2c-ac6f-78d65f3bfa19
fe07ec6c-a142-45f7-82bb-c11aea686f16

reservation (6 created, 6 deleted)
64a10a6e-94a4-41ba-9ad8-908bfc8526a3
6a0dd96b-4492-4bc7-9cf3-f40f362e580f
98d1f3a4-2f0c-470d-9453-baee7d8c6ded
9f7dfbac-e4e3-4d17-86ca-43fefd8a0cd9
a08432f0-8693-4d3d-8eb3-59d7a7870dac
fb9cca54-42bd-42ca-848e-b9d5d902eecb

tableWaiterAssignment (4 created, 4 deleted)
58a98878-4f9d-4165-8f9e-1243039ab64e
c69d4b4d-4da8-4a54-b5af-8f92e2cad366
d446a442-e105-4c60-8cda-f452b5c68ef4
e40afe58-bdb0-43be-a3f5-5fe4c14e3292

table (3 created, 3 deleted)
ad2324f9-2027-4562-8340-3252553e2e16
adb56904-a25d-443f-9c5c-bda22c1c66d0
f4aba4ef-96a9-49d3-9912-1000edc02a0a

attendance (8 created, 8 deleted)
00bd5c1e-f6e1-483b-8b6f-e0f14c10e792
24d0e4e2-3a6f-4509-8af3-a8df0db240ba
37800358-ee66-4560-a848-9ba4e869a7e1
4cf715ee-a2a3-4697-aaa6-74a69d517a43
5019c50e-38a7-4f31-a410-003012ffcea5
5389cb97-d883-475a-96c8-698ca4c25c05
83a247d9-e1d6-42f3-8cb2-5941f2570dda
e5e9f5bc-7e3f-4edf-a455-468bee1e2c53

shiftAssignment (4 created, 4 deleted)
09b82cf5-a105-4c1b-b71d-969fcf06b2d1
44b212f5-a984-4134-8be0-d7f899fe92c7
d8bc6af0-fb0f-4b77-a896-c206cc2b7a56
fe4b9a42-e1b1-4678-a174-e3a4e300fbcc

shift (1 created, 1 deleted)
4a285d11-dc29-4142-9cbf-f3e5487f3a4b

user (9 created, 9 deleted)
1e25d9f9-2644-4c18-b8a4-43581840ef65
476ac003-8b53-4ed7-a11d-2c25c4676ea9
4886bb4b-3d91-4f75-8a74-d15aebe3d1a0
548e1b41-4105-443d-a1a4-4b5354751c8f
71059098-f573-4f0b-93a4-43a2ccf904c7
7723f520-1c78-4125-927d-7535ab5eaa60
bbd498ff-fbd1-48eb-bb84-60d9f25be392
dbdd8362-8dea-4752-891b-7b678c4914af
f287c2b1-13b5-417d-8264-1cf0514c999d
```

</details>

## G. Outstanding blockers and recovery

| Gate | Why acceptance is blocked | Required next evidence |
|---|---|---|
| Grant deployment, batches 2, 5 and 7 | The current policy filters old grants but cannot create missing ones | Separate owner approval for the exact permission SQL and verified target. Recheck all hashes and the baseline before deployment. Then verify every target mapping and reauthorize a campaign for positive routes. |
| Refund, transfer and own cancellation | Denial is correct today. Simulated execution history cannot demonstrate an authorized state change | After deployment, test foreign and boundary cancellation, review/rejection, approval without execution, concurrent execution with one reference and final bill/analytics agreement. Use official matched incoming credit or authenticated bank evidence. Absence or timeout stays pending. Only definitive bank failure supports FAILED. |
| Deposit ownership, batches 5 and 7 | Current bill-only records cannot prove ownership | Separate schema and target approval after compatibility review. Adapt all nullable-bill readers, validate the generated client, collect against the linked reservation and prove full refund request, decision, execution and retries in isolation. No unlinked backfill by amount, user or time. |
| Permission replacement, batch 9 | Current authorization excludes changes to existing grants | Approve a disposable database or other separately authorized isolated test for valid edits, audit, protected Admin grants and competing editors. No production edits are needed for this test. |
| Client parity | The preserved client predates the assignment index declaration | Review a controlled client refresh and repeat validation before shipping generated types. Retain the existing migration and verify the partial index after regeneration. This discrepancy did not prevent the actual database uniqueness check. |

Before any approved deployment retain a verified backup, exact permission lists and a restore procedure. A failed assertion in the proposed permission transaction must roll back before commit. After commit, use a separately reviewed forward correction based on the actual matrix. Blind restoration could restore forbidden Admin authority or overwrite intervening edits. The payment schema cannot safely return to mandatory bill ownership once reservation-only payment rows exist. Preserve such rows, stop incompatible writers and use a compatible forward fix or a verified restore. No rollback or migration was attempted.

## H. Workspace preservation

- Start and finish on `main` at `0de98322747111c55e77456704dbcbe19c7e963c`. No staged paths. No commit, push, switch, reset, stash, clean, revert or restoration of user work.
- The [checkpoint](roms-phase1-resume-checkpoint.md) includes the complete initial output of `git --no-optional-locks status --short --untracked-files=all` and the tracked diff summary. Start 35 M, 18 D, 134 untracked, total 187. End 35 M, 18 D, 136 untracked, total 189. The full ending inventory is exactly the starting list plus the following two entries. No starting entry disappeared. The tracked diff remains 53 files, +4,071/−2,609 because the nine resumed code and test files were already untracked.

```text
?? docs/reviews/roms-phase1-final-execution-report.md
?? docs/reviews/roms-phase1-resume-checkpoint.md
```

The SHA-256 comparison covers the 1,016 starting files. Nine intended files changed and two reports were added. All 1,007 other baseline files retained their hashes. This includes 321 normal compiled outputs, 40 Prisma files, six Batch 9.5 preparation files, 58 frontend and 413 reference files. The Prisma schema stayed at `ff372d96eaa9cd8cdb9041883710b43f5891a92e5e72afe74c74fdb269af9ba4`. All migration files, review SQL, environment files and original frontend deletions are preserved. The reference tree remained read-only. Dependency trees, .next, prior caches and scratch builds are excluded from these counts. New isolated build directories are named in section E. No changes to normal compiled outputs were required.

| Resumed file | Before SHA-256 | After SHA-256 |
|---|---|---|
| `backend/src/modules/finance/finance.service.ts` | `d78312c545ef4369aafab06ec315bca8a13af7d5538ff2c2edd47e74ecee2190` | `6aac503dd6339c4fc98e7f6511965e04c1f2379e05cf62c8e0c1b5f65571d498` |
| `backend/src/modules/finance/tests/financial-retry.spec.ts` | `7e38dc3cd8aab2e38aba5d9df324d87f223a01f05cd7ec4d63ac3b0f7e91803b` | `b7c9b9adcd8078a63c24289872f69e1d1081b7660e1981342c023b1d69a54c60` |
| `backend/src/modules/inventory/inventory.service.ts` | `0e18c24cf6fd28c7a7f2d71290aae291486a8a7dc65a8470184d36c785d2cf43` | `fc63ebf7b7a6eeb4edc1f47f4c87775498c6cdc769c80cf904baf338e42bd8fe` |
| `backend/src/modules/operations/operations.service.ts` | `b9f2358b697152e3515150599fcc301049db9925dad0b6810dd41f675a31d453` | `2c48543a88164a676b4e7c4f2d10614c1965afbf4cd4e7927d2db947facb7885` |
| `backend/src/modules/workflows/tests/workflows.service.spec.ts` | `1bd3da5be2517293b5fa0fc779c2c2b58fb8538e4a43e765ea1bd11471b6fb65` | `f02dae1ec63c8116f9e892e7411c4731dec14a5c087c49a8c081e106352a6a5e` |
| `backend/src/modules/workflows/workflows.service.ts` | `703bf5db6f266a26350c874c864f0fe6bf2922474489a4211fa45a257b1e1a92` | `086a9f031ba600e687a023dc04dbfc2b4c3f346154131317560ccf87caa241e8` |
| `backend/test/phase1/preflight.mjs` | `09c8717e8c119cdcc728851d43a76ccc4563a4bca86794d05df3c37352f97a00` | `a564ce8f6ddc9c0032965ad4493298ea7f1388e139298866b4786cccb003fc28` |
| `backend/test/phase1/runtime.mjs` | `75d544a881a81c29d4fb7190a894a1c37d1c2a8b878e8ca9e88dee7f35f1ebb3` | `f09453fad2131b08712f623c1d9993bce78513d1312b93ac65954cf37fd8a8f0` |
| `backend/test/phase1/workflows.mjs` | `0b363789ef5a764a0383fd8a2ba4fe794713054c1091b176ddd7e7a4c7c38a72` | `56e019d66506b895561382d203ea9bb401a621b7dcc62b5582cd591afaa78c62` |

## I. Final project verdict

**PHASE 1 INCOMPLETE — OWNER APPROVAL / EXTERNAL DEPENDENCIES BLOCK ACCEPTANCE**
