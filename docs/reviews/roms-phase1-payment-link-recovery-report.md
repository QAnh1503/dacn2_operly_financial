# Phase 1 recovery and independent review

**Phase 1 remains open.** The permission review is complete for the saved snapshot. The reservation link is a proposal with isolated unit coverage. Neither change has been deployed.

## A. Recovery

- Workspace `E:\DACN2`, branch `main`, HEAD `0de98322747111c55e77456704dbcbe19c7e963c`, no staged paths. [Original short status](#original-short-status) contains all 75 lines. [Expanded inventory](#expanded-recovery-inventory) records every initial path, including changes hidden by untracked directories.
- The [previous report](../roms-phase1-completion-report.md) recorded 151 paths plus 11 additions. All 162 persisted at recovery. The expanded inventory was **166** paths, comprising 28 modified, 18 deleted and 120 untracked. The complete tracked HEAD diff covered 46 paths. Its SHA-256 `17e3da9a081414175944df545a44d2e4f8d9bb0cccdc7c69de41435426bc6910` matches the prior final digest. The existing Prisma edits, generated files and frontend relocations were already present.
- The four named files are untracked additions against the prior inventory. Their **425 physical lines** check out. A fifth file changed inside an already untracked directory. The preserved source snapshot `backend/node_modules/.cache/roms-phase1-build-gXHfKm/src` shows the helper additions and **+6/−115** in `finance.service.ts`. Git numstat omits these untracked files. No test source had changed against that build. No additional tracked difference or missing prior status entry was found. Git cannot date unstaged edits. No complete time-stamped end-of-interruption manifest exists to assign this fifth change to a particular moment or author, or exclude edits to other previously untracked non-source content.

| Recovered path | Initial status and comparison | Recovery SHA-256 |
|---|---|---|
| `docs/reviews/20261218140000_phase1_role_permissions.sql` | ?? · +98 | `4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366` |
| `docs/reviews/roms-phase1-permission-migration-review.md` | ?? · +200 | `bdcc17417eda054fc19a2480cbbf3fa97e90faec13a072c6b8f3d6f9ed20c9b0` |
| `backend/src/modules/finance/refund-requests.ts` | ?? · +48 | `7850bfee4f2bf1e42dd552cc63edeee1f3bc3a2e3f2513c81d262c852a713e6a` |
| `backend/src/modules/finance/payment-evidence.ts` | ?? · +79 | `c837ed2679a7b3a77e2cf639b396b590dc3f52ad73cb9473e3e2630ced11eea7` |
| `backend/src/modules/finance/finance.service.ts` | ?? · existing file, +6/−115 | `14b751c44df652af0c5071fb0e46193d38d25ae5192d0817dc2b979487cba2bf` |

### Stopping point and scope exception

The permission SQL and its full review, including both matrices, per-removal rationale, risk and recovery, were already present. The separate payment-link design, evidence check and its tests were missing. None of the recovered files was rewritten.

- `payment-evidence.ts` exports a typed receipt projection, SHA-256 digest, conflict response and decimal collections calculation. It validates transfer evidence, reserves pending amounts and distinguishes completed, open and overlapping refund histories. The extracted code matches the prior inline logic after accounting for exports and formatting.
- `refund-requests.ts` checks cumulative capacity against cash retained after change, legacy returns and all non-rejected requests. Its creation routine inserts a PENDING request and writes the audit on the supplied transaction. The optional reservation ID is audit metadata only. It cannot establish ownership. The comment about two callers is premature. There is one creation call site.
- **Prior production wiring exceeds a standalone utility change.** `finance.service.ts` already imports both files. They participate in billing, settlement, transfer verification, request creation, decisions and execution. The CASHIER path validates the request and locks the bill and payment before calling creation without a reservation ID. Decision and execution also check capacity. No cancellation call site, customer money endpoint, payment FK, or reservation execution branch exists. A future caller passing metadata alone would risk false provenance. Existing bill lock queries would be unsafe with a null bill ID. The recovered source was preserved and tested as found.
- The recovered extractions have complete imports and exports and no unfinished TODO or type failure. Passing unit checks do not prove live equivalence to the old build. The new evidence module has no production consumer, no database client instance, no mutation code and no generated schema dependency on a new field.

### Additions in this continuation

Only the six new files below were added. The original short status remains identical because all additions sit under existing untracked directories. The full inventory becomes 172 paths, with 28 modified, 18 deleted and 126 untracked. No original entry was removed.

- `backend/src/modules/finance/reservation-deposit-evidence.ts`
- `backend/src/modules/finance/tests/reservation-deposit-evidence.spec.ts`
- `backend/src/modules/finance/tests/bill-refund-helpers.spec.ts`
- `docs/reviews/reservation-payment-link.example.sql`
- `docs/reviews/roms-phase1-reservation-payment-link-proposal.md`
- `docs/reviews/roms-phase1-payment-link-recovery-report.md`

## B. Payment-link proposal

[Technical design](roms-phase1-reservation-payment-link-proposal.md) · [Unapplied example SQL](reservation-payment-link.example.sql)

Today every Payment requires a Bill and every Bill requires a dining session. PENDING, unallocated reservations eligible for cancellation have no such session. The proposed exclusive nullable FKs preserve bill ownership and support a direct reservation owner with a stable collection key. The design compares a shared owner table, polymorphic keys and a link table. No conversion or inferred historical matches are allowed.

The isolated assessment requires a successful eligible owner cancellation and an explicit exclusive reservation receipt. It proposes 100% of proven collected value after change with no fee. It flags unlinked PAID records, prior returns, ambiguous evidence and incompatible totals. A proposed amount has no financial effect. A future integration would reuse the same RefundRequest and audits, protect retries by stable identity and locks, require MANAGER decision and require a separate CASHIER execution. Original receipts and histories stay intact.

Outstanding design decisions include collection operation identity, provenance and visibility for cancellation-origin requests, reconciliation of late or split payments, provider retry guarantees and handling deposits on later dining bills. The example cannot make old bill readers, bank-verification locks or broad analytics queries safe by itself.

## C. Permission migration review

[Exact unchanged SQL](20261218140000_phase1_role_permissions.sql) · [Both complete matrices and 39 individual removal explanations](roms-phase1-permission-migration-review.md)

**Offline review passed against the saved evidence. Unapplied.** The SQL is 7,931 bytes with SHA-256 `4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366`. All 50 permission definitions survive. The persisted matrix in the earlier review is a historical isolated snapshot. No fresh database state is asserted.

| Role | Saved | Allowed by source before | Proposed | Removed | Added |
|---|---:|---:|---:|---:|---|
| ADMIN | 40 | 3 | 3 | 37 | None |
| MANAGER | 36 | 34 | 36 | 2 | REFUND_APPROVE, PAYMENT_VERIFY_TRANSFER |
| CASHIER | 13 | 13 | 14 | 0 | REFUND_EXECUTE |
| WAITER | 13 | 13 | 13 | 0 | None |
| CHEF | 11 | 11 | 11 | 0 | None |
| CUSTOMER | 6 | 6 | 7 | 0 | RESERVATION_CANCEL_OWN |
| **Total** | **119** | **80** | **84** | **39** | **4** |

- Reconstructed the [saved pre-Issue-A grants](../roms-phase1-final-acceptance-report.md) plus the two verified MANAGER assignment grants. Compared 300 prior and 300 target cells to the SQL constants, Markdown and current pure mapping functions. The SQL predicates and VALUES list independently reproduce the target. Four additions alone would produce 123. All 39 removals equal previously stored mappings already denied by `permissionAllowedForRole`. The guard requires both that policy and actual stored grants. The editor checks the same policy. No unrelated effective loss was found.
- ADMIN keeps only ADMIN_USER_MANAGE, PERMISSION_MANAGE and ROLE_MANAGE. No restaurant financial authority remains. The 37 removals are `ANALYTICS_VIEW`, `ATTENDANCE_CHECKIN`, `ATTENDANCE_CORRECT`, `ATTENDANCE_SELF`, `ATTENDANCE_VIEW`, `BILL_CREATE`, `BILL_VIEW`, `INVENTORY_MANAGE`, `INVENTORY_VIEW`, `KITCHEN_MANAGE`, `KITCHEN_VIEW`, `LEAVE_APPROVE`, `LEAVE_REQUEST`, `MENU_AVAILABILITY_MANAGE`, `MENU_MANAGE`, `MENU_VIEW`, `ORDER_CANCEL`, `ORDER_CREATE`, `ORDER_VIEW`, `PAYMENT_PROCESS`, `PROMOTION_MANAGE`, `RECIPE_MANAGE`, `REFUND_APPROVE`, `REFUND_EXECUTE`, `REFUND_PROCESS`, `REPORT_VIEW`, `RESERVATION_MANAGE`, `RESERVATION_VIEW`, `SESSION_MANAGE`, `SESSION_VIEW`, `SHIFT_MANAGE`, `SHIFT_VIEW`, `STAFF_MANAGE`, `STAFF_VIEW`, `TABLE_MANAGE`, `TABLE_STATUS_UPDATE`, `TABLE_VIEW`.
- MANAGER loses only `BILL_CREATE` and `PAYMENT_PROCESS`, direct cashier operations already excluded. All 34 effective rights remain, including both assignment rights, bill oversight, refund processing, promotions, REPORT_VIEW and ANALYTICS_VIEW. STAFF_MANAGE becomes unassigned. No current controller requires it. Check external consumers and older binaries before rollout.
- CASHIER cannot approve or verify. Service checks also reject self-review and own transfer verification after a role change. Execution requires documented MANAGER approval. CUSTOMER retains all six prior grants and gains only owner cancellation with role, ownership, state and time checks. WAITER and CHEF have byte-equivalent code lists.
- SQL uses one forward transaction, a local lock timeout, the Admin advisory lock 554492013 and catalog and mapping table locks. It checks exact catalog and baseline, deletes only the 39 specified obsolete mappings, inserts four role and code pairs and checks counts and the entire resulting matrix before commit. No DDL or permission definition changes. The existing composite PK and FKs protect references. The two modeled sets have 119 and 84 distinct pairs, all known. The earlier read-only projection reported no orphans. This run did not execute any SQL.
- The SQL checks 12 finished migrations and the Issue A digest. It leaves the remaining checksums and target identity to preflight. Verify the designated isolated identity, all checksums, no failed or pending unrelated migration, current rows and locks just before any approved deployment. A different history, including another migration landing first, requires a fresh review. Approval must cover the 39 deletions as well as all four grants. On failure inspect transaction and history before retry. After commit use a separately approved forward correction. Never blindly reinstate administrative financial authority or attempt to undo actual money movement by reverting permissions.

## D. Verification

Backend commands ran from `E:\DACN2\backend`. Tests used local values and mock transactions. Counts overlap. Only the final runs cover all current cases.

| Command or check | Result | Exit |
|---|---|---:|
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/finance src/modules/workflows src/auth src/modules/admin src/prisma` | Initial 233 passed in 11 files. Final 235 passed in 11 after two additional conflicting-transfer checks. | 0 both |
| `pnpm exec vitest run --no-cache --configLoader runner` | **512 passed in 32 files**, including the 235 above. | 0 |
| `pnpm exec tsc --noEmit --incremental false` | Backend no-emit passed before and after the last cases. | 0 both |
| `node node_modules/typescript/bin/tsc --noEmit --incremental false` in `E:\DACN2\frontend` | Frontend no-emit passed. | 0 |
| [Local Prisma validation](#offline-validation-commands) | Existing schema valid. No project configuration, DB URL or client generation. | 0 |
| [Offline permission comparison](#offline-validation-commands) | Both matrices, source policy, catalog, changes, rationale and digest matched. | 0 |

The 30 proposal cases exercise ownership, cutoff, replay, split captures, missing proof, wrong or dual owner, cash change, bank verification, conflicting transfers and prior history. Three additional service regressions check the original bill request fields, audit payload, net capacity and propagation of audit failure. The existing finance, closure and workflow suites exercise role checks, locking order, decisions, executions, settlement and cancellation. A mock rejection demonstrates error propagation only. No live rollback, payout or lock race is claimed.

No server, HTTP, live PostgreSQL, migration rehearsal, seed, persistent fixture, payout, provider, production build or browser run was attempted. Those would exceed this offline review or depend on undeployed changes. Earlier live and build evidence predates the fifth file difference and cannot certify these exact sources.

<details>
<summary>Final backend test files and counts</summary>

| Test file under backend | Passed | In focused run |
|---|---:|---|
| `src/auth/tests/auth.service.spec.ts` | 5 | Yes |
| `src/auth/tests/permission.guard.spec.ts` | 13 | Yes |
| `src/auth/tests/roles.guard.spec.ts` | 3 | Yes |
| `src/modules/admin/tests/admin.service.spec.ts` | 40 | Yes |
| `src/modules/analytics/tests/analytics.controller.spec.ts` | 8 | — |
| `src/modules/analytics/tests/date-range-query.dto.spec.ts` | 9 | — |
| `src/modules/analytics/tests/date-range.util.spec.ts` | 11 | — |
| `src/modules/analytics/tests/dish-profitability.controller.spec.ts` | 4 | — |
| `src/modules/analytics/tests/dish-profitability.service.spec.ts` | 12 | — |
| `src/modules/analytics/tests/revenue-analytics.controller.spec.ts` | 5 | — |
| `src/modules/analytics/tests/revenue-analytics.service.spec.ts` | 7 | — |
| `src/modules/analytics/tests/revenue-consistency.spec.ts` | 1 | — |
| `src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts` | 14 | — |
| `src/modules/analytics/tests/revenue-trends.service.spec.ts` | 13 | — |
| `src/modules/attendance/tests/attendance-records.spec.ts` | 5 | — |
| `src/modules/attendance/tests/attendance.service.spec.ts` | 36 | — |
| `src/modules/catalog/tests/catalog.service.spec.ts` | 6 | — |
| `src/modules/finance/tests/bill-adjustments.spec.ts` | 16 | Yes |
| `src/modules/finance/tests/bill-refund-helpers.spec.ts` | 3 | Yes |
| `src/modules/finance/tests/closure.service.spec.ts` | 43 | Yes |
| `src/modules/finance/tests/finance.service.spec.ts` | 46 | Yes |
| `src/modules/finance/tests/reservation-deposit-evidence.spec.ts` | 30 | Yes |
| `src/modules/inventory/tests/inventory.service.spec.ts` | 2 | — |
| `src/modules/operations/tests/lifecycle-locks.spec.ts` | 8 | — |
| `src/modules/operations/tests/operations.service.spec.ts` | 18 | — |
| `src/modules/operations/tests/order-preparation-concurrency.spec.ts` | 7 | — |
| `src/modules/operations/tests/qr-rate-limit.guard.spec.ts` | 5 | — |
| `src/modules/operations/tests/qr.service.spec.ts` | 46 | — |
| `src/modules/operations/tests/serving.service.spec.ts` | 33 | — |
| `src/modules/operations/tests/waiter-assignments.service.spec.ts` | 27 | — |
| `src/modules/workflows/tests/workflows.service.spec.ts` | 25 | Yes |
| `src/prisma/seed-role-permissions.spec.ts` | 11 | Yes |

</details>

## E. Phase 1 status

| Work | Evidence and gate |
|---|---|
| Issue A · assignment management | Previously deployed and accepted on the isolated target according to saved records. Local migration hash `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc`. No rerun. Unit regressions passed. |
| Issue B · financial closure and refunds | Current source uses actual captured amounts after change and proven returns against the adjusted bill. Open requests, shortfalls and inconsistent evidence block closure. Completed or rejected history alone does not. REFUNDED is evaluated from evidence. Manager decision and Cashier execution still need stored grants and live acceptance including replay and concurrent requests. |
| Issue C · transfer verification | Current source limits verification to an independent MANAGER with matching official evidence. Missing or ambiguous proof stays pending. Deployment and live success, definitive failure, denial and concurrency checks remain. |
| Issue D · owner cancellation | Existing source and unit tests cover owner, status and inclusive five-hour checks. The grant and live cancellation tests remain outstanding. **100% of a successfully collected deposit, with zero fee, is approved policy.** Reliable ownership, request creation from cancellation, approval, actual execution and end-to-end evidence remain unimplemented for deposits. |
| Permission deployment | Reviewed separately and unapplied. Requires exact target and checksum approval, fresh preflight, postconditions and real permission tests with all six roles. |
| Payment ownership | Design, SQL example and isolated utility only. Requires separate decisions, schema and integration approval, client compatibility work and end-to-end acceptance. |
| Frontend | TypeScript passed. No changes or new browser verification. |

**Phase 1 cannot close.** Also require reconciliation of in-flight financial records, review of reporting scope, actual atomicity and idempotency under concurrent writes, test cleanup evidence and a verified build of the approved final sources.

## F. Approval gates and preservation

No schema modification or application, migration generation or execution, database connection or mutation, container operation, seed, backfill, grant change or test fixture write occurred during this continuation. Both SQL artifacts remain outside migration discovery and unapplied. No runtime integration, branch switch, staging, reset, cleanup, stash, commit, push or Phase 2 work occurred. Await separate owner approval for any schema change or deployment.

The starting snapshot covers 1,002 files including 321 compiled backend outputs, 40 generated Prisma files, 58 frontend files, 413 reference files and all six files in the Batch 9.5 preparation directory, including its three artifacts. Checks exclude Git internals, dependency trees outside that preparation directory, Next output and the prior scratch web build. All initial hashes, existing migrations, schema, environment files, original Git entries, HEAD and tracked diff digest are preserved. The prior build source was read for comparison.

## Original short status

Exact `git --no-optional-locks status --short` output at recovery, also unchanged at the end.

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
 M backend/src/modules/analytics/analytics.module.ts
 M backend/src/modules/analytics/dish-profitability.controller.ts
 M backend/src/modules/analytics/revenue-analytics.controller.ts
 M backend/src/modules/analytics/tests/revenue-analytics.controller.spec.ts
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
?? backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/
?? backend/prisma/migrations/20261215120000_batch2_permissions/
?? backend/prisma/migrations/20261215130000_batch2a_permission_policy_hardening/
?? backend/prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/
?? backend/prisma/migrations/20261217100000_batch7_billing_refunds/
?? backend/prisma/migrations/20261218100000_batch8_attendance_shifts/
?? backend/prisma/migrations/20261218110000_batch8_attendance_exceptions/
?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/
?? backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/
?? backend/src/auth/decorators/permissions.decorator.ts
?? backend/src/auth/guards/permission.guard.ts
?? backend/src/auth/permission-policy.ts
?? backend/src/auth/tests/permission.guard.spec.ts
?? backend/src/generated/prisma/models/RefundRequest.ts
?? backend/src/generated/prisma/models/TableWaiterAssignment.ts
?? backend/src/modules/admin/
?? backend/src/modules/analytics/tests/analytics.controller.spec.ts
?? backend/src/modules/attendance/
?? backend/src/modules/catalog/
?? backend/src/modules/finance/
?? backend/src/modules/inventory/
?? backend/src/modules/operations/
?? backend/src/modules/workflows/
?? backend/src/prisma/seed-role-permissions.spec.ts
?? backend/src/prisma/seed-role-permissions.ts
?? backend/test/
?? docs/
?? frontend/src/screens/manager/
```

## Expanded recovery inventory

<details>
<summary>All 166 original paths with status and resumption hash where applicable</summary>

The first two columns of the text below reproduce `git --no-optional-locks status --short --untracked-files=all` and the path. The final field records the initial file SHA-256. A prior deletion has no working file. Git groups the read-only reference as a nested repository.

```text
 M backend/.env.example  f0437836bd408fbe63548b4c2d14ac5d5990d56f45fe475b9dff74079aa73e6d
 M backend/prisma/schema.prisma  ff372d96eaa9cd8cdb9041883710b43f5891a92e5e72afe74c74fdb269af9ba4
 M backend/src/app.module.ts  cb126478f1d2faa11d347e50524a4a2e2b28ee23632e3eac597f37189e483207
 M backend/src/auth/auth.module.ts  e1e0ba714d79c4af5a6d2c2d9a2694617319cd2e543b4bc1208c3358c37ab801
 M backend/src/auth/auth.service.ts  c794bfb080166566404d5f19ffc1315da3af9d4c84d58f4ec2a3bce4de63081e
 M backend/src/auth/tests/auth.service.spec.ts  18bfc557aad44e1fa6caa3f4eb2c00a619227248a5e5f274dc6ecac99e252c70
 M backend/src/generated/prisma/browser.ts  1ac2f848c955b5def7259e11355f9b59dd192913ae089225cf1ae69c76d213ed
 M backend/src/generated/prisma/client.ts  02d9cb800f5e8eb6985e906ad2d039ae9ee6fbec8f1bff9a05634cb627b0fcf8
 M backend/src/generated/prisma/commonInputTypes.ts  1caff6af052f62fa1a7b9c2325f62634d523d0621c634ea6ad3f9b57de04d637
 M backend/src/generated/prisma/enums.ts  bf8560fecb10704331417fb8b4bfdbde8f60375bdf4e74d48f8cbb81553ae953
 M backend/src/generated/prisma/internal/class.ts  47ac558e6245968131d47af55e6120cd391f37c39afde1d808c90cb33332e620
 M backend/src/generated/prisma/internal/prismaNamespace.ts  dcd17242697a5fe597eb52f92def84e3266b91aa65791ddca5bebcceda969264
 M backend/src/generated/prisma/internal/prismaNamespaceBrowser.ts  e6c8b83f509fa36a4e648fbd1f3c177401eb8f50cbdf746444a0713574b5b63e
 M backend/src/generated/prisma/models.ts  1d91fcacbdae1c5f9b989922650168f66481002453567e7a25d1c66ec992ebd7
 M backend/src/generated/prisma/models/Attendance.ts  445ad205665070a6bb7489f170517dd4e7c31f58ccc1b55a8d3e7f196d242948
 M backend/src/generated/prisma/models/Order.ts  ecb2371425ef7c059827893acd80ebfc8e2a5d6e52e11dd77c6fd14fcd28d96a
 M backend/src/generated/prisma/models/Payment.ts  8d32acd59c6b22ed36a15648f44c639339b92707eb6215791f1788c1a8bb874f
 M backend/src/generated/prisma/models/ShiftAssignment.ts  a24e3940ebced67ad59d089bec99c856e3a707d543bdddd9b7a7da60a4517d7f
 M backend/src/generated/prisma/models/Table.ts  822762d12f23a243bc88ecac9689eaef64a115e8e1caf822b4113a1b0d1ba1f0
 M backend/src/generated/prisma/models/User.ts  721d3dfb43eff9d5fab2ee3e775865fd19ca00e342154fb78975bb7f70fe36ca
 M backend/src/modules/analytics/analytics.controller.ts  d372a66ba899319f2ed96ac0f6eedf47503293f2bd536479ea08ba5cd6e8f6c0
 M backend/src/modules/analytics/analytics.module.ts  68d5a8917f039f51dfcfa3fc5c6700f4a3099fd6863c3583716576d8294397ed
 M backend/src/modules/analytics/dish-profitability.controller.ts  45ea2135e8837bcc516d19b52f7a7b40eb67ab6300e37130258f33881e57c492
 M backend/src/modules/analytics/revenue-analytics.controller.ts  2d01b483d0dea91e72f363979118a1d770f2b08ec9b152e2621457a08517f7a4
 M backend/src/modules/analytics/tests/revenue-analytics.controller.spec.ts  3653e5a3631a0dc7ffff0a5c501dfde9d335298c26786fa9c6eac2c994578d39
 M backend/src/prisma/seed.ts  cc426f2f5bd97e233e0aed887169c535dd1fe17f36b651a2b0169210b793fc42
 M frontend/App.tsx  7e88db45b3d24ce30f4461ed25b71fa258f10a24a2f3c3a8f4814f8feba43ee8
 M frontend/src/components/AuthPromptPanel.tsx  999abc5a0cb3fd09100fe910ccf7ca6b249ad8438c2cc4e28b5b38116b36feea
 D frontend/src/screens/account/AccountViews.tsx  [already deleted]
 D frontend/src/screens/ai/AnomalyDetectionScreen.tsx  [already deleted]
 D frontend/src/screens/ai/DemandForecastingScreen.tsx  [already deleted]
 D frontend/src/screens/ai/InventoryOptimizationScreen.tsx  [already deleted]
 D frontend/src/screens/ai/OverviewScreen.tsx  [already deleted]
 D frontend/src/screens/ai/ProfitabilityAnalysisScreen.tsx  [already deleted]
 D frontend/src/screens/ai/RecommendationEngineScreen.tsx  [already deleted]
 D frontend/src/screens/ai/RevenueAnalyticsScreen.tsx  [already deleted]
 D frontend/src/screens/ai/RevenueForecastingScreen.tsx  [already deleted]
 D frontend/src/screens/ai/profitabilityDateRange.ts  [already deleted]
 D frontend/src/screens/ai/shared.tsx  [already deleted]
 D frontend/src/screens/operations/FinanceManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/InventoryManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/MenuManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/OrderManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/ReservationManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/StaffManagementScreen.tsx  [already deleted]
 D frontend/src/screens/operations/TableManagementScreen.tsx  [already deleted]
?? Roms_6roles/  [reference directory]
?? backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/migration.sql  9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732
?? backend/prisma/migrations/20261215120000_batch2_permissions/migration.sql  ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78
?? backend/prisma/migrations/20261215130000_batch2a_permission_policy_hardening/migration.sql  19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac
?? backend/prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/migration.sql  84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774
?? backend/prisma/migrations/20261217100000_batch7_billing_refunds/migration.sql  4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266
?? backend/prisma/migrations/20261218100000_batch8_attendance_shifts/migration.sql  35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95
?? backend/prisma/migrations/20261218110000_batch8_attendance_exceptions/migration.sql  e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d
?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql  8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00
?? backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql  bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc
?? backend/src/auth/decorators/permissions.decorator.ts  29c1dde737df153a33b97deddb241efe6bb239f324281b3064e05ce1aed679c5
?? backend/src/auth/guards/permission.guard.ts  977bb06acd8d5909802f565ddb81e2da57dc114651f6c060d8893dde381f630d
?? backend/src/auth/permission-policy.ts  261cfb449f2bda2c582b09621b518b081884251c5713e762329f68e8acda99fd
?? backend/src/auth/tests/permission.guard.spec.ts  72b43930e7a90e3da091df393ac68333c34fe2125d20c54081abb06d98057064
?? backend/src/generated/prisma/models/RefundRequest.ts  6481e90a16cf4ba061a551124bedf1fb7fe80bb7b106153bb3eb8d9448da6a79
?? backend/src/generated/prisma/models/TableWaiterAssignment.ts  1f4b0b8276ab4a898736acb7ca94dc2fa762d92868df49f6bd0d4541455161bb
?? backend/src/modules/admin/admin.controller.ts  a89c3fda8d74aa27f94c47d00ad631e506e2d9569e97bda040ec8b3122b30335
?? backend/src/modules/admin/admin.module.ts  dd568c0952badf55623e61b5c3fda1823f261e03e2bb2af760ca06bf203e94c4
?? backend/src/modules/admin/admin.service.ts  bee09bee785d71fd4512b98075ba7809d5de68672a003dc82eeb6420b63f4990
?? backend/src/modules/admin/dto/admin.dto.ts  de98a2fa34f1f314663309fb4f7f64702a6eb3d94c42d6a8f13ecfa62b5f1863
?? backend/src/modules/admin/tests/admin.service.spec.ts  fd24a0d3fdf77f3f19edf1ee289ee74337eae874155a0d71b43283f504af5ed6
?? backend/src/modules/analytics/tests/analytics.controller.spec.ts  cab94b9168dd6698f6919acb51a15973d62a9a56012c7463332273732d1fbfb6
?? backend/src/modules/attendance/README.md  1a9e5fda4c89a5dc9f228454eec7fbbf0359f0dc157abb77a016280016c6b84d
?? backend/src/modules/attendance/attendance-policy.ts  4b004d1ee09f3175af81e02c38ee7c0a7aa7fab29f2dd2000eeafc1f1ea7e417
?? backend/src/modules/attendance/attendance-records.ts  5e0ddb6a90014552b1b29d26d20c35075b51f74377303585493089bd361a62a2
?? backend/src/modules/attendance/attendance.controller.ts  a640e1da5f6f9f541d3833fbeef8ad690ed7e9290bcd0d359304ea3d392863a2
?? backend/src/modules/attendance/attendance.module.ts  d43ba3f96b910ae7056baf44d563c28caf9cebe92c0ff99aabe9362578a9956d
?? backend/src/modules/attendance/attendance.service.ts  6f25294d61d1b2bde093d00718ca538aa1c178f05251a49a416962b29fb7dc8c
?? backend/src/modules/attendance/dto/attendance.dto.ts  a5194d86cc63bd30bdcbd634193514b9dc37742bdd5893fa0e1ae9581b8c45ca
?? backend/src/modules/attendance/tests/attendance-records.spec.ts  832b9f82ef851ccb14a4efc37dc6a8e729ff1336643258e9acbb7c6dfc0b589e
?? backend/src/modules/attendance/tests/attendance.service.spec.ts  fdb9ced001e60112120c9bc9be6e514f0d974043520b5a4de87b1052fbaba999
?? backend/src/modules/catalog/catalog.controller.ts  c59fb68d7f4c16e61e5cba885a24e970356ca96fe3e31b94de92162654b70337
?? backend/src/modules/catalog/catalog.module.ts  edf42c36b97a47aa997d817e9c56e333744e82b6515fc608823000b62e9d9d64
?? backend/src/modules/catalog/catalog.service.ts  1db1eebf08adf1fc844ec544737b814a7fe4289f73460fedcd072b858ba0842e
?? backend/src/modules/catalog/dto/catalog.dto.ts  d4cc003037a2804dfc596ff51bcac7334fa728b8c92af579abb78b636d423bdb
?? backend/src/modules/catalog/tests/catalog.service.spec.ts  3fc2b9dd301de66ee6888f900027839758facd5942e0cf0b108db4ba7295a721
?? backend/src/modules/finance/bill-adjustments.controller.ts  6db314530a847bcec8a354803538016aef53ec735b9f5bdf1371d9760f562d88
?? backend/src/modules/finance/bill-adjustments.service.ts  17950b4d724ddfdd8ea4639f4f958c10a2903cb7e7955b082b10f9d03cc39d19
?? backend/src/modules/finance/dto/finance.dto.ts  3627da8847e31edf604618ffd95f51ad904113543737505a9231049776421233
?? backend/src/modules/finance/finance.controller.ts  8d4eb4163888a9a567bcd65e91adfeeaf1babb96bea778598c63f6f459d01cf9
?? backend/src/modules/finance/finance.module.ts  4d4c8793c0db37f5478a0a1614bf9fe4fd402d52d267ec15d0a67a39ce9eec83
?? backend/src/modules/finance/finance.service.ts  14b751c44df652af0c5071fb0e46193d38d25ae5192d0817dc2b979487cba2bf
?? backend/src/modules/finance/payment-evidence.ts  c837ed2679a7b3a77e2cf639b396b590dc3f52ad73cb9473e3e2630ced11eea7
?? backend/src/modules/finance/refund-requests.ts  7850bfee4f2bf1e42dd552cc63edeee1f3bc3a2e3f2513c81d262c852a713e6a
?? backend/src/modules/finance/tests/bill-adjustments.spec.ts  eaf407d5e1e8221ec0e883cd1b78f91c5d4bfc37c5fd4c8c94be387d53bc10ec
?? backend/src/modules/finance/tests/closure.service.spec.ts  af4e66c257576ea56c6d10fa7c85556a4c1bf4f709ed769cf519f448f40563f8
?? backend/src/modules/finance/tests/finance.service.spec.ts  9ce5033a77e96c50c8f4949da2402dcbd3ae61a83fdd63b523074352219dacae
?? backend/src/modules/inventory/dto/inventory.dto.ts  b3d5aaaa2833ff7ee6787c38c676393916ee3cb5893dd921149d7e8d7b1876b4
?? backend/src/modules/inventory/inventory.controller.ts  1ddc925fb612aace416a09c73b7b61a449653639bacd66aba4280541bbda4186
?? backend/src/modules/inventory/inventory.module.ts  1b04ad0ef0b088babcf679419d2fdb7af607535dd26ebfdc1544817a9b805d7e
?? backend/src/modules/inventory/inventory.service.ts  88743010e1b567c0a9e72400346dbeef9e683411a64f4529fda247d25d139c28
?? backend/src/modules/inventory/tests/inventory.service.spec.ts  560a0eb46839a7054987ced112729f820e2c57b9aa0a63cca320befbd55c21fd
?? backend/src/modules/operations/dto/operations.dto.ts  ec59a92c9348a837ec8ab58a3d73d21f11f97b9fe153e6993cdf88dcfd637845
?? backend/src/modules/operations/dto/qr.dto.ts  dc3cf207a4b62827b51062ae17878000335913ee7bfc213c01ed0fae783793c0
?? backend/src/modules/operations/guards/qr-rate-limit.guard.ts  01d74b3508f1015094956cda888846261d61dd8d497e113b15e6b7286fa6885e
?? backend/src/modules/operations/lifecycle-locks.ts  7b49abe34b24f960f942f247ebd2c5d622c23858127dc6b616cee8508fe2d96c
?? backend/src/modules/operations/operations.controller.ts  5985eaf671445ebd20efd850aa8a38c20aafa0d26bcdbae081a0f92463fc2041
?? backend/src/modules/operations/operations.module.ts  53fb2235f09a445e1101c2745c889384d5010e0750358bbd218f51c83209e5c3
?? backend/src/modules/operations/operations.service.ts  57d20893f7ffedf7ad2f9556570e7f8019fde8028fec76b6f332e3593451b727
?? backend/src/modules/operations/qr-token.ts  565e6abfad37babf9462e3df83d4f77d37c6472b8624541a388de8eba603db5d
?? backend/src/modules/operations/qr.controller.ts  65b856e5f57a482fc662d17021857f3466cdf899f914092c8f30cb386c0571ac
?? backend/src/modules/operations/qr.service.ts  2c03ef39f7a507096193669894d928b519eeb18a0702de77646726c694094a83
?? backend/src/modules/operations/tests/lifecycle-locks.spec.ts  9852be8e7b3fe007e9bdd387bce91ebc3217e8d57a2de5c0cd8de98f83858e2d
?? backend/src/modules/operations/tests/operations.service.spec.ts  b8baa612978a4d4fdcdc403517bc6a82438047998538928a3a5377c3c95a014d
?? backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts  4b47f3e62d1f118af16f21a364b2965496867832663c838e18bb44565c44f5f6
?? backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts  f589e679766cf5d6c7433ad79b1248b9c6f9da8709a3a493334fc8df3d584d0a
?? backend/src/modules/operations/tests/qr.service.spec.ts  e1faa916ee7ba4fd414bafa70e4cbf24e022251ca2f09e447c05e6a5664b2112
?? backend/src/modules/operations/tests/serving.service.spec.ts  c7da27bfdcb1870f521ff0411fa7840b5437889acae04cf7a470b76eec051810
?? backend/src/modules/operations/tests/waiter-assignments.service.spec.ts  5b0b3430812549a0f3f952b167b8f03c298164e071516214f572ff271e205d8c
?? backend/src/modules/workflows/dto/workflows.dto.ts  b0330584a4641034b79467bdcc5cfc36c0da5f9fdff31bfc1c8bac93761a1324
?? backend/src/modules/workflows/manager.controller.ts  2d6cc2e44405038648a226a19fc40335021a76cf41abd2cb62e44f588a185e71
?? backend/src/modules/workflows/manager.service.ts  5607eb54b9c7e0d81fa80a26f9f29093467e22a95ffe1abc1f566c5149f00057
?? backend/src/modules/workflows/tests/workflows.service.spec.ts  bcd80d8d750052eefd6c6c0900adf05eb9081664673f78362c3c2955691ad39b
?? backend/src/modules/workflows/workflows.controller.ts  547b6819164b3f6462c1ebf1cf7fb6616c2029fb5e6cd1b243bd5becb04d26a0
?? backend/src/modules/workflows/workflows.module.ts  52705fbb2b0c3562827c3be536df88c3dd7549cf72319b8dc3e5ea1e1a9b5d26
?? backend/src/modules/workflows/workflows.service.ts  9894d999b83a89d31192dba968fb56b9681c65c76fa1d626f6978682f901710c
?? backend/src/prisma/seed-role-permissions.spec.ts  035548600733b5020026288ed386c7954a3022e66e1d09227b6f40d45b4f7137
?? backend/src/prisma/seed-role-permissions.ts  47aa46e4c7b51f73b9cbe7ddf86605ac61aed36591dc01998b1f73dd5d26eb6d
?? backend/test/phase1/build.mjs  783075c4fdc8265726d01faa172d58a2cebacb31fe34d4fcebb3bf3a9f9e2a21
?? backend/test/phase1/preflight.mjs  09c8717e8c119cdcc728851d43a76ccc4563a4bca86794d05df3c37352f97a00
?? backend/test/phase1/runtime.mjs  75d544a881a81c29d4fb7190a894a1c37d1c2a8b878e8ca9e88dee7f35f1ebb3
?? backend/test/phase1/workflows.mjs  0b363789ef5a764a0383fd8a2ba4fe794713054c1091b176ddd7e7a4c7c38a72
?? docs/reviews/20261218140000_phase1_role_permissions.sql  4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366
?? docs/reviews/roms-phase1-permission-migration-review.md  bdcc17417eda054fc19a2480cbbf3fa97e90faec13a072c6b8f3d6f9ed20c9b0
?? docs/roms-batch95-backend-test-report.md  79bc59ded7902f547146897c51f499da8ed6759f966fa6ccffa9ed4082a3b020
?? docs/roms-batch95-batch10-baseline-report.md  6ee08cb22d907aa206832f68957d5388e43e19f05b70d6e67e321747e61fedd2
?? docs/roms-batch95-implementation-plan.md  32b085f52db3b69c9ece4ea263e370e33576bdf77c9fd89d638b1c18beb53f0f
?? docs/roms-batch95-post-stage1-audit.md  7211e5e23085f17b8a3ea1cf5fe0ab7d182cb133a48db0692d6141b4fc7a027e
?? docs/roms-batches-2-9-policy-decisions.md  d560bb1576e023d46c2a2299649c62c3a20e6e1618ca3b0c448bb330abf0db62
?? docs/roms-phase1-batch1b-8-acceptance.md  9b1ceae63c0a7c21ae840a9c57fecf8e38b9a367e56c326a604e556f64e9cc36
?? docs/roms-phase1-batch9-acceptance.md  f899e7e96d631a42df6d551ed989c0cfd5730ed0dcf68921aff81ddb1d7f186e
?? docs/roms-phase1-batch95-acceptance.md  f321c5c8840167103ed178ba68dd52a26f406dc5659a939d0227a90a12c4e90b
?? docs/roms-phase1-completion-report.md  7e89ce1603734a9f1016e76dfe2608ac7b493faaac8806d33f27942e1c832319
?? docs/roms-phase1-final-acceptance-report.md  8f0cf6b30255155e7b2ac2cb62b261893d74c30651e8ef3e96f28e48324c48a4
?? docs/roms-phase1-issue-a-implementation-report.md  98d980d26fb9562bc96cd1410004648bbbd7045d92751e2db79a845238800580
?? docs/roms-phase1-owner-policy-decisions.md  7cbad5a2776da24d7eceaf520f6a6233190227af6c64cc91f7702fb8aa787644
?? docs/roms-phase1-regression-report.md  afe87182e8a63c51c814444a4c80ca1ab60e6e0f6eb9cf2b8925ba48164f1bec
?? docs/roms-phase1-remaining-blockers-implementation-plan.md  740a9794f224f112ef305fe723b6068154f31d09ef5a88d3fd2f99ab58bb8d59
?? docs/roms-phase1-remaining-blockers-review.md  b4d501cde96451c3b5ed5f28f786099693934a34b6969e27d45d7592903b2eab
?? docs/roms-phase1-six-role-api-acceptance.md  c0fd04c8d1a6418517fa0b75f709d236b556126375db1dd0c77085c814c6e88b
?? docs/roms-phase1-stage0-baseline.md  9f689e8763d9bd81753a20101664dff34caa4934274f517498efc7714cf9c0a8
?? docs/roms-phase2-web-handoff.md  923dbc40f71fa8e78e808db914865c45bf80e72bf37bfc657122f16dab641e5f
?? frontend/src/screens/manager/account/AccountViews.tsx  89c9192938393fd2fe822363dfbdf2589afd49026c606a5e7195d98ded2a83a0
?? frontend/src/screens/manager/ai/AnomalyDetectionScreen.tsx  713f423bcd556a88c17e6cf7303b4a58bdec76e7ed2d6c8387b454dd0fc0f604
?? frontend/src/screens/manager/ai/DemandForecastingScreen.tsx  835bbc868bda5d18c6d5a1066707c550a4c0f8432bf5716cd77d63bb206c0efd
?? frontend/src/screens/manager/ai/InventoryOptimizationScreen.tsx  fa6968162f39fb1124d527e38e74b751d58cbd3fbf73ac123a8662fdc7d3f346
?? frontend/src/screens/manager/ai/OverviewScreen.tsx  b7a45930f8960db61bac883a3967f7bde2bc117382147f24ed679a4854104187
?? frontend/src/screens/manager/ai/ProfitabilityAnalysisScreen.tsx  01922b8eb8bd65c728057ff56c5adfa6f4e3da738ecd6d9c79f9604e9eaad0e5
?? frontend/src/screens/manager/ai/RecommendationEngineScreen.tsx  c2a1bb7d55a046830bcb26acf2de8040dd018ca517320236e16aae286f3bc9dc
?? frontend/src/screens/manager/ai/RevenueAnalyticsScreen.tsx  8342d4e43909b8c4f7239ebec556d47189a8d1a876f99ca3a62c97ec47bb9382
?? frontend/src/screens/manager/ai/RevenueForecastingScreen.tsx  1579888f5a2a059ae58e01106b14549c085b1e17d8caf031e994f390a691dbb7
?? frontend/src/screens/manager/ai/profitabilityDateRange.ts  49ec12386455086561d8c0c3e9261850314c705b7fb7e9e22eb35005c4bc4f40
?? frontend/src/screens/manager/ai/shared.tsx  9ae124aff86c10ac12c12e1773b7adfb27fd433c2d20f43a406b2828a707f9d4
?? frontend/src/screens/manager/operations/FinanceManagementScreen.tsx  748f24d52e41a6902b2a89d99ceb8780cc4edfc37b549f125c72536ca5b5ce5c
?? frontend/src/screens/manager/operations/InventoryManagementScreen.tsx  96432eec155889647bd13dd1b3ec811f4ab49efa9c40af4794611c483654ddef
?? frontend/src/screens/manager/operations/MenuManagementScreen.tsx  3c52229178fadf2c6528bc4fd6dce80958466c4fbf1d58aaf9511aa2b06b387f
?? frontend/src/screens/manager/operations/OrderManagementScreen.tsx  6713ad309571e67d670dc18d5923880e2ce04bc91130d73d2b4230b526d0f797
?? frontend/src/screens/manager/operations/ReservationManagementScreen.tsx  a6245b8caf958949d263d256401b80cf424454866473a5e64d0160b3384c3a91
?? frontend/src/screens/manager/operations/StaffManagementScreen.tsx  8e27d7fadfa2f772649c70d11cfdb12b83df5a9008c20cdf8da300bb72514f8f
?? frontend/src/screens/manager/operations/TableManagementScreen.tsx  4bf4651ed3daa7f5f206f1119f272fd8c5583c5f709d64601bc890c3c1522096
```

</details>

## Offline validation commands

<details>
<summary>Exact PowerShell commands for isolated Prisma validation and permission comparison</summary>

Run from the backend directory. The Prisma subprocess received an explicit operating-system environment allowlist and used the schema directory as its working directory. The comparison reads files and imports only pure mapping functions. It does not load the seed entry point.

```powershell
@'
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>/^(path|systemroot|temp|tmp|localappdata|appdata|userprofile|comspec|pathext|windir|homedrive|homepath)$/i.test(k)));
Object.assign(env,{CHECKPOINT_DISABLE:'1',PRISMA_HIDE_UPDATE_MESSAGE:'1'});
const r=spawnSync(process.execPath,[path.resolve('node_modules/prisma/build/index.js'),'validate','--schema',path.resolve('prisma/schema.prisma')],{cwd:path.resolve('prisma'),env,stdio:'inherit'});
process.exitCode=r.status??1;
'@ | node -
```

```powershell
@'
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { buildRolePermissionsMapping } from './src/prisma/seed-role-permissions.ts';
import { permissionAllowedForRole } from './src/auth/permission-policy.ts';
const read=f=>fs.readFileSync(f,'utf8');
const sql=read('../docs/reviews/20261218140000_phase1_role_permissions.sql');
assert.equal(createHash('sha256').update(sql).digest('hex'),'4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366');
const [prior,target,codes]=['prior','target','codes'].map(k=>JSON.parse(sql.split('$'+k+'$')[1]));
const review=read('../docs/reviews/roms-phase1-permission-migration-review.md');
const base=JSON.parse(read('../docs/roms-phase1-final-acceptance-report.md').split('```json')[1].split('```')[0]).database.grants;
base.MANAGER.push('WAITER_ASSIGNMENT_MANAGE','WAITER_ASSIGNMENT_VIEW');
const roles=['ADMIN','MANAGER','CASHIER','WAITER','CHEF','CUSTOMER'];
const catalog=[...new Set([...Object.values(base).flat(),'RESERVATION_CANCEL_OWN','PAYMENT_VERIFY_TRANSFER'])].sort();
assert.equal(catalog.length,50);
assert.deepEqual(codes,catalog);
const desired=buildRolePermissionsMapping(catalog);
const adds=[],drops=[];
for(const r of roles){
  assert.deepEqual(prior[r],base[r].sort());
  assert.deepEqual(target[r],desired[r].sort());
  const removed=prior[r].filter(c=>!target[r].includes(c));
  assert.deepEqual(removed,prior[r].filter(c=>!permissionAllowedForRole(c,r)));
  drops.push(...removed.map(c=>r+' '+c));
  adds.push(...target[r].filter(c=>!prior[r].includes(c)).map(c=>r+' '+c));
  console.log(r,prior[r].length,prior[r].length-removed.length,target[r].length);
}
assert.deepEqual(adds.sort(),['CASHIER REFUND_EXECUTE','CUSTOMER RESERVATION_CANCEL_OWN','MANAGER PAYMENT_VERIFY_TRANSFER','MANAGER REFUND_APPROVE']);
assert.equal(drops.length,39);
const reasons=review.split('## Exact removals and rationale')[1].split('## Before')[0].split('\n').filter(l=>/^\| (ADMIN|MANAGER) \|/.test(l)).map(l=>l.split('|').map(c=>c.trim()));
assert.ok(reasons.every(row=>row[3].length>12));
assert.deepEqual(reasons.map(r=>r[1]+' '+r[2]).sort(),drops.sort());
for (const [heading,matrix,n] of [['## Before',prior,119],['## After',target,84]]) {
  assert.deepEqual(Object.keys(matrix),roles);
  const keys=roles.flatMap(r=>matrix[r].map(c=>r+' '+c));
  assert.equal(keys.length,n);
  assert.equal(new Set(keys).size,n);
  assert.ok(Object.values(matrix).flat().every(c=>codes.includes(c)));
  const rows=review.split(heading)[1].split('\n## ')[0].split('\n').filter(l=>/^\| [A-Z_]+ \|/.test(l)).map(l=>l.split('|').slice(1,-1).map(s=>s.trim()));
  assert.deepEqual(rows,codes.map(c=>[c,...roles.map(r=>matrix[r].includes(c)?'Yes':'\u2014')]));
}
console.log('Passed: 600 matrix cells, 39 removals with rationale, 4 additions, 50 definitions, no duplicate or unknown pairs.');
'@ | node --import tsx --input-type=module
```

</details>
