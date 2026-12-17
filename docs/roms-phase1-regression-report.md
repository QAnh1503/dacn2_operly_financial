# Backend regression · Phase 1

**PASS WITH ISSUES** for the campaign. Financial and assignment gates remain in the [final decision](roms-phase1-final-acceptance-report.md). The [role matrix](roms-phase1-six-role-api-acceptance.md) adds a subsequent run with more positive write combinations.

## Verification on the final application source

- Vitest passed **347 tests across 28 files** with zero failures and zero skips. These cover services, controllers, DTOs, guards and helpers with in-memory doubles. The additional real API run passed **144 checks across 660 HTTP requests**, including grouped assertions. These counts measure different things and must not be summed.
- The harness used the built Nest AppModule, real login and refresh, a random signing secret, the normal global ValidationPipe, JWT, role and permission guards, and a real Prisma PostgreSQL connection. It verified identity through a read-only transaction before creating fixtures. Listening was loopback only on a transient port. No main.ts dotenv loading, browser, Swagger or CORS test. No fake successful responses, injected actors or grants.
- The 87 unique method/path pairs include 80 protected routes, all of which returned 401 without login. All 299 excluded role pairs returned 403. Seven public endpoints cover health, login, refresh, public menu and reservation availability. Metadata agreed with the guard configuration. Live permission sets matched the source mapping for all six roles. Single-restaurant schema checked against information_schema.
- **82 routes had at least one 2xx response**. The remaining four ungranted routes and the Admin grant editor had negative evidence only. A valid role-permission replacement would change existing data and was excluded. The Manager recommendations and anomaly scan handlers can write on a request. The final harness checked inventory, pending recommendations and spoilage first, then exercised both in a no-new-record state. Both succeeded.
- The first HTTP run stopped at a duplicate receipt. ArrayUnique rejects the input with HTTP 400 before the service-level 422. The test expectation was corrected. A second run passed before the final two source fixes. Eight failing regression cases reproduced concurrent refresh consumption and malformed analytics queries. Refresh now conditionally consumes an unexpired unrevoked token and creates the replacement in one transaction. Invalid horizons, periods, day counts and enum statuses now return HTTP 400. HTTP concurrency confirmed one refresh 200 and one 401.
- The first and second isolated builds each validated the schema, generated 40 byte-identical Prisma 7.10.1 files and compiled 342 files in separate fresh verification directories. Their output counts include the new backend source. Neither changed the approved normal outputs. TypeScript used no emit and disabled incremental writes. See [migration evidence](roms-phase1-batch95-acceptance.md) for status before and after, including the read-only checks and deployment commands.

## Live coverage and limitations

|Group|Evidence on the isolated PostgreSQL 16.15 target|
|---|---|
|Admin and authorization|Filter and page, active and role changes on a tagged target, role audit, invalid and duplicate inputs, self-elevation denied. Role-permission success is unit tested only.|
|Catalog and inventory|Manager and Admin management, hidden dish and rejected order, receipt, movements and quantity, negative adjustment denial. Forced throw after a real quantity update and audit insert rolled both back.|
|Attendance and reservations|Employee serialization, scheduled and test-only unassigned attendance, correction audit and reason, checkout sequence, two-customer privacy, duplicate confirmation. Production override, overnight and minute boundaries use service tests.|
|Ordering and QR|Assignment fixture only. Cross-table, session and order denials, shared session ownership, duplicate session race, redacted QR audit, old value invalidation, no-store, request 31 throttled with retry header. Forced collisions use unit tests.|
|Kitchen and serving|CHEF preparation, forbidden skip, pre-preparation cancellation only, full two-unit line, concurrent serving and replay, one audit and SERVED parent.|
|Finance|Premature billing denied. Concurrent bill creation, final cash payment and execution each had a single winner. Partial cash, change, request, decisions, duplicate prevention, pending and approved 409 codes and unavailable 501 verified. Executed, rejected and legacy records coexisted with successful closure. Concurrent closes, one audit pair, table reuse and stale cleaning denial verified.|
|Manager|All analytics reads including revenue and dish reporting. Tagged anomaly and recommendation updates, invalid inputs and operational writes verified. No prediction accuracy assessment.|

Only tagged fixture roots and their dependent rows were eligible for exact-ID deletion. Each run matched all 33 post-migration table fingerprints after cleanup. REFUNDED was simulated by changing only a test payment, then restoring its successful state for a separate history scenario. The 501 check tests non-mutation, without establishing settlement. A waiter assignment was a fixture relationship. The assignment API remained closed to all roles by owner decision.

## Command ledger

Run from backend. Repeated filtered runs overlap. Exact per-file counts and all scenario checks are in the JSON below. A dash means a tool check without test cases.

|Command|Exit|Passed|Failed|Skipped|
|---|---:|---:|---:|---:|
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
|`node test/phase1/preflight.mjs`|0|—|—|—|

Build subcommands ran from each new node_modules/.cache/roms-phase1-build-* copy. The launcher supplied the local Node executable with the following arguments, each exiting 0.

- `node ../../prisma/build/index.js validate --schema prisma/schema.prisma`
- `node ../../prisma/build/index.js generate --schema prisma/schema.prisma`
- `node ../../@nestjs/cli/bin/nest.js build`

HTTP and database tests are in test/phase1/runtime.mjs and test/phase1/workflows.mjs. The harness calls test/phase1/preflight.mjs. Its fixture flag requires separate write approval and prior Docker verification. No migration command is in the harness.

## Final Vitest files

|Spec|Passed|
|---|---:|
|src/prisma/seed-role-permissions.spec.ts|11|
|src/modules/analytics/tests/date-range.util.spec.ts|11|
|src/modules/analytics/tests/revenue-trends.service.spec.ts|13|
|src/modules/analytics/tests/dish-profitability.service.spec.ts|12|
|src/modules/attendance/tests/attendance.service.spec.ts|36|
|src/modules/operations/tests/order-preparation-concurrency.spec.ts|7|
|src/modules/analytics/tests/revenue-analytics.service.spec.ts|7|
|src/modules/analytics/tests/revenue-consistency.spec.ts|1|
|src/modules/operations/tests/operations.service.spec.ts|14|
|src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts|14|
|src/modules/admin/tests/admin.service.spec.ts|30|
|src/modules/finance/tests/finance.service.spec.ts|8|
|src/modules/finance/tests/closure.service.spec.ts|28|
|src/modules/analytics/tests/dish-profitability.controller.spec.ts|4|
|src/modules/operations/tests/serving.service.spec.ts|31|
|src/modules/attendance/tests/attendance-records.spec.ts|5|
|src/modules/workflows/tests/workflows.service.spec.ts|6|
|src/modules/operations/tests/qr.service.spec.ts|46|
|src/auth/tests/permission.guard.spec.ts|13|
|src/modules/operations/tests/qr-rate-limit.guard.spec.ts|5|
|src/modules/catalog/tests/catalog.service.spec.ts|6|
|src/auth/tests/auth.service.spec.ts|4|
|src/modules/inventory/tests/inventory.service.spec.ts|2|
|src/modules/operations/tests/lifecycle-locks.spec.ts|8|
|src/auth/tests/roles.guard.spec.ts|3|
|src/modules/analytics/tests/revenue-analytics.controller.spec.ts|5|
|src/modules/analytics/tests/date-range-query.dto.spec.ts|9|
|src/modules/analytics/tests/analytics.controller.spec.ts|8|

## Stage 4 files

- backend/src/auth/auth.service.ts
- backend/src/auth/tests/auth.service.spec.ts
- backend/src/modules/analytics/analytics.controller.ts
- backend/src/modules/analytics/tests/analytics.controller.spec.ts
- backend/test/phase1/build.mjs
- backend/test/phase1/runtime.mjs
- backend/test/phase1/workflows.mjs

The comparison found no change to protected outputs. The only other Stage 4 addition is this report.

## Machine-readable evidence

```json
{
  "stage": 4,
  "status": "PASS WITH ISSUES",
  "files": [
    "backend/src/auth/auth.service.ts",
    "backend/src/auth/tests/auth.service.spec.ts",
    "backend/src/modules/analytics/analytics.controller.ts",
    "backend/src/modules/analytics/tests/analytics.controller.spec.ts",
    "backend/test/phase1/build.mjs",
    "backend/test/phase1/runtime.mjs",
    "backend/test/phase1/workflows.mjs"
  ],
  "runs": [
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner",
      "exit": 0,
      "summary": [
        "Test Files  27 passed (27)",
        "Tests  338 passed (338)",
        "Duration  7.79s (transform 10.16s, setup 0ms, collect 57.64s, tests 1.55s, environment 14ms, prepare 13.11s)"
      ],
      "specs": [
        {
          "path": "src/prisma/seed-role-permissions.spec.ts",
          "tests": 11
        },
        {
          "path": "src/modules/analytics/tests/revenue-trends.service.spec.ts",
          "tests": 13
        },
        {
          "path": "src/modules/analytics/tests/date-range.util.spec.ts",
          "tests": 11
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.service.spec.ts",
          "tests": 12
        },
        {
          "path": "src/modules/operations/tests/operations.service.spec.ts",
          "tests": 14
        },
        {
          "path": "src/modules/operations/tests/order-preparation-concurrency.spec.ts",
          "tests": 7
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.service.spec.ts",
          "tests": 7
        },
        {
          "path": "src/modules/attendance/tests/attendance.service.spec.ts",
          "tests": 36
        },
        {
          "path": "src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts",
          "tests": 14
        },
        {
          "path": "src/modules/analytics/tests/revenue-consistency.spec.ts",
          "tests": 1
        },
        {
          "path": "src/modules/admin/tests/admin.service.spec.ts",
          "tests": 30
        },
        {
          "path": "src/modules/operations/tests/serving.service.spec.ts",
          "tests": 31
        },
        {
          "path": "src/modules/finance/tests/closure.service.spec.ts",
          "tests": 28
        },
        {
          "path": "src/modules/operations/tests/qr.service.spec.ts",
          "tests": 46
        },
        {
          "path": "src/modules/attendance/tests/attendance-records.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/finance/tests/finance.service.spec.ts",
          "tests": 8
        },
        {
          "path": "src/auth/tests/permission.guard.spec.ts",
          "tests": 13
        },
        {
          "path": "src/modules/workflows/tests/workflows.service.spec.ts",
          "tests": 6
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.controller.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/operations/tests/qr-rate-limit.guard.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/inventory/tests/inventory.service.spec.ts",
          "tests": 2
        },
        {
          "path": "src/modules/catalog/tests/catalog.service.spec.ts",
          "tests": 6
        },
        {
          "path": "src/auth/tests/roles.guard.spec.ts",
          "tests": 3
        },
        {
          "path": "src/auth/tests/auth.service.spec.ts",
          "tests": 3
        },
        {
          "path": "src/modules/operations/tests/lifecycle-locks.spec.ts",
          "tests": 8
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.controller.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/analytics/tests/date-range-query.dto.spec.ts",
          "tests": 9
        }
      ],
      "counts": {
        "passed": 338,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "summary": [],
      "specs": [],
      "counts": null
    },
    {
      "command": "node test/phase1/build.mjs",
      "exit": 0,
      "summary": [],
      "specs": [],
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts",
      "exit": 1,
      "summary": [
        "Test Files  2 failed (2)",
        "Tests  8 failed | 4 passed (12)",
        "Duration  1.55s (transform 105ms, setup 0ms, collect 1.45s, tests 40ms, environment 1ms, prepare 553ms)"
      ],
      "specs": [
        {
          "path": "src/auth/tests/auth.service.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/analytics/tests/analytics.controller.spec.ts",
          "tests": 8
        }
      ],
      "counts": {
        "passed": 4,
        "failed": 8,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests/auth.service.spec.ts src/modules/analytics/tests/analytics.controller.spec.ts",
      "exit": 0,
      "summary": [
        "Test Files  2 passed (2)",
        "Tests  12 passed (12)",
        "Duration  1.50s (transform 99ms, setup 0ms, collect 1.32s, tests 25ms, environment 0ms, prepare 568ms)"
      ],
      "specs": [
        {
          "path": "src/auth/tests/auth.service.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/analytics/tests/analytics.controller.spec.ts",
          "tests": 8
        }
      ],
      "counts": {
        "passed": 12,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/modules/analytics/tests",
      "exit": 0,
      "summary": [
        "Test Files  13 passed (13)",
        "Tests  104 passed (104)",
        "Duration  4.17s (transform 3.29s, setup 0ms, collect 26.05s, tests 427ms, environment 8ms, prepare 5.28s)"
      ],
      "specs": [
        {
          "path": "src/modules/analytics/tests/date-range.util.spec.ts",
          "tests": 11
        },
        {
          "path": "src/modules/analytics/tests/revenue-trends.service.spec.ts",
          "tests": 13
        },
        {
          "path": "src/auth/tests/permission.guard.spec.ts",
          "tests": 13
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.service.spec.ts",
          "tests": 12
        },
        {
          "path": "src/auth/tests/roles.guard.spec.ts",
          "tests": 3
        },
        {
          "path": "src/auth/tests/auth.service.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/analytics/tests/revenue-consistency.spec.ts",
          "tests": 1
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.service.spec.ts",
          "tests": 7
        },
        {
          "path": "src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts",
          "tests": 14
        },
        {
          "path": "src/modules/analytics/tests/analytics.controller.spec.ts",
          "tests": 8
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.controller.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/analytics/tests/date-range-query.dto.spec.ts",
          "tests": 9
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.controller.spec.ts",
          "tests": 4
        }
      ],
      "counts": {
        "passed": 104,
        "failed": 0,
        "skipped": 0
      }
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "summary": [],
      "specs": [],
      "counts": null
    },
    {
      "command": "node test/phase1/build.mjs",
      "exit": 0,
      "summary": [],
      "specs": [],
      "counts": null
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner",
      "exit": 0,
      "summary": [
        "Test Files  28 passed (28)",
        "Tests  347 passed (347)",
        "Duration  6.96s (transform 7.12s, setup 0ms, collect 51.10s, tests 1.69s, environment 14ms, prepare 11.96s)"
      ],
      "specs": [
        {
          "path": "src/prisma/seed-role-permissions.spec.ts",
          "tests": 11
        },
        {
          "path": "src/modules/analytics/tests/date-range.util.spec.ts",
          "tests": 11
        },
        {
          "path": "src/modules/analytics/tests/revenue-trends.service.spec.ts",
          "tests": 13
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.service.spec.ts",
          "tests": 12
        },
        {
          "path": "src/modules/attendance/tests/attendance.service.spec.ts",
          "tests": 36
        },
        {
          "path": "src/modules/operations/tests/order-preparation-concurrency.spec.ts",
          "tests": 7
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.service.spec.ts",
          "tests": 7
        },
        {
          "path": "src/modules/analytics/tests/revenue-consistency.spec.ts",
          "tests": 1
        },
        {
          "path": "src/modules/operations/tests/operations.service.spec.ts",
          "tests": 14
        },
        {
          "path": "src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts",
          "tests": 14
        },
        {
          "path": "src/modules/admin/tests/admin.service.spec.ts",
          "tests": 30
        },
        {
          "path": "src/modules/finance/tests/finance.service.spec.ts",
          "tests": 8
        },
        {
          "path": "src/modules/finance/tests/closure.service.spec.ts",
          "tests": 28
        },
        {
          "path": "src/modules/analytics/tests/dish-profitability.controller.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/operations/tests/serving.service.spec.ts",
          "tests": 31
        },
        {
          "path": "src/modules/attendance/tests/attendance-records.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/workflows/tests/workflows.service.spec.ts",
          "tests": 6
        },
        {
          "path": "src/modules/operations/tests/qr.service.spec.ts",
          "tests": 46
        },
        {
          "path": "src/auth/tests/permission.guard.spec.ts",
          "tests": 13
        },
        {
          "path": "src/modules/operations/tests/qr-rate-limit.guard.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/catalog/tests/catalog.service.spec.ts",
          "tests": 6
        },
        {
          "path": "src/auth/tests/auth.service.spec.ts",
          "tests": 4
        },
        {
          "path": "src/modules/inventory/tests/inventory.service.spec.ts",
          "tests": 2
        },
        {
          "path": "src/modules/operations/tests/lifecycle-locks.spec.ts",
          "tests": 8
        },
        {
          "path": "src/auth/tests/roles.guard.spec.ts",
          "tests": 3
        },
        {
          "path": "src/modules/analytics/tests/revenue-analytics.controller.spec.ts",
          "tests": 5
        },
        {
          "path": "src/modules/analytics/tests/date-range-query.dto.spec.ts",
          "tests": 9
        },
        {
          "path": "src/modules/analytics/tests/analytics.controller.spec.ts",
          "tests": 8
        }
      ],
      "counts": {
        "passed": 347,
        "failed": 0,
        "skipped": 0
      }
    }
  ],
  "http": [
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
      "skipped": null,
      "results": [
        [
          "unique method and path",
          true,
          87
        ],
        [
          "guard and policy metadata paired",
          true,
          null
        ],
        [
          "login ADMIN",
          true,
          200
        ],
        [
          "login MANAGER",
          true,
          200
        ],
        [
          "login CASHIER",
          true,
          200
        ],
        [
          "login CHEF",
          true,
          200
        ],
        [
          "login WAITER",
          true,
          200
        ],
        [
          "login CUSTOMER",
          true,
          200
        ],
        [
          "login SECOND",
          true,
          200
        ],
        [
          "refresh",
          true,
          200
        ],
        [
          "revoked refresh",
          true,
          401
        ],
        [
          "protected routes reject anonymous",
          true,
          80
        ],
        [
          "all excluded role and route pairs denied",
          true,
          299
        ],
        [
          "filtered Admin list",
          true,
          200
        ],
        [
          "pagination and role filter",
          true,
          null
        ],
        [
          "reject string false",
          true,
          400
        ],
        [
          "disable fixture",
          true,
          200
        ],
        [
          "enable fixture",
          true,
          200
        ],
        [
          "assign fixture role",
          true,
          200
        ],
        [
          "role change audited",
          true,
          null
        ],
        [
          "unknown role",
          true,
          404
        ],
        [
          "self elevation denied",
          true,
          403
        ],
        [
          "duplicate permission rejected",
          true,
          400
        ],
        [
          "unknown role cannot receive permissions",
          true,
          404
        ],
        [
          "reject blank category",
          true,
          400
        ],
        [
          "create category",
          true,
          201
        ],
        [
          "category ordering",
          true,
          200
        ],
        [
          "create dish",
          true,
          201
        ],
        [
          "update dish",
          true,
          200
        ],
        [
          "strict availability",
          true,
          400
        ],
        [
          "hide dish",
          true,
          200
        ],
        [
          "hidden from public",
          true,
          404
        ],
        [
          "duplicate receipt item",
          false,
          400
        ]
      ]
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
      "skipped": 0,
      "results": [
        [
          "unique method and path",
          true,
          87
        ],
        [
          "guard and policy metadata paired",
          true,
          null
        ],
        [
          "login ADMIN",
          true,
          200
        ],
        [
          "login MANAGER",
          true,
          200
        ],
        [
          "login CASHIER",
          true,
          200
        ],
        [
          "login CHEF",
          true,
          200
        ],
        [
          "login WAITER",
          true,
          200
        ],
        [
          "login CUSTOMER",
          true,
          200
        ],
        [
          "login SECOND",
          true,
          200
        ],
        [
          "refresh",
          true,
          200
        ],
        [
          "revoked refresh",
          true,
          401
        ],
        [
          "protected routes reject anonymous",
          true,
          80
        ],
        [
          "all excluded role and route pairs denied",
          true,
          299
        ],
        [
          "filtered Admin list",
          true,
          200
        ],
        [
          "pagination and role filter",
          true,
          null
        ],
        [
          "reject string false",
          true,
          400
        ],
        [
          "disable fixture",
          true,
          200
        ],
        [
          "enable fixture",
          true,
          200
        ],
        [
          "assign fixture role",
          true,
          200
        ],
        [
          "role change audited",
          true,
          null
        ],
        [
          "unknown role",
          true,
          404
        ],
        [
          "self elevation denied",
          true,
          403
        ],
        [
          "duplicate permission rejected",
          true,
          400
        ],
        [
          "unknown role cannot receive permissions",
          true,
          404
        ],
        [
          "reject blank category",
          true,
          400
        ],
        [
          "create category",
          true,
          201
        ],
        [
          "category ordering",
          true,
          200
        ],
        [
          "create dish",
          true,
          201
        ],
        [
          "update dish",
          true,
          200
        ],
        [
          "strict availability",
          true,
          400
        ],
        [
          "hide dish",
          true,
          200
        ],
        [
          "hidden from public",
          true,
          404
        ],
        [
          "duplicate receipt item",
          true,
          400
        ],
        [
          "stock received",
          true,
          201
        ],
        [
          "invalid adjustment",
          true,
          409
        ],
        [
          "stock correction",
          true,
          201
        ],
        [
          "movement ledger",
          true,
          200
        ],
        [
          "quantity and movement history",
          true,
          null
        ],
        [
          "real transaction rollback of quantity and audit",
          true,
          null
        ],
        [
          "schedule staff",
          true,
          201
        ],
        [
          "duplicate shift",
          true,
          409
        ],
        [
          "checkout without checkin",
          true,
          409
        ],
        [
          "other staff shift",
          true,
          403
        ],
        [
          "employee check-in serialization",
          true,
          "201,409"
        ],
        [
          "actual staff checkin",
          true,
          null
        ],
        [
          "scheduled checkout",
          true,
          201
        ],
        [
          "correction requires reason",
          true,
          422
        ],
        [
          "manager correction",
          true,
          200
        ],
        [
          "correction reason audited",
          true,
          null
        ],
        [
          "unassigned flag off",
          true,
          403
        ],
        [
          "test-mode exception",
          true,
          201
        ],
        [
          "unassigned exception retained",
          true,
          null
        ],
        [
          "unassigned checkout",
          true,
          201
        ],
        [
          "reservation",
          true,
          201
        ],
        [
          "other reservations",
          true,
          200
        ],
        [
          "private reservation",
          true,
          null
        ],
        [
          "manager confirms",
          true,
          200
        ],
        [
          "already confirmed",
          true,
          409
        ],
        [
          "inactive QR context",
          true,
          409
        ],
        [
          "malformed QR",
          true,
          400
        ],
        [
          "unassigned table",
          true,
          403
        ],
        [
          "unassigned session open",
          true,
          403
        ],
        [
          "manager opens second table",
          true,
          201
        ],
        [
          "unassigned session read",
          true,
          403
        ],
        [
          "single active session",
          true,
          "201,409"
        ],
        [
          "Admin rotation",
          true,
          200
        ],
        [
          "one rotation and redacted audit",
          true,
          null
        ],
        [
          "old QR rejected",
          true,
          404
        ],
        [
          "resolve occupied table",
          true,
          200
        ],
        [
          "correct QR context",
          true,
          null
        ],
        [
          "unavailable order",
          true,
          422
        ],
        [
          "show dish",
          true,
          200
        ],
        [
          "mismatched session",
          true,
          409
        ],
        [
          "unassigned staff order",
          true,
          403
        ],
        [
          "other table order",
          true,
          201
        ],
        [
          "unassigned order",
          true,
          404
        ],
        [
          "own QR order",
          true,
          201
        ],
        [
          "shared session second customer",
          true,
          201
        ],
        [
          "own list",
          true,
          200
        ],
        [
          "customer order isolation",
          true,
          null
        ],
        [
          "foreign order",
          true,
          404
        ],
        [
          "foreign cancellation",
          true,
          404
        ],
        [
          "before preparation cancellation",
          true,
          201
        ],
        [
          "not ready",
          true,
          409
        ],
        [
          "skip cooking rejected",
          true,
          409
        ],
        [
          "chef starts",
          true,
          200
        ],
        [
          "during preparation cancellation",
          true,
          409
        ],
        [
          "chef ready",
          true,
          200
        ],
        [
          "billing before service",
          true,
          409
        ],
        [
          "whole line only",
          true,
          400
        ],
        [
          "concurrent whole line serving",
          true,
          "200,200"
        ],
        [
          "serve replay",
          true,
          200
        ],
        [
          "one serving audit and served parent",
          true,
          null
        ],
        [
          "second table COOKING",
          true,
          200
        ],
        [
          "second table READY",
          true,
          200
        ],
        [
          "unassigned ready service",
          true,
          403
        ],
        [
          "untouched foreign line",
          true,
          null
        ],
        [
          "one bill under contention",
          true,
          "201,409"
        ],
        [
          "bill excludes cancelled lines",
          true,
          null
        ],
        [
          "paying QR rejected",
          true,
          409
        ],
        [
          "partial cash",
          true,
          201
        ],
        [
          "partial cannot close",
          true,
          409
        ],
        [
          "single final payment",
          true,
          "201,409"
        ],
        [
          "change and paid status",
          true,
          null
        ],
        [
          "refund requested",
          true,
          201
        ],
        [
          "BILL_CLOSURE_REFUND_PENDING",
          true,
          409
        ],
        [
          "BILL_CLOSURE_REFUND_PENDING leaves state intact",
          true,
          null
        ],
        [
          "Admin APPROVED",
          true,
          200
        ],
        [
          "BILL_CLOSURE_REFUND_APPROVED",
          true,
          409
        ],
        [
          "BILL_CLOSURE_REFUND_APPROVED leaves state intact",
          true,
          null
        ],
        [
          "exactly one refund execution",
          true,
          "201,409"
        ],
        [
          "second refund request",
          true,
          201
        ],
        [
          "Admin REJECTED",
          true,
          200
        ],
        [
          "BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE",
          true,
          501
        ],
        [
          "BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE leaves state intact",
          true,
          null
        ],
        [
          "concurrent close with executed, rejected and legacy history",
          true,
          "200,200"
        ],
        [
          "single audited close",
          true,
          null
        ],
        [
          "read cleaning version",
          true,
          200
        ],
        [
          "cleaning required",
          true,
          null
        ],
        [
          "missing cycle",
          true,
          409
        ],
        [
          "assigned cleaning",
          true,
          200
        ],
        [
          "reuse table",
          true,
          201
        ],
        [
          "old close replay",
          true,
          200
        ],
        [
          "stale completion",
          true,
          409
        ],
        [
          "new session unchanged",
          true,
          null
        ],
        [
          "QR user limit and retry header",
          true,
          31
        ],
        [
          "eligible GET pairs",
          true,
          129
        ],
        [
          "logout",
          true,
          200
        ],
        [
          "logout invalidates refresh",
          true,
          401
        ]
      ]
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
      "skipped": 0,
      "results": [
        [
          "live codes match source mappings for all six roles",
          true,
          null
        ],
        [
          "single restaurant schema",
          true,
          null
        ],
        [
          "unique method and path",
          true,
          87
        ],
        [
          "guard and policy metadata paired",
          true,
          null
        ],
        [
          "login ADMIN",
          true,
          200
        ],
        [
          "login MANAGER",
          true,
          200
        ],
        [
          "login CASHIER",
          true,
          200
        ],
        [
          "login CHEF",
          true,
          200
        ],
        [
          "login WAITER",
          true,
          200
        ],
        [
          "login CUSTOMER",
          true,
          200
        ],
        [
          "login SECOND",
          true,
          200
        ],
        [
          "only one refresh succeeds",
          true,
          "200,401"
        ],
        [
          "revoked refresh",
          true,
          401
        ],
        [
          "protected routes reject anonymous",
          true,
          80
        ],
        [
          "all excluded role and route pairs denied",
          true,
          299
        ],
        [
          "filtered Admin list",
          true,
          200
        ],
        [
          "pagination and role filter",
          true,
          null
        ],
        [
          "reject string false",
          true,
          400
        ],
        [
          "disable fixture",
          true,
          200
        ],
        [
          "enable fixture",
          true,
          200
        ],
        [
          "assign fixture role",
          true,
          200
        ],
        [
          "role change audited",
          true,
          null
        ],
        [
          "unknown role",
          true,
          404
        ],
        [
          "self elevation denied",
          true,
          403
        ],
        [
          "duplicate permission rejected",
          true,
          400
        ],
        [
          "unknown role cannot receive permissions",
          true,
          404
        ],
        [
          "invalid analytics demand-forecast?days=x",
          true,
          400
        ],
        [
          "invalid analytics inventory-intelligence?days=0",
          true,
          400
        ],
        [
          "invalid analytics revenue?period=x",
          true,
          400
        ],
        [
          "invalid analytics revenue-forecast?horizon=x",
          true,
          400
        ],
        [
          "invalid anomaly status",
          true,
          400
        ],
        [
          "missing recommendation status",
          true,
          400
        ],
        [
          "manager anomaly investigation",
          true,
          200
        ],
        [
          "manager recommendation acceptance",
          true,
          200
        ],
        [
          "manager inventory estimates",
          true,
          200
        ],
        [
          "manager recommendations",
          true,
          200
        ],
        [
          "recommendation persisted",
          true,
          null
        ],
        [
          "manager anomaly scan",
          true,
          201
        ],
        [
          "no unrelated anomalies",
          true,
          null
        ],
        [
          "reject blank category",
          true,
          400
        ],
        [
          "create category",
          true,
          201
        ],
        [
          "category ordering",
          true,
          200
        ],
        [
          "create dish",
          true,
          201
        ],
        [
          "update dish",
          true,
          200
        ],
        [
          "strict availability",
          true,
          400
        ],
        [
          "hide dish",
          true,
          200
        ],
        [
          "hidden from public",
          true,
          404
        ],
        [
          "duplicate receipt item",
          true,
          400
        ],
        [
          "stock received",
          true,
          201
        ],
        [
          "invalid adjustment",
          true,
          409
        ],
        [
          "stock correction",
          true,
          201
        ],
        [
          "movement ledger",
          true,
          200
        ],
        [
          "quantity and movement history",
          true,
          null
        ],
        [
          "real transaction rollback of quantity and audit",
          true,
          null
        ],
        [
          "schedule staff",
          true,
          201
        ],
        [
          "duplicate shift",
          true,
          409
        ],
        [
          "checkout without checkin",
          true,
          409
        ],
        [
          "other staff shift",
          true,
          403
        ],
        [
          "employee check-in serialization",
          true,
          "201,409"
        ],
        [
          "actual staff checkin",
          true,
          null
        ],
        [
          "scheduled checkout",
          true,
          201
        ],
        [
          "correction requires reason",
          true,
          422
        ],
        [
          "manager correction",
          true,
          200
        ],
        [
          "correction reason audited",
          true,
          null
        ],
        [
          "unassigned flag off",
          true,
          403
        ],
        [
          "test-mode exception",
          true,
          201
        ],
        [
          "unassigned exception retained",
          true,
          null
        ],
        [
          "unassigned checkout",
          true,
          201
        ],
        [
          "reservation",
          true,
          201
        ],
        [
          "other reservations",
          true,
          200
        ],
        [
          "private reservation",
          true,
          null
        ],
        [
          "manager confirms",
          true,
          200
        ],
        [
          "already confirmed",
          true,
          409
        ],
        [
          "inactive QR context",
          true,
          409
        ],
        [
          "malformed QR",
          true,
          400
        ],
        [
          "unassigned table",
          true,
          403
        ],
        [
          "unassigned session open",
          true,
          403
        ],
        [
          "manager opens second table",
          true,
          201
        ],
        [
          "unassigned session read",
          true,
          403
        ],
        [
          "single active session",
          true,
          "201,409"
        ],
        [
          "Admin rotation",
          true,
          200
        ],
        [
          "one rotation and redacted audit",
          true,
          null
        ],
        [
          "old QR rejected",
          true,
          404
        ],
        [
          "resolve occupied table",
          true,
          200
        ],
        [
          "correct QR context",
          true,
          null
        ],
        [
          "unavailable order",
          true,
          422
        ],
        [
          "show dish",
          true,
          200
        ],
        [
          "mismatched session",
          true,
          409
        ],
        [
          "unassigned staff order",
          true,
          403
        ],
        [
          "other table order",
          true,
          201
        ],
        [
          "unassigned order",
          true,
          404
        ],
        [
          "own QR order",
          true,
          201
        ],
        [
          "shared session second customer",
          true,
          201
        ],
        [
          "own list",
          true,
          200
        ],
        [
          "customer order isolation",
          true,
          null
        ],
        [
          "foreign order",
          true,
          404
        ],
        [
          "foreign cancellation",
          true,
          404
        ],
        [
          "before preparation cancellation",
          true,
          201
        ],
        [
          "not ready",
          true,
          409
        ],
        [
          "skip cooking rejected",
          true,
          409
        ],
        [
          "chef starts",
          true,
          200
        ],
        [
          "during preparation cancellation",
          true,
          409
        ],
        [
          "chef ready",
          true,
          200
        ],
        [
          "billing before service",
          true,
          409
        ],
        [
          "whole line only",
          true,
          400
        ],
        [
          "concurrent whole line serving",
          true,
          "200,200"
        ],
        [
          "serve replay",
          true,
          200
        ],
        [
          "one serving audit and served parent",
          true,
          null
        ],
        [
          "second table COOKING",
          true,
          200
        ],
        [
          "second table READY",
          true,
          200
        ],
        [
          "unassigned ready service",
          true,
          403
        ],
        [
          "untouched foreign line",
          true,
          null
        ],
        [
          "one bill under contention",
          true,
          "201,409"
        ],
        [
          "bill excludes cancelled lines",
          true,
          null
        ],
        [
          "paying QR rejected",
          true,
          409
        ],
        [
          "partial cash",
          true,
          201
        ],
        [
          "partial cannot close",
          true,
          409
        ],
        [
          "single final payment",
          true,
          "201,409"
        ],
        [
          "change and paid status",
          true,
          null
        ],
        [
          "refund requested",
          true,
          201
        ],
        [
          "BILL_CLOSURE_REFUND_PENDING",
          true,
          409
        ],
        [
          "BILL_CLOSURE_REFUND_PENDING leaves state intact",
          true,
          null
        ],
        [
          "Admin APPROVED",
          true,
          200
        ],
        [
          "BILL_CLOSURE_REFUND_APPROVED",
          true,
          409
        ],
        [
          "BILL_CLOSURE_REFUND_APPROVED leaves state intact",
          true,
          null
        ],
        [
          "exactly one refund execution",
          true,
          "201,409"
        ],
        [
          "second refund request",
          true,
          201
        ],
        [
          "Admin REJECTED",
          true,
          200
        ],
        [
          "BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE",
          true,
          501
        ],
        [
          "BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE leaves state intact",
          true,
          null
        ],
        [
          "concurrent close with executed, rejected and legacy history",
          true,
          "200,200"
        ],
        [
          "single audited close",
          true,
          null
        ],
        [
          "read cleaning version",
          true,
          200
        ],
        [
          "cleaning required",
          true,
          null
        ],
        [
          "missing cycle",
          true,
          409
        ],
        [
          "assigned cleaning",
          true,
          200
        ],
        [
          "reuse table",
          true,
          201
        ],
        [
          "old close replay",
          true,
          200
        ],
        [
          "stale completion",
          true,
          409
        ],
        [
          "new session unchanged",
          true,
          null
        ],
        [
          "QR user limit and retry header",
          true,
          31
        ],
        [
          "eligible GET pairs",
          true,
          129
        ],
        [
          "logout",
          true,
          200
        ],
        [
          "logout invalidates refresh",
          true,
          401
        ]
      ]
    }
  ],
  "builds": [
    "node_modules/.cache/roms-phase1-build-yjdIfp\nPrisma schema loaded from prisma\\schema.prisma.\nThe schema at prisma\\schema.prisma is valid 🚀\n../../prisma/build/index.js validate --schema prisma/schema.prisma 0 \nPrisma schema loaded from prisma\\schema.prisma.\n\n✔ Generated Prisma Client (7.10.1) to .\\src\\generated\\prisma in 557ms\n\n../../prisma/build/index.js generate --schema prisma/schema.prisma 0 \ngenerated files 40 byte match true\n../../@nestjs/cli/bin/nest.js build 0 \ncompiled files 342\n",
    "node_modules/.cache/roms-phase1-build-Ukk1Pc\nPrisma schema loaded from prisma\\schema.prisma.\nThe schema at prisma\\schema.prisma is valid 🚀\n../../prisma/build/index.js validate --schema prisma/schema.prisma 0 \nPrisma schema loaded from prisma\\schema.prisma.\n\n✔ Generated Prisma Client (7.10.1) to .\\src\\generated\\prisma in 475ms\n\n../../prisma/build/index.js generate --schema prisma/schema.prisma 0 \ngenerated files 40 byte match true\n../../@nestjs/cli/bin/nest.js build 0 \ncompiled files 342\n"
  ]
}
```
