# ROMS Batch 9.5 post-Stage-1 audit

**POST-STAGE-1 AUDIT: PASS WITH ISSUES**

On 16 December 2026 the audit reproduced both reported change groups, matched the final application files to the saved Stage 1 tree, and verified the 286-test receipt. All nine later source or test edits preceded the final full run and the original report. Two implementation findings remain. Migration approval has not been requested.

## Findings

| Finding | Effect and evidence |
| --- | --- |
| Customer ordering locks a caller-supplied session before checking its table | After locking the QR table, `createCustomerOrder` passes `dto.sessionId` to `lockSession` at `backend/src/modules/operations/operations.service.ts:405`. The membership check occurs at line 410. A mismatched existing session can therefore be locked during a request that ultimately fails, creating unnecessary contention on another table. The transaction rejects the order. The audit found no cross-table order creation. Locking the verified session from the table-scoped lookup would address the issue. |
| QR rotation has two independent retry budgets | `backend/src/modules/operations/qr.service.ts:48` permits three collision attempts. Each calls `lifecycleTransaction`, which permits three transaction starts on serialization or deadlock errors at `backend/src/modules/operations/lifecycle-locks.ts:25`. Mixed failures can therefore cause up to nine starts. Existing tests check each limit separately. They establish neither a three-start limit for the entire request nor PostgreSQL behavior under mixed failures. The collision handler also treats any transaction-level `P2002` as a token collision without checking the constraint. |

Both findings come from static inspection. This audit performed no contention test against a database and changed no implementation.

## Reconciliation of the two change groups

Git tree objects captured the working directory, including previously untracked source. These are snapshots, not commits on `main`.

| Snapshot | Git tree |
| --- | --- |
| Stage 0 exit / Stage 1 start | `e8dcd6429e5ff81e3394065a1d9063091738cc20` |
| Initial Stage 1 implementation | `7a0e256b165f3def59fa88b68f2881fef66024f2` |
| Final Stage 1 implementation and report | `c69ef9425b741f035495dbfc225b81bf76118df7` |

| Read-only comparison | Files | Insertions | Deletions |
| --- | ---: | ---: | ---: |
| `git diff --shortstat e8dcd642 7a0e256` | 19 | 953 | 57 |
| `git diff --shortstat 7a0e256 c69ef94` | 10 | 170 | 32 |
| `git diff --shortstat e8dcd642 c69ef94` | 21 | 1,095 | 61 |

Eight paths occur in both groups. Group 2 also edited the existing customer-order DTO and added the 82-line original test report. Revisions to lines introduced by group 1 explain the difference between accumulated edit counts and the net diff. Stage 1 changed 9 existing files and added 12, including the report. It deleted or renamed zero files. The following counts come from `git diff --numstat` for each interval. A dash means the path was untouched in that interval.

| Stage 1 path | Net status | Initial group | Second group |
| --- | --- | ---: | ---: |
| `backend/src/auth/permission-policy.ts` | Added | +18/−0 | — |
| `backend/src/modules/admin/admin.service.ts` | Edited | +5/−8 | — |
| `backend/src/modules/admin/tests/admin.service.spec.ts` | Edited | +19/−1 | — |
| `backend/src/modules/operations/dto/operations.dto.ts` | Edited | — | +2/−5 |
| `backend/src/modules/operations/dto/qr.dto.ts` | Added | +8/−0 | +3/−0 |
| `backend/src/modules/operations/guards/qr-rate-limit.guard.ts` | Added | +35/−0 | +20/−7 |
| `backend/src/modules/operations/lifecycle-locks.ts` | Added | +33/−0 | +9/−6 |
| `backend/src/modules/operations/operations.controller.ts` | Edited | +22/−0 | — |
| `backend/src/modules/operations/operations.module.ts` | Edited | +6/−1 | — |
| `backend/src/modules/operations/operations.service.ts` | Edited | +103/−10 | — |
| `backend/src/modules/operations/qr-token.ts` | Added | +17/−0 | — |
| `backend/src/modules/operations/qr.controller.ts` | Added | +53/−0 | +11/−4 |
| `backend/src/modules/operations/qr.service.ts` | Added | +73/−0 | — |
| `backend/src/modules/operations/tests/lifecycle-locks.spec.ts` | Added | +25/−0 | +10/−5 |
| `backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts` | Added | +52/−0 | +5/−2 |
| `backend/src/modules/operations/tests/qr.service.spec.ts` | Added | +225/−0 | +24/−2 |
| `backend/src/modules/operations/tests/serving.service.spec.ts` | Added | +224/−0 | — |
| `backend/src/prisma/seed-role-permissions.spec.ts` | Edited | +16/−5 | — |
| `backend/src/prisma/seed-role-permissions.ts` | Edited | +7/−12 | — |
| `backend/src/prisma/seed.ts` | Edited | +12/−20 | +4/−1 |
| `docs/roms-batch95-backend-test-report.md` | Added | — | +82/−0 |

**Chronology, Asia/Bangkok.** File timestamps corroborate the recorded edit and command sequence. The DTO/controller and seed changes took place around 01:16:54. The retry helper and QR/retry test edits finished at 01:17:44. A full suite ran at 01:17:56. The final rate-limiter and test edits finished at 01:18:32.427, after that first run. The second full run started at **01:18:50**, passed at approximately 01:18:58, and included those last edits. The original test report was written at **01:19:44.308**. Group 2 therefore contains changes since the first implementation snapshot, with zero source edits after the original report. The final tree contains the exact report on disk.

## Source review

| Area | Verified in final source |
| --- | --- |
| QR authentication and resolution | JWT validation reads the current active user and role. The resolver requires CUSTOMER and `ORDER_CREATE_CUSTOMER`. The permission guard reads current grants and fails closed. Strict body validation preserves the original JSON token type and rejects blank, oversized and unexpected input. The exact token must resolve to an OCCUPIED table with exactly one active session that is OPEN. Resolution returns table/session identity and performs no writes. Ordering independently revalidates and assigns the order to the authenticated customer. |
| QR throttling | The resolver uses a monotonic clock, per-account and direct-peer limits of 30 and 120 per minute, and at most 10,000 buckets per process. It rejects at capacity, expires old buckets and emits 429 with `Retry-After`. This is route-specific. The separate customer-order route independently validates a token and does not share the resolver quota. |
| Rotation, audit and token handling | Rotation requires ADMIN and `ADMIN_USER_MANAGE` and rechecks current Admin activation and role in its transaction. A row lock protects replacement of the token. The generator uses 32 cryptographically random bytes and base64url. Only the authorized no-store rotation response carries the new token. The audit records actor, table and change flag. Resolver responses, reviewed errors and audit payloads omit token values. No application request-body logger was found in the inspected source. External proxy logging was outside this audit. |
| Future table seeding | `tableSeedArgs` generates a token for the create branch and updates only floor and capacity for an existing table. The seed upsert selects only `id` and converts a failure to a fixed error before the outer logger. The helper was unit-tested. The actual upsert and error handler were source-reviewed only. |
| WAITER and assignment enforcement | The serving route requires JWT, WAITER and `ORDER_SERVE`, checks UUIDs and rejects a quantity or other body overrides. The service checks the item/order/session/table relationship and locks the table, session and parent order. It checks the current waiter’s unended assignment under `FOR SHARE`. Ending that assignment updates the same row. The order’s original waiter ID is not used for authorization. |
| Serving state and replay | A new transition requires READY, an IN_PROGRESS parent, the active OPEN session and an OCCUPIED table. The guarded update serves the entire quantity. The parent becomes SERVED when all non-rejected lines are served and the target supplies at least one served line. Item, parent and audit are in one transaction. An authorized coherent replay returns current state without writing an item, parent or audit. CHEF preparation and customer cancellation retain their existing parent-order locking paths. PostgreSQL lock ordering and rollback were simulated in the Stage 1 tests. |
| Permission management | Both seed generation and Admin replacement apply the shared WAITER-only `ORDER_SERVE` and CASHIER-only `BILL_CLOSE` policy. The Admin catch-all excludes these codes. The other four unresolved codes remain restricted. The editor rejects wrong-role combinations before replacing grants or writing its audit. The two pre-existing Admin advisory locks still call `$executeRaw`. The production guards contain no test permission overrides or temporary grants. |

## Test evidence

All commands below ran from `E:\DACN2\backend`. The final Stage 1 terminal run of `pnpm exec vitest run` reported **286 passed across 26 files**, zero failures or skips, exit 0. Its per-file counts below total 286. The saved Vitest 3.2.7 results cache independently records all 26 file names as successful. It does not store individual test counts. The audit preserved the cache’s SHA-256 and verified the code against the final Git tree.

| Historical full-run spec, relative to `backend` | Passed |
| --- | ---: |
| `src/auth/tests/auth.service.spec.ts` | 3 |
| `src/auth/tests/permission.guard.spec.ts` | 13 |
| `src/auth/tests/roles.guard.spec.ts` | 3 |
| `src/modules/admin/tests/admin.service.spec.ts` | 28 |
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
| `src/modules/catalog/tests/catalog.service.spec.ts` | 5 |
| `src/modules/finance/tests/finance.service.spec.ts` | 4 |
| `src/modules/inventory/tests/inventory.service.spec.ts` | 2 |
| `src/modules/operations/tests/lifecycle-locks.spec.ts` | 8 |
| `src/modules/operations/tests/operations.service.spec.ts` | 4 |
| `src/modules/operations/tests/order-preparation-concurrency.spec.ts` | 7 |
| `src/modules/operations/tests/qr-rate-limit.guard.spec.ts` | 5 |
| `src/modules/operations/tests/qr.service.spec.ts` | 39 |
| `src/modules/operations/tests/serving.service.spec.ts` | 31 |
| `src/modules/workflows/tests/workflows.service.spec.ts` | 6 |
| `src/prisma/seed-role-permissions.spec.ts` | 11 |
| **Total** | **286** |

### Fresh verification on the final tree

```powershell
pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/qr.service.spec.ts src/modules/operations/tests/qr-rate-limit.guard.spec.ts src/modules/operations/tests/lifecycle-locks.spec.ts
pnpm exec tsc --noEmit --incremental false
```

The isolated run passed **52/52 in 3 files**, zero failures or skips, exit 0. TypeScript exited 0. No service or database was started. The 52 repeat cases are a subset of the recorded 286.

| Second-group edits | Direct evidence |
| --- | --- |
| `qr.controller.ts`, `dto/qr.dto.ts`, `dto/operations.dto.ts`, `tests/qr.service.spec.ts` | `qr.service.spec.ts`, 39 passed. Includes the global and resolver pipe sequence, strict body checks, and customer-order token handling with implicit conversion enabled. Controller metadata and pipe tests do not exercise a live HTTP listener. |
| `guards/qr-rate-limit.guard.ts`, `tests/qr-rate-limit.guard.spec.ts` | `qr-rate-limit.guard.spec.ts`, 5 passed. Covers account/IP limits, retry headers, expiry, capacity and recovery. |
| `lifecycle-locks.ts`, `tests/lifecycle-locks.spec.ts` | `lifecycle-locks.spec.ts`, 8 passed. Covers callback restart, Prisma/SQLSTATE conflict forms including nested adapter metadata, exhaustion and non-retryable errors. |
| `backend/src/prisma/seed.ts` | The QR suite covers token generation and the upsert arguments. TypeScript checked the final seed source. No test executed the seed entry point, its database upsert, or its fixed-error catch. |
| `docs/roms-batch95-backend-test-report.md` | This file records the full run. Verified against the saved tree, command output, per-file counts and timestamps. |

## Preservation and gates

- All 225 regular-file Git blobs matched the final Stage 1 tree after Git’s normal content filtering. The remaining tree entry is the reference repository at `94b6bbfdf10ce66298a13fb95bd36fba625d9a96`, with clean nested status. The outer Git inventory contains no additional existing path at audit entry. All 115 Stage 1 starting status entries survive. The Stage 1 byte snapshot covered 951 files, of which 942 remained byte-identical and nine had the authorized edits listed above. The scoped diffs show no unrelated change lost. For example, the pre-existing seed permission setup survives the later table-seeding edit.
- All **321 compiled files** matched the approved manifest plus the two Admin refresh hashes. The other 319 matched the original manifest. All **40 generated Prisma files** matched their approved hashes. All **58 frontend** and **413 reference** files in the Stage 1 snapshot matched. The snapshots exclude dependency caches, frontend build caches and Git internals.
- The Prisma schema, all ten migration SQL files and the migration lock file matched their baseline hashes. The four backend/frontend environment files matched without exposing their contents or hashes. Stage 1 intentionally changed seed **source** and its permission helper/tests. The audit made no seed edits and no seed ran.
- The audit used no database connection, migration command, seed, real QR rotation, fixture, or persistent permission operation. No Batch 9.5 migration file exists. The Stage 0 isolated database fingerprint and permission inventory are historical evidence. Current database state and independent actors’ actions cannot be attested from a filesystem audit. No migration or persistent mapping change was made by the Stage 1 or audit commands.
- `main`, `HEAD` and the local `origin/main` ref are all at `0de98322747111c55e77456704dbcbe19c7e963c`. The local reflog has no Stage 1 or audit commit or push. Neither stage issued a commit or push command. No network check of the remote was used.
- **Refund Policy A remains unchanged.** PENDING and APPROVED requests block closure. EXECUTED, REJECTED and legacy history alone do not. A REFUNDED payment blocks only for an established unresolved obligation. The model cannot reliably establish that obligation. Closure and its obligation-dependent tests remain blocked. No calculation, ledger synchronization, schema change or closure endpoint was added. The permission migration gate remains closed.

### Preparation artifact verification

The three SHA-256 values match the approved checkpoint in `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/`.

| Artifact | SHA-256 |
| --- | --- |
| `manifest-before.json` | `1c1c444be907376bd0c428c2b0ef28f0e2b0040ac59b19b8d20d46a201ddbdba` |
| `compiler-preview.json` | `68d3e01114610cd3422be291598314dcc4818438a9de625bef5b721e69e3b19c` |
| `declaration-preview.json` | `59d71ee64bc48e1421f6796225170cb05682972c3c962f82448f504c5daca1a2` |

## Complete Git status

| Checkpoint | Tracked modified | Tracked deleted | Untracked | Total entries |
| --- | ---: | ---: | ---: | ---: |
| Stage 0 entry | 21 | 18 | 75 | 114 |
| Stage 0 exit / Stage 1 start | 21 | 18 | 76 | 115 |
| Stage 1 end / audit entry | 21 | 18 | 88 | 127 |
| Audit with this report | 21 | 18 | 89 | 128 |

No staged entries or Git-reported renames. All 18 frontend deletions and the untracked paths under `frontend/src/screens/manager` predate Stage 1. This report is the only addition since audit entry. Removing its single `??` entry from the listing gives the complete audit-entry status. The Git command was `git --no-optional-locks status --short --branch --untracked-files=all`.

```text
## main...origin/main
 M backend/.env.example
 M backend/prisma/schema.prisma
 M backend/src/app.module.ts
 M backend/src/auth/auth.module.ts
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
?? backend/src/modules/workflows/dto/workflows.dto.ts
?? backend/src/modules/workflows/tests/workflows.service.spec.ts
?? backend/src/modules/workflows/workflows.controller.ts
?? backend/src/modules/workflows/workflows.module.ts
?? backend/src/modules/workflows/workflows.service.ts
?? backend/src/prisma/seed-role-permissions.spec.ts
?? backend/src/prisma/seed-role-permissions.ts
?? docs/roms-batch95-backend-test-report.md
?? docs/roms-batch95-batch10-baseline-report.md
?? docs/roms-batch95-implementation-plan.md
?? docs/roms-batch95-post-stage1-audit.md
?? docs/roms-batches-2-9-policy-decisions.md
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
