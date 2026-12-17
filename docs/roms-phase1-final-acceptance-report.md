# ROMS Phase 1 · Database and backend acceptance

## A. Executive summary

**BLOCKED** · **NOT READY — BLOCKERS REMAIN**

The final backend passed 347 Vitest tests in 28 files and 220 live checks across 730 HTTP requests. The authorized migration is applied only to the isolated test database. The approved independent QR, serving, cash closure, cleaning and Manager workflows were exercised. Two gates prevent full acceptance.

1. A REFUNDED payment has no authoritative link to an outstanding or discharged bill obligation. The owner approved the audited settlement direction for later review only. The affected check remains unavailable with HTTP 501. Both settled and outstanding outcomes still need an approved evidence contract, implementation and verification.
2. The owner kept waiter assignment management blocked for separate policy review. WAITER_ASSIGNMENT_VIEW and WAITER_ASSIGNMENT_MANAGE have no grants. The ownership tests used one new run-specific table assignment. The assignment API cannot yet provision it.

Pending policy also limits bank-transfer verification and customer reservation cancellation. No decision about these capabilities was inferred. The suite did not alter an existing role's permission set. No Phase 2 work began.

## B. Batch acceptance

|Batch|Requirement|Implementation and tests|Runtime evidence and limitations|Status|
|---|---|---|---|---|
|1B|Single restaurant|Current schema and migrations|Live public schema has zero branch or restaurant dependencies checked|PASS|
|2|Six roles and all-of guard|Guard and seed mapping tests|All 117 live grants match source. 80 anonymous and 299 role exclusions denied|PASS|
|3|Catalog, availability and input|DTO and service tests|Public visibility and authorized changes, including Chef availability|PASS|
|4|Session, ordering, assignment|Assigned table locks, scoped ordering, shared customer sessions|Ownership and duplicate-open cases passed. Assignment management lacks a grant|BLOCKED|
|5|Kitchen and reservations|Parent lock, preparation, individual reservations|Two customers, confirmation, duplicate rejection and preparation passed. Self-cancellation of reservations has no approved policy|PASS WITH ISSUES|
|6|Inventory|Receipts, balance, movements, transactions|Tagged receipts and adjustments passed. Forced rollback left quantity and audit unchanged|PASS|
|7|Billing and refunds|Served subtotal, partial cash, change, refund capacity and review|Paid cash, concurrent collection and refund execution passed. Transfer verification unavailable and REFUNDED evidence unresolved|BLOCKED|
|8|Shifts and attendance|Time boundaries, overnight, exception policy and employee locks|All staff roles, concurrent check-in, checkout and correction audit passed. Production behavior tested at service level|PASS|
|9|Admin users and permissions|Active actor recheck after advisory lock, DTO safety|Listing, role assignment, active status and invalid permission edits verified. Successful grant replacement unit-tested only|PASS WITH ISSUES|
|9.5|QR, serving, closure, cleaning|Persistent token, bounded retry, whole lines, serializable close|Rotation and invalidation, replay, race, multi-line progression and successive cleaning cycles passed. REFUNDED unavailable|BLOCKED|
|Manager|Preserve working functions|Analytics validation, existing role rules and legacy modules|Every Manager-allowed protected pair succeeded. Invalid inputs return 400|PASS|

The service changes cover concurrent refresh rotation, Admin actor revalidation, strict boolean and catalog inputs, analytics query and status validation, waiter ownership at mutation time, line-based billing eligibility, scoped refund history, bounded transaction retries, closure and cleaning. The table status endpoint now requires the observed table updatedAt as expectedUpdatedAt for CLEANING to AVAILABLE. This is a client contract change. No frontend file was changed.

## C. Six-role API acceptance

|Role|Grants|Allowed GET|Allowed POST/PATCH|2xx pairs|403 excluded pairs|Scope and limits|
|---|---:|---:|---:|---:|---:|---|
|ADMIN|40|30|27|56|23|Admin users, role catalog, audited QR rotation and refund decisions. Existing shared management access includes menu, kitchen, inventory, billing and attendance. Grant replacement was exercised with invalid inputs only.|
|MANAGER|34|33|24|57|23|Manager analytics, menu, staff attendance, reservations, kitchen, inventory and shared billing. No Admin permission, refund execution, QR rotation, serving or closure.|
|CASHIER|13|12|9|21|59|Cash payments, bills, own refund requests and eligible paid-session closure. Transfer verification has no grant. No refund review or QR rotation.|
|CHEF|11|11|7|18|62|Queue, preparation, dish availability, inventory reads and own attendance. Cannot serve or close.|
|WAITER|13|10|9|19|61|Assigned tables, sessions, orders and reservation visibility only. Serve READY lines on own table. No cross-table access or assignment administration.|
|CUSTOMER|6|4|5|9|71|Authenticated QR resolution, own orders in a shared session and cancellation before preparation. Own reservation creation and listing. Cannot use staff ordering.|

[The 87-route matrix](roms-phase1-six-role-api-acceptance.md) lists methods, paths, scope, required permission or role, service handler, individual HTTP statuses and grouped test results. Of 480 protected combinations, 299 were excluded and correctly denied. Of 181 permitted combinations, 180 succeeded. Admin permission replacement had only invalid-input tests on the live API. All 80 protected routes denied missing credentials. The remaining seven endpoints are public. Existing role-based analytics retain their original guards. Database-backed PermissionGuard checks every code on its protected routes.

## D. Database and migration state

- Isolated container `roms_phase2b_pg16_20261215_131643_38b348`, ID `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`. The container was initially stopped. After verification, no other database clients were connected. Docker confirmed the container had returned to its stopped state.
- Pinned 127.0.0.1 port 55432, PostgreSQL 16.15, database `roms_phase2b_test_20261215_131643_38b348`, OID 16389, role `roms_test_app_20261215_131643_38b348` without superuser privilege. Cluster `roms_isolated_20261215_131643_38b348`, system ID `7719519442926030882`, server 172.21.0.2/32 port 5432. The test target came from verified isolation metadata, independently of dotenv.
- The main database and historical restore were never contacted. No seed, db push, migration rewrite or temporary grants. One explicitly approved migration, no pending files. All 11 finished checksums match disk. No role lost any grant. ORDER_SERVE was added exclusively to WAITER. Existing BILL_CLOSE was granted exclusively to CASHIER.
- Permissions 49 → 50, mappings 115 → 117. WAITER and CASHIER each 12 → 13. ADMIN 40, MANAGER 34, CHEF 11 and CUSTOMER 6 unchanged. Only permissions, role_permissions and _prisma_migrations changed across deployment. The owner authorized isolated run-tagged rows and exact-ID cleanup. All four fixture campaigns matched their post-cleanup baselines. A final independent preflight matched the full post-deploy snapshot, including all 33 table fingerprints.
- [Preflight, approved deployment and recovery details](roms-phase1-batch95-acceptance.md) include the exact CLI commands and exit codes. The ten earlier migrations were untouched.

|Finished migration|SHA-256|
|---|---|
|20261117000000_init_operly_v2|`da0306fae5f518b8d8e86ffa16a4d28dc1971f0dcfee88afe2af2ee9de3ac115`|
|20261118131352_add_restaurants_and_branches|`bf9d06e319a36bdcd1464aa7358046d60c364e7d87baa803f79682be21e5d0b5`|
|20261124000000_phase4_operations_and_leave_requests|`bfa73158443e11561943fc04f29b20ff7c708895effe856415dc46d063e853cd`|
|20261215000000_remove_restaurants_and_branches|`9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732`|
|20261215120000_batch2_permissions|`ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78`|
|20261215130000_batch2a_permission_policy_hardening|`19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac`|
|20261216100000_batch4_order_customer_waiter_assignments|`84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774`|
|20261217100000_batch7_billing_refunds|`4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266`|
|20261218100000_batch8_attendance_shifts|`35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95`|
|20261218110000_batch8_attendance_exceptions|`e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d`|
|20261218120000_batch95_serving_bill_closure_permissions|`8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00`|

## E. Test evidence

Commands ran from backend. Runs overlap. Only the last full Vitest run and the extended HTTP campaign count toward final coverage. Earlier command rows record the successive stage results. The first HTTP run exposed an incorrect expected status for duplicate receipt DTOs. It was corrected to 400. The eight intentionally failing regression cases reproduced the refresh and Manager input defects before correction. The filtered Admin focus run intentionally excluded 28 cases, all included later.

|Command in execution group|Exit|Passed|Failed|Skipped|
|---|---:|---:|---:|---:|
|`pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/operations.service.spec.ts src/modules/catalog/tests/catalog.service.spec.ts src/modules/finance/tests/finance.service.spec.ts`|0|21|0|0|
|`pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/prisma/seed-role-permissions.spec.ts src/modules/catalog/tests src/modules/operations/tests src/modules/workflows/tests src/modules/inventory/tests src/modules/finance/tests src/modules/attendance/tests`|0|197|0|0|
|`pnpm exec tsc --noEmit --incremental false`|0|—|—|—|
|`pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests/admin.service.spec.ts -t 'rechecks Admin access\|rejects duplicate grants'`|0|2|0|28|
|`pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests src/auth/tests src/prisma/seed-role-permissions.spec.ts`|0|60|0|0|
|`pnpm exec tsc --noEmit --incremental false`|0|—|—|—|
|`pnpm exec vitest run --no-cache --configLoader runner src/modules/finance/tests/closure.service.spec.ts src/modules/operations/tests/operations.service.spec.ts`|0|42|0|0|
|`pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests src/modules/finance/tests src/modules/workflows/tests src/auth/tests/permission.guard.spec.ts src/prisma/seed-role-permissions.spec.ts`|0|177|0|0|
|`pnpm exec tsc --noEmit --incremental false`|0|—|—|—|
|`pnpm exec vitest run --no-cache --configLoader runner`|0|338|0|0|
|`pnpm exec tsc --noEmit --incremental false`|0|—|—|—|
|`node test/phase1/build.mjs`|0|—|—|—|
|`pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts`|1|4|8|0|
|`pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts`|0|12|0|0|
|`pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/modules/analytics/tests`|0|104|0|0|
|`pnpm exec tsc --noEmit --incremental false`|0|—|—|—|
|`node test/phase1/build.mjs`|0|—|—|—|
|`pnpm exec vitest run --no-cache --configLoader runner`|0|347|0|0|
|`node test/phase1/runtime.mjs roms-phase1-build-yjdIfp --isolated-fixtures`|1|32|1|aborted|
|`node test/phase1/runtime.mjs roms-phase1-build-yjdIfp --isolated-fixtures`|0|129|0|0|
|`node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures`|0|144|0|0|
|`node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures`|0|220|0|0|
|`node test/phase1/preflight.mjs` final|0|—|—|—|

TypeScript no-emit, Prisma validation, generation and Nest build passed. The local Prisma client generated 40 byte-identical files in a fresh copy. Nest emitted 342 files there. Normal dist was deliberately preserved and does not contain this new implementation. Real HTTP evidence used the fresh build, ephemeral loopback server, real authentication and isolated PostgreSQL. There were 82 routes with a 2xx response. Four routes were denied to all six roles by design. One grant editor had only negative probes. No HTTP 500 was observed in the final run. The expected 501 for missing financial evidence remains a blocker. See the [test ledger](roms-phase1-regression-report.md) and [extended run](roms-phase1-six-role-api-acceptance.md).

## F. Known limitations and acceptance gates

- Refund Policy A remains in force. PENDING and APPROVED produced distinct 409 codes without state changes. EXECUTED, REJECTED and legacy records did not prevent an otherwise eligible close. A status of REFUNDED alone proves neither liability nor settlement. No calculation, ledger synchronization or schema workaround was introduced. The proposed evidence links each bill, payment and refund version to a dated, audited settled or outstanding disposition. Unresolved or obsolete decisions keep the check unavailable. The owner still needs to review the exact authority, invalidation rules and schema before implementation.
- No approved assignment management or transfer verification grant. Bank transfer verification is unavailable. The positive billing campaign used cash. Customer reservation actions are limited to creation and own listing, with staff confirmation. Admin management is for existing users. Creation and unrestricted profile edits are outside the current contract.
- Protected operations, denial rules and race outcomes were tested on one isolated instance. QR throttling is process-local. Forced token collisions and retry exhaustion use service doubles. The Manager recommendations GET and anomaly scan may create data in other inventory states. Tests verified the no-new-record condition before these calls. There was no browser, deployment or load test.
- The migration and database gates, test and build requirements, ownership boundaries, cash lifecycle, Manager regression and preserved source checks have evidence. Full functional coverage, resolution of the financial blocker and owner acceptance of remaining blocked scenarios are still outstanding. No authorization bypass was added.

## G. Git and file preservation

Branch `main` and HEAD `0de98322747111c55e77456704dbcbe19c7e963c` were unchanged. No staging, commit, push, reset or cleanup of existing work. Git diff --check passed for the three modified tracked files, with Windows line-ending conversion warnings. The complete raw entry and exit status lists are in the JSON. All original status entries remain. Content hashes distinguish edits inside already-untracked files.

|Git inventory|Before|After|
|---|---:|---:|
|Modified|21|24|
|Deleted|18|18|
|Untracked|90|103|
|Staged or renamed|0|0|
|Total excluding branch header|129|145|

All 321 approved compiled outputs, 40 generated client files, three approved preparation artifacts (manifest-before.json, compiler-preview.json and declaration-preview.json), the refresh record and both backup files, earlier migrations, seed, schema, environment files, frontend and read-only reference matched their entry hashes. The file inventory excludes Git internals and dependency and Next caches except for the explicitly checked preparation artifacts. New ignored build and migration verification copies were created under backend/node_modules/.cache. No credentials were written into their configuration.

### Existing files edited

- `backend/src/auth/auth.service.ts`
- `backend/src/auth/tests/auth.service.spec.ts`
- `backend/src/modules/admin/admin.service.ts`
- `backend/src/modules/admin/dto/admin.dto.ts`
- `backend/src/modules/admin/tests/admin.service.spec.ts`
- `backend/src/modules/analytics/analytics.controller.ts`
- `backend/src/modules/catalog/dto/catalog.dto.ts`
- `backend/src/modules/catalog/tests/catalog.service.spec.ts`
- `backend/src/modules/finance/finance.controller.ts`
- `backend/src/modules/finance/finance.service.ts`
- `backend/src/modules/finance/tests/finance.service.spec.ts`
- `backend/src/modules/operations/dto/operations.dto.ts`
- `backend/src/modules/operations/operations.controller.ts`
- `backend/src/modules/operations/operations.service.ts`
- `backend/src/modules/operations/tests/operations.service.spec.ts`

### New files

- `backend/src/modules/analytics/tests/analytics.controller.spec.ts`
- `backend/src/modules/finance/tests/closure.service.spec.ts`
- `backend/test/phase1/build.mjs`
- `backend/test/phase1/preflight.mjs`
- `backend/test/phase1/runtime.mjs`
- `backend/test/phase1/workflows.mjs`
- `docs/roms-phase1-batch1b-8-acceptance.md`
- `docs/roms-phase1-batch9-acceptance.md`
- `docs/roms-phase1-batch95-acceptance.md`
- `docs/roms-phase1-final-acceptance-report.md`
- `docs/roms-phase1-regression-report.md`
- `docs/roms-phase1-six-role-api-acceptance.md`
- `docs/roms-phase1-stage0-baseline.md`

## H. Phase 2 readiness

**NOT READY — BLOCKERS REMAIN**

Financial settlement still lacks a verifiable disposition and the owner has reserved assignment management for a separate decision. The successful isolated campaign does not establish either missing capability. Web integration remains paused.

## Supporting reports

- [Stage 0 · baseline](roms-phase1-stage0-baseline.md)
- [Stage 1 · batches 1B–8](roms-phase1-batch1b-8-acceptance.md)
- [Stage 2 · Admin APIs](roms-phase1-batch9-acceptance.md)
- [Stage 3 · Batch 9.5 and migration](roms-phase1-batch95-acceptance.md)
- [Stage 4 · regression and build](roms-phase1-regression-report.md)
- [Stage 5 · six-role HTTP matrix](roms-phase1-six-role-api-acceptance.md)

## Machine-readable evidence

```json
{
  "stage": 6,
  "status": "BLOCKED",
  "readiness": "NOT READY — BLOCKERS REMAIN",
  "batch": [
    [
      "1B",
      "Single restaurant",
      "Current schema and migrations",
      "Live public schema has zero branch or restaurant dependencies checked",
      "PASS"
    ],
    [
      "2",
      "Six roles and all-of guard",
      "Guard and seed mapping tests",
      "All 117 live grants match source. 80 anonymous and 299 role exclusions denied",
      "PASS"
    ],
    [
      "3",
      "Catalog, availability and input",
      "DTO and service tests",
      "Public visibility and authorized changes, including Chef availability",
      "PASS"
    ],
    [
      "4",
      "Session, ordering, assignment",
      "Assigned table locks, scoped ordering, shared customer sessions",
      "Ownership and duplicate-open cases passed. Assignment management lacks a grant",
      "BLOCKED"
    ],
    [
      "5",
      "Kitchen and reservations",
      "Parent lock, preparation, individual reservations",
      "Two customers, confirmation, duplicate rejection and preparation passed. Self-cancellation of reservations has no approved policy",
      "PASS WITH ISSUES"
    ],
    [
      "6",
      "Inventory",
      "Receipts, balance, movements, transactions",
      "Tagged receipts and adjustments passed. Forced rollback left quantity and audit unchanged",
      "PASS"
    ],
    [
      "7",
      "Billing and refunds",
      "Served subtotal, partial cash, change, refund capacity and review",
      "Paid cash, concurrent collection and refund execution passed. Transfer verification unavailable and REFUNDED evidence unresolved",
      "BLOCKED"
    ],
    [
      "8",
      "Shifts and attendance",
      "Time boundaries, overnight, exception policy and employee locks",
      "All staff roles, concurrent check-in, checkout and correction audit passed. Production behavior tested at service level",
      "PASS"
    ],
    [
      "9",
      "Admin users and permissions",
      "Active actor recheck after advisory lock, DTO safety",
      "Listing, role assignment, active status and invalid permission edits verified. Successful grant replacement unit-tested only",
      "PASS WITH ISSUES"
    ],
    [
      "9.5",
      "QR, serving, closure, cleaning",
      "Persistent token, bounded retry, whole lines, serializable close",
      "Rotation and invalidation, replay, race, multi-line progression and successive cleaning cycles passed. REFUNDED unavailable",
      "BLOCKED"
    ],
    [
      "Manager",
      "Preserve working functions",
      "Analytics validation, existing role rules and legacy modules",
      "Every Manager-allowed protected pair succeeded. Invalid inputs return 400",
      "PASS"
    ]
  ],
  "roles": [
    {
      "role": "ADMIN",
      "grants": 40,
      "reads": 30,
      "writes": 27,
      "success": 56,
      "forbidden": 23,
      "scope": "Admin users, role catalog, audited QR rotation and refund decisions. Existing shared management access includes menu, kitchen, inventory, billing and attendance. Grant replacement was exercised with invalid inputs only."
    },
    {
      "role": "MANAGER",
      "grants": 34,
      "reads": 33,
      "writes": 24,
      "success": 57,
      "forbidden": 23,
      "scope": "Manager analytics, menu, staff attendance, reservations, kitchen, inventory and shared billing. No Admin permission, refund execution, QR rotation, serving or closure."
    },
    {
      "role": "CASHIER",
      "grants": 13,
      "reads": 12,
      "writes": 9,
      "success": 21,
      "forbidden": 59,
      "scope": "Cash payments, bills, own refund requests and eligible paid-session closure. Assigned transfer verification has no grant. No refund review or QR rotation."
    },
    {
      "role": "CHEF",
      "grants": 11,
      "reads": 11,
      "writes": 7,
      "success": 18,
      "forbidden": 62,
      "scope": "Queue, preparation, dish availability, inventory reads and own attendance. Cannot serve or close."
    },
    {
      "role": "WAITER",
      "grants": 13,
      "reads": 10,
      "writes": 9,
      "success": 19,
      "forbidden": 61,
      "scope": "Assigned tables, sessions, orders and reservation visibility only. Serve READY lines on own table. No cross-table access or assignment administration."
    },
    {
      "role": "CUSTOMER",
      "grants": 6,
      "reads": 4,
      "writes": 5,
      "success": 9,
      "forbidden": 71,
      "scope": "Authenticated QR resolution, own orders in a shared session and cancellation before preparation. Own reservation creation and listing. Cannot use staff ordering."
    }
  ],
  "database": {
    "identity": {
      "database": "roms_phase2b_test_20261215_131643_38b348",
      "username": "roms_test_app_20261215_131643_38b348",
      "version": "16.15",
      "cluster": "roms_isolated_20261215_131643_38b348",
      "address": "172.21.0.2/32",
      "server_port": 5432,
      "database_oid": "16389",
      "system_identifier": "7719519442926030882",
      "superuser": false,
      "read_only": "on"
    },
    "history": [
      {
        "name": "20261117000000_init_operly_v2",
        "checksum": "da0306fae5f518b8d8e86ffa16a4d28dc1971f0dcfee88afe2af2ee9de3ac115",
        "finished": true
      },
      {
        "name": "20261118131352_add_restaurants_and_branches",
        "checksum": "bf9d06e319a36bdcd1464aa7358046d60c364e7d87baa803f79682be21e5d0b5",
        "finished": true
      },
      {
        "name": "20261124000000_phase4_operations_and_leave_requests",
        "checksum": "bfa73158443e11561943fc04f29b20ff7c708895effe856415dc46d063e853cd",
        "finished": true
      },
      {
        "name": "20261215000000_remove_restaurants_and_branches",
        "checksum": "9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732",
        "finished": true
      },
      {
        "name": "20261215120000_batch2_permissions",
        "checksum": "ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78",
        "finished": true
      },
      {
        "name": "20261215130000_batch2a_permission_policy_hardening",
        "checksum": "19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac",
        "finished": true
      },
      {
        "name": "20261216100000_batch4_order_customer_waiter_assignments",
        "checksum": "84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774",
        "finished": true
      },
      {
        "name": "20261217100000_batch7_billing_refunds",
        "checksum": "4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266",
        "finished": true
      },
      {
        "name": "20261218100000_batch8_attendance_shifts",
        "checksum": "35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95",
        "finished": true
      },
      {
        "name": "20261218110000_batch8_attendance_exceptions",
        "checksum": "e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d",
        "finished": true
      },
      {
        "name": "20261218120000_batch95_serving_bill_closure_permissions",
        "checksum": "8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00",
        "finished": true
      }
    ],
    "pending": null,
    "checksum": "8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00",
    "parsed": 5,
    "grants": {
      "ADMIN": [
        "ADMIN_USER_MANAGE",
        "ANALYTICS_VIEW",
        "ATTENDANCE_CHECKIN",
        "ATTENDANCE_CORRECT",
        "ATTENDANCE_SELF",
        "ATTENDANCE_VIEW",
        "BILL_CREATE",
        "BILL_VIEW",
        "INVENTORY_MANAGE",
        "INVENTORY_VIEW",
        "KITCHEN_MANAGE",
        "KITCHEN_VIEW",
        "LEAVE_APPROVE",
        "LEAVE_REQUEST",
        "MENU_AVAILABILITY_MANAGE",
        "MENU_MANAGE",
        "MENU_VIEW",
        "ORDER_CANCEL",
        "ORDER_CREATE",
        "ORDER_VIEW",
        "PAYMENT_PROCESS",
        "PERMISSION_MANAGE",
        "PROMOTION_MANAGE",
        "RECIPE_MANAGE",
        "REFUND_APPROVE",
        "REFUND_EXECUTE",
        "REFUND_PROCESS",
        "REPORT_VIEW",
        "RESERVATION_MANAGE",
        "RESERVATION_VIEW",
        "ROLE_MANAGE",
        "SESSION_MANAGE",
        "SESSION_VIEW",
        "SHIFT_MANAGE",
        "SHIFT_VIEW",
        "STAFF_MANAGE",
        "STAFF_VIEW",
        "TABLE_MANAGE",
        "TABLE_STATUS_UPDATE",
        "TABLE_VIEW"
      ],
      "MANAGER": [
        "ANALYTICS_VIEW",
        "ATTENDANCE_CHECKIN",
        "ATTENDANCE_CORRECT",
        "ATTENDANCE_SELF",
        "ATTENDANCE_VIEW",
        "BILL_CREATE",
        "BILL_VIEW",
        "INVENTORY_MANAGE",
        "INVENTORY_VIEW",
        "KITCHEN_MANAGE",
        "KITCHEN_VIEW",
        "LEAVE_APPROVE",
        "LEAVE_REQUEST",
        "MENU_AVAILABILITY_MANAGE",
        "MENU_MANAGE",
        "MENU_VIEW",
        "ORDER_CANCEL",
        "ORDER_CREATE",
        "ORDER_VIEW",
        "PAYMENT_PROCESS",
        "PROMOTION_MANAGE",
        "RECIPE_MANAGE",
        "REFUND_PROCESS",
        "REPORT_VIEW",
        "RESERVATION_MANAGE",
        "RESERVATION_VIEW",
        "SESSION_MANAGE",
        "SESSION_VIEW",
        "SHIFT_MANAGE",
        "SHIFT_VIEW",
        "STAFF_VIEW",
        "TABLE_MANAGE",
        "TABLE_STATUS_UPDATE",
        "TABLE_VIEW"
      ],
      "CASHIER": [
        "ATTENDANCE_CHECKIN",
        "ATTENDANCE_SELF",
        "BILL_CLOSE",
        "BILL_CREATE",
        "BILL_VIEW",
        "LEAVE_REQUEST",
        "MENU_VIEW",
        "ORDER_VIEW",
        "PAYMENT_PROCESS",
        "REFUND_REQUEST",
        "SESSION_VIEW",
        "SHIFT_VIEW",
        "TABLE_VIEW"
      ],
      "CHEF": [
        "ATTENDANCE_CHECKIN",
        "ATTENDANCE_SELF",
        "INVENTORY_VIEW",
        "KITCHEN_MANAGE",
        "KITCHEN_VIEW",
        "LEAVE_REQUEST",
        "MENU_AVAILABILITY_MANAGE",
        "MENU_VIEW",
        "ORDER_VIEW",
        "SESSION_VIEW",
        "SHIFT_VIEW"
      ],
      "WAITER": [
        "ATTENDANCE_CHECKIN",
        "ATTENDANCE_SELF",
        "LEAVE_REQUEST",
        "MENU_VIEW",
        "ORDER_CREATE",
        "ORDER_SERVE",
        "ORDER_VIEW",
        "RESERVATION_VIEW",
        "SESSION_MANAGE",
        "SESSION_VIEW",
        "SHIFT_VIEW",
        "TABLE_STATUS_UPDATE",
        "TABLE_VIEW"
      ],
      "CUSTOMER": [
        "MENU_VIEW",
        "ORDER_CANCEL_OWN",
        "ORDER_CREATE_CUSTOMER",
        "ORDER_VIEW",
        "RESERVATION_CREATE",
        "RESERVATION_VIEW"
      ]
    },
    "fingerprints": {
      "_prisma_migrations": {
        "rows": 11,
        "fingerprint": "31d2427bdfd28e10d73e602733f3037a"
      },
      "ai_anomalies": {
        "rows": 1,
        "fingerprint": "c1315db4062036508389f27276ab8885"
      },
      "ai_forecasts": {
        "rows": 2,
        "fingerprint": "0b0843d11b2fa24d768d7295166238e2"
      },
      "ai_recommendations": {
        "rows": 1,
        "fingerprint": "2e38b2b60f908cb46a7d14fc3803a0c7"
      },
      "attendances": {
        "rows": 6,
        "fingerprint": "d322b7120e923555bbcc8fef0d27373d"
      },
      "audit_logs": {
        "rows": 0,
        "fingerprint": null
      },
      "bills": {
        "rows": 157,
        "fingerprint": "025887af16bf8664106dd02b7481568f"
      },
      "categories": {
        "rows": 6,
        "fingerprint": "74096f4e38d6a1c64b91f882274b0383"
      },
      "dining_sessions": {
        "rows": 162,
        "fingerprint": "1faeba6beae1aa9029e9fc2cf03ec4c2"
      },
      "dish_profitability": {
        "rows": 1,
        "fingerprint": "9bd805b8b66af7c5fc77a98ac67e67bb"
      },
      "inventory_items": {
        "rows": 14,
        "fingerprint": "31f522b67b25ee9211369f9ac3cbde0f"
      },
      "leave_requests": {
        "rows": 3,
        "fingerprint": "3aeb929e4139f8947716077e8e5247ce"
      },
      "menu_items": {
        "rows": 11,
        "fingerprint": "22a233daa7c09c17a59e009993137eeb"
      },
      "order_items": {
        "rows": 799,
        "fingerprint": "15e1d1c918b74a9a1c9a0385ca152e08"
      },
      "orders": {
        "rows": 162,
        "fingerprint": "2526ed119cbdfedbf79dc6389714d972"
      },
      "payments": {
        "rows": 151,
        "fingerprint": "4917b3113676d23cbd903eb6d4525022"
      },
      "permissions": {
        "rows": 50,
        "fingerprint": "6c7a6c944d478d60d52565c5de026b1e"
      },
      "promotions": {
        "rows": 3,
        "fingerprint": "97a5c2ffc26f74104c9e3773aeb2d6d3"
      },
      "recipes": {
        "rows": 31,
        "fingerprint": "c002a7c015e082853f61631ec8a14a83"
      },
      "refresh_tokens": {
        "rows": 63,
        "fingerprint": "bc6a08c324bc949ff910ab0a8b823d00"
      },
      "refund_requests": {
        "rows": 0,
        "fingerprint": null
      },
      "refunds": {
        "rows": 5,
        "fingerprint": "1a2045c2e43b86607694c53d0de0917e"
      },
      "reservations": {
        "rows": 1,
        "fingerprint": "40e01eac26348c10aff931efe79f9a23"
      },
      "role_permissions": {
        "rows": 117,
        "fingerprint": "b3e891ddb859cd36ee5f205e613e7200"
      },
      "roles": {
        "rows": 6,
        "fingerprint": "39d9444546e33107fa4cdaf3550a31a5"
      },
      "shift_assignments": {
        "rows": 6,
        "fingerprint": "2de2449940e1fab350eaa4ab77d1fab3"
      },
      "shifts": {
        "rows": 2,
        "fingerprint": "be74df74c5b1431c1405bca9492afe1b"
      },
      "stock_movements": {
        "rows": 2,
        "fingerprint": "5dc53a88adfedc8ebe1bddeaa56c5996"
      },
      "stock_receipt_details": {
        "rows": 14,
        "fingerprint": "004a10dd78b3714d0f38a19cf01c02df"
      },
      "stock_receipts": {
        "rows": 2,
        "fingerprint": "d0c4ccc156d77646787ac2a6b16fb5c0"
      },
      "table_waiter_assignments": {
        "rows": 0,
        "fingerprint": null
      },
      "tables": {
        "rows": 10,
        "fingerprint": "e4f30d82809e8a2bcf7f4cc975aa3397"
      },
      "users": {
        "rows": 7,
        "fingerprint": "62a5e8771c55daa11bd1b8b9b9db128f"
      }
    },
    "containerState": "exited",
    "postMigrationFingerprintMatch": true
  },
  "tests": [
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/operations.service.spec.ts src/modules/catalog/tests/catalog.service.spec.ts src/modules/finance/tests/finance.service.spec.ts",
      "exit": 0,
      "counts": {
        "passed": 21,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/prisma/seed-role-permissions.spec.ts src/modules/catalog/tests src/modules/operations/tests src/modules/workflows/tests src/modules/inventory/tests src/modules/finance/tests src/modules/attendance/tests",
      "exit": 0,
      "counts": {
        "passed": 197,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests/admin.service.spec.ts -t 'rechecks Admin access|rejects duplicate grants'",
      "exit": 0,
      "counts": {
        "passed": 2,
        "failed": 0,
        "skipped": 28
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests src/auth/tests src/prisma/seed-role-permissions.spec.ts",
      "exit": 0,
      "counts": {
        "passed": 60,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/finance/tests/closure.service.spec.ts src/modules/operations/tests/operations.service.spec.ts",
      "exit": 0,
      "counts": {
        "passed": 42,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests src/modules/finance/tests src/modules/workflows/tests src/auth/tests/permission.guard.spec.ts src/prisma/seed-role-permissions.spec.ts",
      "exit": 0,
      "counts": {
        "passed": 177,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner",
      "exit": 0,
      "counts": {
        "passed": 338,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "counts": null
    },
    {
      "command": "node test/phase1/build.mjs",
      "exit": 0,
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts",
      "exit": 1,
      "counts": {
        "passed": 4,
        "failed": 8,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts",
      "exit": 0,
      "counts": {
        "passed": 12,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/modules/analytics/tests",
      "exit": 0,
      "counts": {
        "passed": 104,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "counts": null
    },
    {
      "command": "node test/phase1/build.mjs",
      "exit": 0,
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner",
      "exit": 0,
      "counts": {
        "passed": 347,
        "failed": 0,
        "skipped": 0
      }
    }
  ],
  "live": [
    {
      "cmd": "node test/phase1/runtime.mjs roms-phase1-build-yjdIfp --isolated-fixtures",
      "exit": 1,
      "tag": "p1-477eec91-1d9",
      "failure": {
        "step": "duplicate receipt item",
        "code": "Error",
        "site": "runtime.mjs:32:23"
      },
      "drift": [],
      "restored": true,
      "requests": 406,
      "routes": 87,
      "positiveRoutes": 10,
      "passed": 32,
      "failed": 1,
      "skipped": null
    },
    {
      "cmd": "node test/phase1/runtime.mjs roms-phase1-build-yjdIfp --isolated-fixtures",
      "exit": 0,
      "tag": "p1-97e474fa-78d",
      "drift": [],
      "restored": true,
      "requests": 648,
      "routes": 87,
      "positiveRoutes": 78,
      "passed": 129,
      "failed": 0,
      "skipped": 0
    },
    {
      "cmd": "node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures",
      "exit": 0,
      "tag": "p1-bb2f3e9a-18b",
      "drift": [],
      "restored": true,
      "requests": 660,
      "routes": 87,
      "positiveRoutes": 82,
      "passed": 144,
      "failed": 0,
      "skipped": 0
    },
    {
      "cmd": "node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures",
      "exit": 0,
      "tag": "p1-f65ade2c-ca5",
      "drift": [],
      "restored": true,
      "requests": 730,
      "routes": 87,
      "positiveRoutes": 82,
      "passed": 220,
      "failed": 0,
      "skipped": 0
    }
  ],
  "git": {
    "branch": "main",
    "head": "0de98322747111c55e77456704dbcbe19c7e963c",
    "before": [
      "## main...origin/main",
      " M backend/.env.example",
      " M backend/prisma/schema.prisma",
      " M backend/src/app.module.ts",
      " M backend/src/auth/auth.module.ts",
      " M backend/src/generated/prisma/browser.ts",
      " M backend/src/generated/prisma/client.ts",
      " M backend/src/generated/prisma/commonInputTypes.ts",
      " M backend/src/generated/prisma/enums.ts",
      " M backend/src/generated/prisma/internal/class.ts",
      " M backend/src/generated/prisma/internal/prismaNamespace.ts",
      " M backend/src/generated/prisma/internal/prismaNamespaceBrowser.ts",
      " M backend/src/generated/prisma/models.ts",
      " M backend/src/generated/prisma/models/Attendance.ts",
      " M backend/src/generated/prisma/models/Order.ts",
      " M backend/src/generated/prisma/models/Payment.ts",
      " M backend/src/generated/prisma/models/ShiftAssignment.ts",
      " M backend/src/generated/prisma/models/Table.ts",
      " M backend/src/generated/prisma/models/User.ts",
      " M backend/src/prisma/seed.ts",
      " M frontend/App.tsx",
      " M frontend/src/components/AuthPromptPanel.tsx",
      " D frontend/src/screens/account/AccountViews.tsx",
      " D frontend/src/screens/ai/AnomalyDetectionScreen.tsx",
      " D frontend/src/screens/ai/DemandForecastingScreen.tsx",
      " D frontend/src/screens/ai/InventoryOptimizationScreen.tsx",
      " D frontend/src/screens/ai/OverviewScreen.tsx",
      " D frontend/src/screens/ai/ProfitabilityAnalysisScreen.tsx",
      " D frontend/src/screens/ai/RecommendationEngineScreen.tsx",
      " D frontend/src/screens/ai/RevenueAnalyticsScreen.tsx",
      " D frontend/src/screens/ai/RevenueForecastingScreen.tsx",
      " D frontend/src/screens/ai/profitabilityDateRange.ts",
      " D frontend/src/screens/ai/shared.tsx",
      " D frontend/src/screens/operations/FinanceManagementScreen.tsx",
      " D frontend/src/screens/operations/InventoryManagementScreen.tsx",
      " D frontend/src/screens/operations/MenuManagementScreen.tsx",
      " D frontend/src/screens/operations/OrderManagementScreen.tsx",
      " D frontend/src/screens/operations/ReservationManagementScreen.tsx",
      " D frontend/src/screens/operations/StaffManagementScreen.tsx",
      " D frontend/src/screens/operations/TableManagementScreen.tsx",
      "?? Roms_6roles/",
      "?? backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/migration.sql",
      "?? backend/prisma/migrations/20261215120000_batch2_permissions/migration.sql",
      "?? backend/prisma/migrations/20261215130000_batch2a_permission_policy_hardening/migration.sql",
      "?? backend/prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/migration.sql",
      "?? backend/prisma/migrations/20261217100000_batch7_billing_refunds/migration.sql",
      "?? backend/prisma/migrations/20261218100000_batch8_attendance_shifts/migration.sql",
      "?? backend/prisma/migrations/20261218110000_batch8_attendance_exceptions/migration.sql",
      "?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql",
      "?? backend/src/auth/decorators/permissions.decorator.ts",
      "?? backend/src/auth/guards/permission.guard.ts",
      "?? backend/src/auth/permission-policy.ts",
      "?? backend/src/auth/tests/permission.guard.spec.ts",
      "?? backend/src/generated/prisma/models/RefundRequest.ts",
      "?? backend/src/generated/prisma/models/TableWaiterAssignment.ts",
      "?? backend/src/modules/admin/admin.controller.ts",
      "?? backend/src/modules/admin/admin.module.ts",
      "?? backend/src/modules/admin/admin.service.ts",
      "?? backend/src/modules/admin/dto/admin.dto.ts",
      "?? backend/src/modules/admin/tests/admin.service.spec.ts",
      "?? backend/src/modules/attendance/README.md",
      "?? backend/src/modules/attendance/attendance-policy.ts",
      "?? backend/src/modules/attendance/attendance-records.ts",
      "?? backend/src/modules/attendance/attendance.controller.ts",
      "?? backend/src/modules/attendance/attendance.module.ts",
      "?? backend/src/modules/attendance/attendance.service.ts",
      "?? backend/src/modules/attendance/dto/attendance.dto.ts",
      "?? backend/src/modules/attendance/tests/attendance-records.spec.ts",
      "?? backend/src/modules/attendance/tests/attendance.service.spec.ts",
      "?? backend/src/modules/catalog/catalog.controller.ts",
      "?? backend/src/modules/catalog/catalog.module.ts",
      "?? backend/src/modules/catalog/catalog.service.ts",
      "?? backend/src/modules/catalog/dto/catalog.dto.ts",
      "?? backend/src/modules/catalog/tests/catalog.service.spec.ts",
      "?? backend/src/modules/finance/dto/finance.dto.ts",
      "?? backend/src/modules/finance/finance.controller.ts",
      "?? backend/src/modules/finance/finance.module.ts",
      "?? backend/src/modules/finance/finance.service.ts",
      "?? backend/src/modules/finance/tests/finance.service.spec.ts",
      "?? backend/src/modules/inventory/dto/inventory.dto.ts",
      "?? backend/src/modules/inventory/inventory.controller.ts",
      "?? backend/src/modules/inventory/inventory.module.ts",
      "?? backend/src/modules/inventory/inventory.service.ts",
      "?? backend/src/modules/inventory/tests/inventory.service.spec.ts",
      "?? backend/src/modules/operations/dto/operations.dto.ts",
      "?? backend/src/modules/operations/dto/qr.dto.ts",
      "?? backend/src/modules/operations/guards/qr-rate-limit.guard.ts",
      "?? backend/src/modules/operations/lifecycle-locks.ts",
      "?? backend/src/modules/operations/operations.controller.ts",
      "?? backend/src/modules/operations/operations.module.ts",
      "?? backend/src/modules/operations/operations.service.ts",
      "?? backend/src/modules/operations/qr-token.ts",
      "?? backend/src/modules/operations/qr.controller.ts",
      "?? backend/src/modules/operations/qr.service.ts",
      "?? backend/src/modules/operations/tests/lifecycle-locks.spec.ts",
      "?? backend/src/modules/operations/tests/operations.service.spec.ts",
      "?? backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts",
      "?? backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts",
      "?? backend/src/modules/operations/tests/qr.service.spec.ts",
      "?? backend/src/modules/operations/tests/serving.service.spec.ts",
      "?? backend/src/modules/workflows/dto/workflows.dto.ts",
      "?? backend/src/modules/workflows/tests/workflows.service.spec.ts",
      "?? backend/src/modules/workflows/workflows.controller.ts",
      "?? backend/src/modules/workflows/workflows.module.ts",
      "?? backend/src/modules/workflows/workflows.service.ts",
      "?? backend/src/prisma/seed-role-permissions.spec.ts",
      "?? backend/src/prisma/seed-role-permissions.ts",
      "?? docs/roms-batch95-backend-test-report.md",
      "?? docs/roms-batch95-batch10-baseline-report.md",
      "?? docs/roms-batch95-implementation-plan.md",
      "?? docs/roms-batch95-post-stage1-audit.md",
      "?? docs/roms-batches-2-9-policy-decisions.md",
      "?? frontend/src/screens/manager/account/AccountViews.tsx",
      "?? frontend/src/screens/manager/ai/AnomalyDetectionScreen.tsx",
      "?? frontend/src/screens/manager/ai/DemandForecastingScreen.tsx",
      "?? frontend/src/screens/manager/ai/InventoryOptimizationScreen.tsx",
      "?? frontend/src/screens/manager/ai/OverviewScreen.tsx",
      "?? frontend/src/screens/manager/ai/ProfitabilityAnalysisScreen.tsx",
      "?? frontend/src/screens/manager/ai/RecommendationEngineScreen.tsx",
      "?? frontend/src/screens/manager/ai/RevenueAnalyticsScreen.tsx",
      "?? frontend/src/screens/manager/ai/RevenueForecastingScreen.tsx",
      "?? frontend/src/screens/manager/ai/profitabilityDateRange.ts",
      "?? frontend/src/screens/manager/ai/shared.tsx",
      "?? frontend/src/screens/manager/operations/FinanceManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/InventoryManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/MenuManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/OrderManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/ReservationManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/StaffManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/TableManagementScreen.tsx"
    ],
    "after": [
      "## main...origin/main",
      " M backend/.env.example",
      " M backend/prisma/schema.prisma",
      " M backend/src/app.module.ts",
      " M backend/src/auth/auth.module.ts",
      " M backend/src/auth/auth.service.ts",
      " M backend/src/auth/tests/auth.service.spec.ts",
      " M backend/src/generated/prisma/browser.ts",
      " M backend/src/generated/prisma/client.ts",
      " M backend/src/generated/prisma/commonInputTypes.ts",
      " M backend/src/generated/prisma/enums.ts",
      " M backend/src/generated/prisma/internal/class.ts",
      " M backend/src/generated/prisma/internal/prismaNamespace.ts",
      " M backend/src/generated/prisma/internal/prismaNamespaceBrowser.ts",
      " M backend/src/generated/prisma/models.ts",
      " M backend/src/generated/prisma/models/Attendance.ts",
      " M backend/src/generated/prisma/models/Order.ts",
      " M backend/src/generated/prisma/models/Payment.ts",
      " M backend/src/generated/prisma/models/ShiftAssignment.ts",
      " M backend/src/generated/prisma/models/Table.ts",
      " M backend/src/generated/prisma/models/User.ts",
      " M backend/src/modules/analytics/analytics.controller.ts",
      " M backend/src/prisma/seed.ts",
      " M frontend/App.tsx",
      " M frontend/src/components/AuthPromptPanel.tsx",
      " D frontend/src/screens/account/AccountViews.tsx",
      " D frontend/src/screens/ai/AnomalyDetectionScreen.tsx",
      " D frontend/src/screens/ai/DemandForecastingScreen.tsx",
      " D frontend/src/screens/ai/InventoryOptimizationScreen.tsx",
      " D frontend/src/screens/ai/OverviewScreen.tsx",
      " D frontend/src/screens/ai/ProfitabilityAnalysisScreen.tsx",
      " D frontend/src/screens/ai/RecommendationEngineScreen.tsx",
      " D frontend/src/screens/ai/RevenueAnalyticsScreen.tsx",
      " D frontend/src/screens/ai/RevenueForecastingScreen.tsx",
      " D frontend/src/screens/ai/profitabilityDateRange.ts",
      " D frontend/src/screens/ai/shared.tsx",
      " D frontend/src/screens/operations/FinanceManagementScreen.tsx",
      " D frontend/src/screens/operations/InventoryManagementScreen.tsx",
      " D frontend/src/screens/operations/MenuManagementScreen.tsx",
      " D frontend/src/screens/operations/OrderManagementScreen.tsx",
      " D frontend/src/screens/operations/ReservationManagementScreen.tsx",
      " D frontend/src/screens/operations/StaffManagementScreen.tsx",
      " D frontend/src/screens/operations/TableManagementScreen.tsx",
      "?? Roms_6roles/",
      "?? backend/prisma/migrations/20261215000000_remove_restaurants_and_branches/migration.sql",
      "?? backend/prisma/migrations/20261215120000_batch2_permissions/migration.sql",
      "?? backend/prisma/migrations/20261215130000_batch2a_permission_policy_hardening/migration.sql",
      "?? backend/prisma/migrations/20261216100000_batch4_order_customer_waiter_assignments/migration.sql",
      "?? backend/prisma/migrations/20261217100000_batch7_billing_refunds/migration.sql",
      "?? backend/prisma/migrations/20261218100000_batch8_attendance_shifts/migration.sql",
      "?? backend/prisma/migrations/20261218110000_batch8_attendance_exceptions/migration.sql",
      "?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql",
      "?? backend/src/auth/decorators/permissions.decorator.ts",
      "?? backend/src/auth/guards/permission.guard.ts",
      "?? backend/src/auth/permission-policy.ts",
      "?? backend/src/auth/tests/permission.guard.spec.ts",
      "?? backend/src/generated/prisma/models/RefundRequest.ts",
      "?? backend/src/generated/prisma/models/TableWaiterAssignment.ts",
      "?? backend/src/modules/admin/admin.controller.ts",
      "?? backend/src/modules/admin/admin.module.ts",
      "?? backend/src/modules/admin/admin.service.ts",
      "?? backend/src/modules/admin/dto/admin.dto.ts",
      "?? backend/src/modules/admin/tests/admin.service.spec.ts",
      "?? backend/src/modules/analytics/tests/analytics.controller.spec.ts",
      "?? backend/src/modules/attendance/README.md",
      "?? backend/src/modules/attendance/attendance-policy.ts",
      "?? backend/src/modules/attendance/attendance-records.ts",
      "?? backend/src/modules/attendance/attendance.controller.ts",
      "?? backend/src/modules/attendance/attendance.module.ts",
      "?? backend/src/modules/attendance/attendance.service.ts",
      "?? backend/src/modules/attendance/dto/attendance.dto.ts",
      "?? backend/src/modules/attendance/tests/attendance-records.spec.ts",
      "?? backend/src/modules/attendance/tests/attendance.service.spec.ts",
      "?? backend/src/modules/catalog/catalog.controller.ts",
      "?? backend/src/modules/catalog/catalog.module.ts",
      "?? backend/src/modules/catalog/catalog.service.ts",
      "?? backend/src/modules/catalog/dto/catalog.dto.ts",
      "?? backend/src/modules/catalog/tests/catalog.service.spec.ts",
      "?? backend/src/modules/finance/dto/finance.dto.ts",
      "?? backend/src/modules/finance/finance.controller.ts",
      "?? backend/src/modules/finance/finance.module.ts",
      "?? backend/src/modules/finance/finance.service.ts",
      "?? backend/src/modules/finance/tests/closure.service.spec.ts",
      "?? backend/src/modules/finance/tests/finance.service.spec.ts",
      "?? backend/src/modules/inventory/dto/inventory.dto.ts",
      "?? backend/src/modules/inventory/inventory.controller.ts",
      "?? backend/src/modules/inventory/inventory.module.ts",
      "?? backend/src/modules/inventory/inventory.service.ts",
      "?? backend/src/modules/inventory/tests/inventory.service.spec.ts",
      "?? backend/src/modules/operations/dto/operations.dto.ts",
      "?? backend/src/modules/operations/dto/qr.dto.ts",
      "?? backend/src/modules/operations/guards/qr-rate-limit.guard.ts",
      "?? backend/src/modules/operations/lifecycle-locks.ts",
      "?? backend/src/modules/operations/operations.controller.ts",
      "?? backend/src/modules/operations/operations.module.ts",
      "?? backend/src/modules/operations/operations.service.ts",
      "?? backend/src/modules/operations/qr-token.ts",
      "?? backend/src/modules/operations/qr.controller.ts",
      "?? backend/src/modules/operations/qr.service.ts",
      "?? backend/src/modules/operations/tests/lifecycle-locks.spec.ts",
      "?? backend/src/modules/operations/tests/operations.service.spec.ts",
      "?? backend/src/modules/operations/tests/order-preparation-concurrency.spec.ts",
      "?? backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts",
      "?? backend/src/modules/operations/tests/qr.service.spec.ts",
      "?? backend/src/modules/operations/tests/serving.service.spec.ts",
      "?? backend/src/modules/workflows/dto/workflows.dto.ts",
      "?? backend/src/modules/workflows/tests/workflows.service.spec.ts",
      "?? backend/src/modules/workflows/workflows.controller.ts",
      "?? backend/src/modules/workflows/workflows.module.ts",
      "?? backend/src/modules/workflows/workflows.service.ts",
      "?? backend/src/prisma/seed-role-permissions.spec.ts",
      "?? backend/src/prisma/seed-role-permissions.ts",
      "?? backend/test/phase1/build.mjs",
      "?? backend/test/phase1/preflight.mjs",
      "?? backend/test/phase1/runtime.mjs",
      "?? backend/test/phase1/workflows.mjs",
      "?? docs/roms-batch95-backend-test-report.md",
      "?? docs/roms-batch95-batch10-baseline-report.md",
      "?? docs/roms-batch95-implementation-plan.md",
      "?? docs/roms-batch95-post-stage1-audit.md",
      "?? docs/roms-batches-2-9-policy-decisions.md",
      "?? docs/roms-phase1-batch1b-8-acceptance.md",
      "?? docs/roms-phase1-batch9-acceptance.md",
      "?? docs/roms-phase1-batch95-acceptance.md",
      "?? docs/roms-phase1-final-acceptance-report.md",
      "?? docs/roms-phase1-regression-report.md",
      "?? docs/roms-phase1-six-role-api-acceptance.md",
      "?? docs/roms-phase1-stage0-baseline.md",
      "?? frontend/src/screens/manager/account/AccountViews.tsx",
      "?? frontend/src/screens/manager/ai/AnomalyDetectionScreen.tsx",
      "?? frontend/src/screens/manager/ai/DemandForecastingScreen.tsx",
      "?? frontend/src/screens/manager/ai/InventoryOptimizationScreen.tsx",
      "?? frontend/src/screens/manager/ai/OverviewScreen.tsx",
      "?? frontend/src/screens/manager/ai/ProfitabilityAnalysisScreen.tsx",
      "?? frontend/src/screens/manager/ai/RecommendationEngineScreen.tsx",
      "?? frontend/src/screens/manager/ai/RevenueAnalyticsScreen.tsx",
      "?? frontend/src/screens/manager/ai/RevenueForecastingScreen.tsx",
      "?? frontend/src/screens/manager/ai/profitabilityDateRange.ts",
      "?? frontend/src/screens/manager/ai/shared.tsx",
      "?? frontend/src/screens/manager/operations/FinanceManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/InventoryManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/MenuManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/OrderManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/ReservationManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/StaffManagementScreen.tsx",
      "?? frontend/src/screens/manager/operations/TableManagementScreen.tsx"
    ],
    "edited": [
      "backend/src/auth/auth.service.ts",
      "backend/src/auth/tests/auth.service.spec.ts",
      "backend/src/modules/admin/admin.service.ts",
      "backend/src/modules/admin/dto/admin.dto.ts",
      "backend/src/modules/admin/tests/admin.service.spec.ts",
      "backend/src/modules/analytics/analytics.controller.ts",
      "backend/src/modules/catalog/dto/catalog.dto.ts",
      "backend/src/modules/catalog/tests/catalog.service.spec.ts",
      "backend/src/modules/finance/finance.controller.ts",
      "backend/src/modules/finance/finance.service.ts",
      "backend/src/modules/finance/tests/finance.service.spec.ts",
      "backend/src/modules/operations/dto/operations.dto.ts",
      "backend/src/modules/operations/operations.controller.ts",
      "backend/src/modules/operations/operations.service.ts",
      "backend/src/modules/operations/tests/operations.service.spec.ts"
    ],
    "added": [
      "backend/src/modules/analytics/tests/analytics.controller.spec.ts",
      "backend/src/modules/finance/tests/closure.service.spec.ts",
      "backend/test/phase1/build.mjs",
      "backend/test/phase1/preflight.mjs",
      "backend/test/phase1/runtime.mjs",
      "backend/test/phase1/workflows.mjs",
      "docs/roms-phase1-batch1b-8-acceptance.md",
      "docs/roms-phase1-batch9-acceptance.md",
      "docs/roms-phase1-batch95-acceptance.md",
      "docs/roms-phase1-final-acceptance-report.md",
      "docs/roms-phase1-regression-report.md",
      "docs/roms-phase1-six-role-api-acceptance.md",
      "docs/roms-phase1-stage0-baseline.md"
    ],
    "deleted": [],
    "staged": []
  },
  "protected": {
    "dist": 321,
    "generated": 40,
    "preparation": [
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/compiler-preview.json",
        "sha256": "68d3e01114610cd3422be291598314dcc4818438a9de625bef5b721e69e3b19c"
      },
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/declaration-preview.json",
        "sha256": "59d71ee64bc48e1421f6796225170cb05682972c3c962f82448f504c5daca1a2"
      },
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/manifest-before.json",
        "sha256": "1c1c444be907376bd0c428c2b0ef28f0e2b0040ac59b19b8d20d46a201ddbdba"
      }
    ],
    "hashMismatches": [],
    "additionalBackupEvidence": [
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/artifact-refresh.json",
        "sha256": "0c4d8035b7c4919090425f3c8b95c75b79ec08e54353b0a60e21e2e8ba275bf3"
      },
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/dist-before/modules/admin/admin.service.js",
        "sha256": "91593f4357b3f47d8d14ee9d94a448863845e531a40a5390d674f65bd31fe5c2"
      },
      {
        "file": "backend/node_modules/.cache/roms-batch95-preparation-1797354928105/dist-before/modules/admin/admin.service.js.map",
        "sha256": "faae5b0f50f59a5e9a0ce01667f5bd59f04006a0caf99732f70b842c665d24fd"
      }
    ]
  },
  "reports": [
    "docs/roms-phase1-stage0-baseline.md",
    "docs/roms-phase1-batch1b-8-acceptance.md",
    "docs/roms-phase1-batch9-acceptance.md",
    "docs/roms-phase1-batch95-acceptance.md",
    "docs/roms-phase1-regression-report.md",
    "docs/roms-phase1-six-role-api-acceptance.md",
    "docs/roms-phase1-final-acceptance-report.md"
  ]
}
```
