# ROMS Batch 9.5 through Batch 10: Stage 0 baseline report

Prepared 2026-12-16 for the master execution request. This is a read-only baseline audit plus this requested report. Current implementation progression: **BLOCKED — Stage 1 plan review has not been granted**. Application acceptance, new HTTP workflows, browser tests and builds: **NOT TESTED in Stage 0**.

## Authority, scope and exact gates

The master request and owner-approved business policies govern. The existing [Batch 9.5 plan](roms-batch95-implementation-plan.md) still states `STAGE 1 PLAN UPDATED — AWAITING OWNER REVIEW`. The conversation approved Refund Policy A and requested its documentation update; it did not approve Stage 1 implementation or persistent migration changes. The master request explicitly says to stop before implementation when that review is outstanding. This report is the concrete result for that gate; it does not mark the plan approved.

Stage 0's only allowed new file is `docs/roms-batch95-batch10-baseline-report.md`. Every existing source, test, schema, migration, seed, environment, frontend, compiled/generated output and reference file is protected during this stage. The existing plan is also protected and remains unchanged. No existing changes were reverted, overwritten, staged, committed or pushed. No branch change, reset, clean or stash was performed.

Approval/dependency boundaries:

| Gate | Current state | What it controls |
|---|---|---|
| Stage 1 plan review | BLOCKED: not granted | Source/test implementation may start only after owner review; current request orders a Stage 0 stop before implementation. |
| REFUNDED-payment obligation evidence | BLOCKED: model cannot establish the required general obligation | Do not invent debt, silently allow closure, reject all REFUNDED payments solely by status, or synchronize ledgers. Keep that dependent path incomplete. This is not a prerequisite for independent QR/serving work after Stage 1 review. |
| Persistent writes and fixtures | Separate explicit approval required before the affected write | No fixture/login/rotation/payment/permission mutation is authorized by this read-only baseline. Any later HTTP test setup and cleanup must be concrete and target-verified before requesting the required write approval. |
| Master Stage 3 migration application | BLOCKED: not granted | Prepare the permission migration only after relevant source/test work; show exact SQL, identity, counts, delta and recovery, then wait for explicit approval. No temporary grants or runtime mapping workaround. |
| Batch 9.5 acceptance/Gate 4 recheck | BLOCKED: features/migration/evidence incomplete | Do not declare completion while closure or migration approval remains blocked. |
| Batch 10 web changes | NOT STARTED | Follow the ordered stages and complete the frontend audit before editing UI. Preserve Manager routes, screens, styling and verified contracts. Independently safe work may continue after the applicable review gate, without misrepresenting blocked paths. |

No previously approved role or Refund Policy A choice is being reopened. The exact review request is to approve the existing source/API/transaction/permission plan for independent QR resolution, Admin QR rotation, WAITER serving and permission-source restrictions, retaining the REFUNDED-dependent closure blocker. The master instruction allows independent capabilities to progress after that review; it does not resolve the missing financial evidence. Full closure readiness cannot be approved merely by changing a status label.

## Git and preservation baseline

- Branch: `main`.
- HEAD: `0de98322747111c55e77456704dbcbe19c7e963c`.
- Starting status: **114 entries: 21 modified, 18 deleted, 75 untracked**. No staged changes.
- The 18 deleted old Manager paths and 18 corresponding untracked `screens/manager` files are pre-existing user work; do not restore or remove them.
- The plan document was already untracked at entry. Updating an untracked file need not change its porcelain status, so preservation also uses content hashes.
- Saved preparation comparison: all **628 protected files**, **40 generated files**, **321 compiled files** verified. Both Admin refreshed files match their refresh receipt; all **319 other compiled outputs** match their original manifest. No unexpected checkpoint difference was detected.
- Stage 0 content snapshot covers **974 existing file/path entries**, including Git-listed files, saved protected/generated/dist paths, read-only reference sources and existing environment/preparation files. Snapshot digest: `be3cfef3b8c93e3af5c565928aeebd4129d16b418a8927725704e9a91e74ba5c`. Secret-bearing file contents and individual environment hashes are not printed.
- A sandbox restriction initially blocked Node's read-only Git subprocess. The same read-only snapshot command succeeded after execution approval; no fallback database or write operation was used.

Relevant SHA-256 values:

| Path | SHA-256 |
|---|---|
| `docs/roms-batch95-implementation-plan.md` | `32b085f52db3b69c9ece4ea263e370e33576bdf77c9fd89d638b1c18beb53f0f` |
| `backend/prisma/schema.prisma` | `e17592b9ca32b49385152249eb4b06ba62193678970a8a9aa9d8e93867e304ad` |
| `backend/src/modules/admin/admin.service.ts` | `219c123ea7ef5e71f4d5c516fe7e29dfcda9661bfa0bae7bd866b4dea0d5d548` |
| `backend/dist/modules/admin/admin.service.js` | `3b26973f07f3d6dfbf431c6b2285d1d6c8278567285aa633f469798c592f03f4` |
| `backend/dist/modules/admin/admin.service.js.map` | `f2d255f34f8ab2c55e211613f17b6d7d09b553c312c7a00959081df962b73677` |
| `frontend/App.tsx` | `7e88db45b3d24ce30f4461ed25b71fa258f10a24a2f3c3a8f4814f8feba43ee8` |
| `frontend/app/page.tsx` | `351d63b1905a551b1ed845e086e5a1289f3485ee880d55026a7cc620911801a7` |
| `frontend/app/layout.tsx` | `8387235d864ae79aa91cbebf994d6d463f6d66553de3fd3848db7dbeb57dc79e` |
| `frontend/src/api/client.ts` | `31b49d17e4521fe6174f4febb8bdbc7b9f6a7eafb83e8421a6de3bcdd5a687f0` |
| `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/manifest-before.json` | `1c1c444be907376bd0c428c2b0ef28f0e2b0040ac59b19b8d20d46a201ddbdba` |
| `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/compiler-preview.json` | `68d3e01114610cd3422be291598314dcc4818438a9de625bef5b721e69e3b19c` |
| `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/declaration-preview.json` | `59d71ee64bc48e1421f6796225170cb05682972c3c962f82448f504c5daca1a2` |

The three preparation files and their directory remain preserved. `Roms_6roles` remains strictly read-only.

## Database identity and migration state: fresh read-only verification

A short-lived Nest application context used the existing compiled AppModule and its actual PrismaService. No HTTP listener, browser, login, token refresh, seed, migration runner or fixture setup was started. Source inspection found the database connection hook and no other application initialization write hook.

The process received an explicit isolated connection URL from the existing isolated credential file without printing the URL/credential. It did not import main.ts or migration configuration and did not load .env. Connection options enforced `default_transaction_read_only=on`; the inspection transaction also set READ ONLY before identity/domain reads. The context closed after inspection. No database record, grant or migration history was written. The main database and historical restore were not connected to.

Verified through the application connection:

| Identity field | Observed |
|---|---|
| Client host/port | 127.0.0.1:55432 |
| Database | `roms_phase2b_test_20261215_131643_38b348` |
| Current role | `roms_test_app_20261215_131643_38b348` |
| PostgreSQL version | 16.15 |
| Database OID | 16389 |
| Cluster system identifier | 7719519442926030882 |
| Cluster name | `roms_isolated_20261215_131643_38b348` |
| Server address | `172.21.0.2/32` |
| Container-side server port | 5432 |
| Superuser | false |
| Transaction read-only | on |

The named container in the master request is `roms_phase2b_pg16_20261215_131643_38b348`. Docker metadata was not queried in this stage; the live PostgreSQL identity fields above were verified independently against the required isolated identity. No assumption was made that backend port 3001 or frontend port 3000 already hosts the desired application; normal HTTP application readiness was not probed.

All **33 baseline table count/fingerprint pairs match** the saved Phase 2C baseline. Ten applied migrations are finished with no rollback marker. Every applied migration checksum matches its local file. None was applied or edited:

| Migration | Applied state | Checksum |
|---|---|---|
| `20261117000000_init_operly_v2` | Finished | Matches local file |
| `20261118131352_add_restaurants_and_branches` | Finished | Matches local file |
| `20261124000000_phase4_operations_and_leave_requests` | Finished | Matches local file |
| `20261215000000_remove_restaurants_and_branches` | Finished | Matches local file |
| `20261215120000_batch2_permissions` | Finished | Matches local file |
| `20261215130000_batch2a_permission_policy_hardening` | Finished | Matches local file |
| `20261216100000_batch4_order_customer_waiter_assignments` | Finished | Matches local file |
| `20261217100000_batch7_billing_refunds` | Finished | Matches local file |
| `20261218100000_batch8_attendance_shifts` | Finished | Matches local file |
| `20261218110000_batch8_attendance_exceptions` | Finished | Matches local file |

The proposed `20261218120000_batch95_serving_bill_closure_permissions` migration is absent and unapplied. No new migration file was prepared during Stage 0. The plan's permission-only SQL remains a review proposal.

Live permission inventory: **49 codes**, **115 role-permission mappings**. ORDER_SERVE is absent; BILL_CLOSE exists and has zero grants.

| Role | Existing grant count | ORDER_SERVE grants | BILL_CLOSE grants |
|---|---|---|---|
| ADMIN | 40 | 0 | 0 |
| MANAGER | 34 | 0 | 0 |
| CASHIER | 12 | 0 | 0 |
| CHEF | 11 | 0 | 0 |
| WAITER | 12 | 0 | 0 |
| CUSTOMER | 6 | 0 | 0 |

Approved future delta remains ORDER_SERVE -> WAITER only and BILL_CLOSE -> CASHIER only: 49 -> 50 permission codes, 115 -> 117 mappings, WAITER 12 -> 13, CASHIER 12 -> 13; ADMIN, MANAGER, CHEF and CUSTOMER unchanged. No mapping was changed.

## Authoritative inputs and evidence inspected

Current inputs: the Stage 1 plan, `docs/roms-batches-2-9-policy-decisions.md`, backend modules/controllers/services/DTOs/guards, schema and migration files, frontend App Router/root/App/client/components/Manager sources and package/config/test inventories.

Available historical evidence was inspected in:

- `backend/node_modules/.cache/roms-admin-recovery-1797352276396/`: review summary and recovery evidence.
- `backend/node_modules/.cache/roms-phase2c-resume-1797352840031/`: review summary, restored baseline fingerprints and integration harness structure.
- `backend/node_modules/.cache/roms-gate4-audit-1797353894045/`: Gate4-report.md, gate-decision.json and 83-endpoint API inventory.
- `backend/node_modules/.cache/roms-batch95-preparation-1797354928105/`: manifest, compiler/declaration previews and targeted artifact-refresh receipt.

This is the existing available Batch 1B–9 lineage represented by schema/migrations/source and accumulated later verification; no new standalone early-batch test receipt is fabricated. Existing reports include historical policy labels superseded by later owner decisions. Source and fresh isolated state take precedence when identifying current implementation. In particular, older documentation saying Batch 2/4/7/8 migrations are pending does not describe this isolated clone's ten applied migrations and says nothing newly verified about protected production/main deployment.

Historical test receipts, not reruns:

| Receipt | Recorded result | Scope/limits |
|---|---|---|
| Admin recovery | 17 focused Admin tests, 42 combined unit tests, 24 HTTP/PostgreSQL cases; zero failures/skips | Counts overlap and must not be summed as unique tests. Exhausting existing active Admins remained unit-only. Recovery compilation was separate. |
| Phase 2C | 113 passed, zero failed/skipped | 109 production-only cases, 3 test-only guard cases, 1 mixed Admin/guard case; 15 Manager cases. Direct fixture assignment and SERVED setup limit end-to-end claims. 220 run-created records cleaned; restored baseline recorded. |
| Gate 4 | 109 unit/controller/mock/date tests passed across 12 files; zero failures/skips | No new HTTP/PostgreSQL or browser tests. Manager verdict PASS WITH ISSUES; overall gate BLOCKED. |

Phase 2C domains include authentication, authorization, Admin, Manager, attendance/shifts/concurrency, ownership, menu, reservations, tables/sessions, orders, kitchen, inventory, billing and refunds. These observations establish tested primitives, not a newly passing complete lifecycle.

## Backend implementation baseline

The saved route inventory has 83 controller endpoints. Current source hashes match that baseline; the refresh changed only the two Admin compiled files. Existing AppModule registers Prisma, Auth, Analytics, Catalog, Operations, Workflows, Inventory, Finance, Attendance and Admin modules. New APIs use JWT plus PermissionGuard; legacy analytics retain their existing RolesGuard rules. PermissionGuard resolves live assignments, requires all specified codes, rejects inactive/missing users and fails closed without permission metadata. JwtStrategy resolves the current user's role from the database.

| Requirement | Current implementation | Assessment and dependency |
|---|---|---|
| Admin advisory lock fix | Both source calls and normal compiled Admin artifact use $executeRaw; receipt/hash match | Implemented; preserve, do not rebuild/overwrite. Existing recovery runtime evidence is historical. |
| Auth login/refresh/logout/me | Existing guarded/auth routes; me returns live profile/permission information | Implemented primitive; current frontend only consumes selected auth helpers. Login/refresh/logout can write, so not probed here. |
| Shared QR customer ordering | Existing customer order creation independently validates exact token, OCCUPIED table and OPEN session; sets Order.customerId | Partially implemented. Individual order reads/cancellation are scoped; no customer-exclusive DiningSession ownership is needed. |
| Customer QR resolver | No resolver controller/service/DTO/limiter | Not implemented; required before real QR entry. |
| Random persistent QR generation/rotation | Unique TEXT token column exists; seed still uses predictable literals and overwrites existing tokens on upsert; no rotation endpoint | Not implemented. Correct future seed source without running it or rotating protected rows. |
| CHEF preparation | Kitchen queue and PENDING -> COOKING -> READY; parent moves to IN_PROGRESS with existing order-row locking | Implemented; no serving access to CHEF may be introduced. |
| WAITER serving | No READY -> SERVED route or ORDER_SERVE definition/grant | Not implemented. Needs source work, approved permission deployment, active assignment and transaction tests. Whole lines only. |
| Assignment enforcement | Existing tables/sessions/orders are scoped to active TableWaiterAssignment rows | Implemented primitive. Assignment provisioning permissions remain unassigned; no grants are implied by serving approval. |
| Billing/payment | Bill creation requires served/completed non-cancelled orders; moves session to PAYING. Cash records successful settlement and bill PAID/partial status | Implemented primitives. Existing fixtures bypassed missing serving; no complete new-order-to-payment proof. Transfer verification remains disabled. |
| CASHIER closure | No bill close route; no session CLOSED/table CLEANING transaction | Not implemented. Basic fields exist; complete acceptance depends on approved permission deployment and financial evidence. |
| Refund Policy A closure behavior | PENDING/APPROVED blocking and completed/legacy non-blocking rules documented; no closure implementation | Not implemented. Already approved policy, not a request to reconfirm. |
| REFUNDED actual-obligation check | No authoritative remaining-obligation/adjustment evidence; legacy refunds and executed requests lack canonical cross-ledger linkage | BLOCKED. Do not import reporting/capacity arithmetic as debt calculation. |
| Cleaning completion | Existing PATCH operations/tables/:id/status accepts AVAILABLE, checks active sessions and waiter assignment, audits changes | Implemented primitive for ADMIN/MANAGER/assigned WAITER. Keep separate from closure; add coordinated lifecycle locking after review. Do not grant CASHIER this permission. |
| Approved permission restrictions | Seed/Admin currently still list BILL_CLOSE as unresolved; ORDER_SERVE absent | Source not yet updated. Future seed/editor must limit the two codes to their approved roles and avoid Admin catch-all inheritance. |
| Reservations, catalog, inventory, attendance, refund APIs | Existing controllers/services/tests | Implemented subsets; do not infer missing deposits/allocation/self-cancellation or accounting synchronization. |

Existing cancellation/preparation share an order-row lock protocol. Session opening, status changes, order submission, billing and future closure need the coordinated lock/retry work in the plan; static inspection is not proof of those new races being solved. Preserve currently tested CHEF/cancellation semantics.

## Current web architecture and reusable pieces

This is the existing Next.js web application, not the reference Vite router:

- `frontend/app/page.tsx` renders the current `frontend/App.tsx` at root `/`. Layout imports global CSS and preserves current metadata/viewport. The application uses 18 Manager screen files and localized React state for navigation, not six URL role routes.
- Existing Sidebar/Header/native web adapter/shared panels/theme/translation helpers supply the visual identity, desktop/tablet/mobile breakpoints and interactions. Their static profile and cosmetic branch selector do not establish live identity or a multi-branch architecture.
- `frontend/src/api/client.ts` uses NEXT_PUBLIC_API_URL with localhost:3001 fallback, bare JSON, existing localStorage access/refresh/user keys, Bearer requests, coalesced refresh on eligible 401 responses, ApiError parsing and logout/session cleanup. No token values or environment contents were printed.
- AuthPromptPanel uses real login and displays validation/submission/errors, but its copy and usage target Manager/Admin analytics. It is not a six-role login/router solution.
- Only RevenueAnalyticsScreen and ProfitabilityAnalysisScreen have live domain API adapters. Other Manager operations/AI/account screens use imported local data, local state or prototype actions. A local status cycle, refund approval or attendance confirmation is not a server mutation.
- Root/layout/App/Sidebar do not implement application-wide role/permission route enforcement. Backend guards remain authoritative. No dedicated Admin, Cashier, Chef, Waiter or Customer screens/routes exist in this frontend.
- Existing Revenue screen calls overview, trends and sales-breakdown under `/api/v1/analytics/revenue`; Profitability calls `/api/v1/analytics/dish-profitability`. Both preserve date filtering, Asia/Ho_Chi_Minh conventions and current response shapes.
- Current authenticated Manager analytics use JWT plus RolesGuard for ADMIN/MANAGER. Do not redirect them to the broader legacy MANAGER-only AnalyticsController or replace their authorization with a new permission policy.
- Modern analytics DTOs use numbers; operational Prisma Decimal values serialize as strings. Adapt new operational clients locally instead of globally changing Manager payload parsing.

Package source declares Next 16.4.6, React ^19, TypeScript 5.7.3, Tailwind ^4.3.3 and pnpm 12.3.4. No dependencies were installed or updated. The frontend package declares dev/build/start scripts but no lint/test script or component/browser runner setup. next.config.mjs sets `typescript.ignoreBuildErrors: true`: a future successful Next build alone cannot prove type correctness. A separate TypeScript check remains required. Existing frontend incremental compiler output must not be rewritten during this baseline.

### Six-role screen/API baseline matrix

Paths below are existing APIs unless explicitly identified as missing. The matrix records source/contracts and prior evidence, not a fresh role login or browser test.

| Role | Current screen state | Real API primitives | Missing integration/dependencies |
|---|---|---|---|
| ADMIN | No dedicated Admin UI; can authenticate on existing analytics prompt | GET admin/users and users/:id; PATCH users/:id/role and /active; GET admin/roles and /permissions; PATCH admin/roles/:id/permissions; authorized operations/catalog/inventory; Admin refund review/execution | Build scoped views after review; user creation/deletion not present. QR rotation absent. Permission-source restrictions pending. Full permission editor/live Admin exhaustion proof incomplete. |
| MANAGER | Existing shell; Revenue Analytics and Dish Profitability live; dashboard/other operations local | GET analytics/revenue/overview, /trends, /sales-breakdown; GET analytics/dish-profitability; authorized catalog/inventory/orders/reservations/attendance | Preserve all current visuals/navigation/contracts. Operational screens need typed adapters; do not grant Admin user-management or new serving/closure permissions. |
| CASHIER | No dedicated web screens | GET/POST bills, GET bills/:id, POST bills/:id/payments, POST refund-requests, GET refund-requests/mine, authorized table/session/order reads | Real bill/payment/refund views absent. Close route absent and permission unassigned; REFUNDED-dependent closure blocked. Cashier has own request visibility, not Admin-wide refund approval access. |
| CHEF | No dedicated web screens | GET kitchen/queue, PATCH kitchen/order-items/:id/status, catalog availability operation where authorized, order reads | Queue/preparation/ready UI absent. Preserve COOKING/READY only; no CHEF serving. No assumed real-time socket/station/runner APIs. |
| WAITER | No dedicated web screens | GET operations/tables, /sessions, GET orders and orders/:id, POST orders, authorized table status/session opening | Assignment-provisioning policy remains blocked; do not use Order.waiterId as assignment authority. Serving endpoint/grant absent. No customer QR/customer-wide access implied. |
| CUSTOMER | No dedicated web screens | Auth helpers; public catalog; POST customer/orders; GET orders and orders/:id scoped to own customerId; POST customer/orders/:id/cancel; reservation availability/create/mine | QR resolver absent; no takeaway or exclusive session owner. Cancellation only before preparation. Missing reservation allocation/deposit/preorder/self-cancel APIs remain dependencies, not invented controls. |

## Existing defects, unresolved evidence and requirement conflicts

1. **Stage 1 review is outstanding.** Approved business intent is not approval of the exact implementation plan/migration. Stop before application changes as directed by master Stage 0.
2. **Missing bootstrap and rotation.** Seeded tokens are predictable, seed upsert would reset a rotation, resolver/limiter/rotation are absent. Preserve existing rows and never print tokens; fix source after review without running seeds.
3. **Missing serving transition.** READY is not billable parent SERVED. Prior served fixtures do not prove an operational serving API.
4. **Missing closure/turnover.** PAID bill does not close a session. CLOSED and actor/time fields exist; BILL_CLOSE is still unassigned. CLEANING remains a separate lifecycle state before authorized availability.
5. **REFUNDED financial evidence is absent.** Bill finalAmount/status, payment amounts/status and two separate refund histories do not specify what is still owed. Policy A forbids both status-only blocking and assumed settlement. Keep that path BLOCKED; no new formula, ledger bridge or schema workaround.
6. **Plan/master scope distinction.** The plan's model-limitation text stops closure implementation; the latest master specifically requires independent QR and serving work to continue once review permits implementation, and keeps REFUNDED-dependent closure blocked. The master does not supply the missing accounting evidence or make full closure production-ready.
7. **Documentation/source policy lag.** BILL_CLOSE remains in seed/Admin unresolved sets even though CASHIER closure policy is now approved. Other four unresolved permission codes remain unassigned. Update only the approved two-code intent after source review, and never broaden grants through editor/seed catch-all.
8. **Normal compiled output preservation.** Admin's original stale-lock Gate 4 finding is superseded by the verified targeted refresh; do not repeat that repair. Future new source cannot be declared part of normal dist while existing outputs are preserved. Use separately isolated compilation for tests; any production artifact update must respect the protected Admin requirement.
9. **Frontend auth/role boundaries incomplete.** Existing shell is a Manager prototype outside the two live analytics screens. Direct URL/permission navigation, five other roles and operational API adapters are not implemented. No new security/visual behavior was introduced by this audit.
10. **Testing/tooling gaps.** Full Manager browser regression remains NOT TESTED; frontend lacks declared lint/test scripts, and build ignores TypeScript errors. No new runtime success is inferred from static UI or earlier tests.
11. **Accounting/reporting separation.** Executed refund_requests are not synchronized with legacy refunds, while revenue analytics use their existing accounting sources. Do not rewrite Manager analytics or call its reporting formula an outstanding-obligation check.
12. **Read-side effects.** The legacy recommendations GET can create aiRecommendation records. It was not called; do not connect the currently local Recommendations screen by treating that GET as a harmless read.
13. **Known wider scope gaps remain.** Waiter assignment provisioning, transfer verification, reservation self-cancellation/allocation/deposits, split/merge/void/print/card/wallet flows, profile/password/user-creation APIs and additional real-time features cannot be inferred from reference UI.
14. **No zero-total settlement policy.** Current zero-total bills may remain UNPAID with no positive remaining balance for payment; do not silently invent a free-bill settlement path to make closure succeed.

## Batch 9.5 / Batch 10 dependency order

After Stage 1 approval, independent QR resolver/rotation, serving source, seed/editor policy restrictions and unit/mock tests can proceed without resolving refunded-obligation accounting. No migration file should be prepared before the relevant source/test work is complete. Existing permission data must remain untouched pending the separate migration gate.

Actual HTTP/PostgreSQL serving tests cannot claim WAITER ORDER_SERVE success before an approved mapping exists. Direct grants are not an acceptable shortcut. Fixture/login/mutation writes require explicit approval and actual application's full isolated identity proof first. Test reports must mark permission-dependent scenarios blocked rather than fabricating success through mocks or temporary grants.

Run backend regression and reconcile Gate 4 honestly. Then perform the dedicated Batch 10 web audit and identify exact route/component/API files before UI edits. Catalog/reservations/queue/analytics and other existing primitives may support independent integration after the relevant gates, but no frontend button may fake a QR resolver, serving action, assignment grant, transfer verification or closure. A blocked action must explain its unavailable dependency; do not turn off unrelated working Manager views.

The customer -> QR -> owned order -> CHEF READY -> assigned WAITER SERVED -> bill/payment -> CASHIER closure -> CLEANING -> separate AVAILABLE sequence is not complete today. Batch 9.5 cannot receive a full PASS with absent serving/bootstrap, an unapplied permission migration, missing closure or unresolved financial evidence.

## Stage 0 checks, file delta and remaining work

| Check | Current result |
|---|---|
| Branch/HEAD and existing Git status baseline captured | PASS |
| Source/protected/generated/compiled checkpoint comparison | PASS: no mismatch; 319 other compiled files preserved |
| Three preparation hashes | PASS: match preceding checkpoint |
| Isolated application connection identity in read-only mode | PASS |
| Applied migration completion and file checksums | PASS: ten |
| Saved isolated database fingerprints | PASS: 33 table comparisons |
| New unit/component tests | NOT TESTED: zero executed in Stage 0 |
| New HTTP/PostgreSQL feature tests | NOT TESTED: zero executed; no fixture writes |
| TypeScript, lint and production builds | NOT TESTED: Stage 0 is inspection only |
| Browser smoke/visual/Manager UI regression | NOT TESTED |
| Complete Batch 9.5 and Batch 10 acceptance | BLOCKED |

Only this baseline report is created. No application source, plan, test, schema, migration, seed, environment, frontend, generated/compiled output or reference file is modified or deleted. The resulting status adds only `?? docs/roms-batch95-batch10-baseline-report.md`: **115 total entries (21 modified, 18 deleted, 76 untracked)**; all 114 starting entries remain. The stage-end check must verify that exact delta and the existing-file digest before reporting completion.

No database record writes, migration/seed execution, service/container restarts, credentials/tokens printed, commits or pushes occurred. The ephemeral read-only application context was closed. No currently running frontend/backend service was assumed to be the target application.

Outstanding owner review: approve the existing Stage 1 plan for independent backend source/unit-test work while retaining the documented refunded-obligation limitation. This request does not include migration application, persistent grants, fixture writes, main/historical access or premature Batch 10 UI changes. Those operations retain their distinct gates.

## Complete Git status at Stage 0 entry

The following 114 entries are all pre-existing:

```text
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
?? backend/src/modules/operations/operations.controller.ts
?? backend/src/modules/operations/operations.module.ts
?? backend/src/modules/operations/operations.service.ts
?? backend/src/modules/operations/tests/operations.service.spec.ts
?? backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts
?? backend/src/modules/workflows/dto/workflows.dto.ts
?? backend/src/modules/workflows/tests/workflows.service.spec.ts
?? backend/src/modules/workflows/workflows.controller.ts
?? backend/src/modules/workflows/workflows.module.ts
?? backend/src/modules/workflows/workflows.service.ts
?? backend/src/prisma/seed-role-permissions.spec.ts
?? backend/src/prisma/seed-role-permissions.ts
?? docs/roms-batch95-implementation-plan.md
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

## Complete Git status at Stage 0 exit

The entry status above remains unchanged, with exactly this additional untracked file:

```text
?? docs/roms-batch95-batch10-baseline-report.md
```

This addition plus the complete entry list defines the complete exit status. Branch and HEAD remain unchanged. Existing-file SHA-256 manifest equality is required by the stage-end verification; it detects edits even when an untracked file's Git status remains `??`.

**Final Stage 0 status: report prepared; implementation BLOCKED pending Stage 1 owner review.**

