# Batch 9 · Administration

**Stage 2 · Source and unit checks passed.** The [runtime evidence](roms-phase1-regression-report.md) records which Admin endpoints were actually reached through Nest and PostgreSQL.

All seven AdminController operations use JWT and database permissions. The service independently checks the live active Admin role. The user projection omits credential fields. Lists filter by role and page, ordered by full name then UUID. Existing user updates are activation and role changes. The approved existing-user contract has no user creation, arbitrary profile editing, role creation or permission creation. A search of production services found no second user/role mutation controller.

| Endpoint under /api/v1/admin | Permission | Coverage |
| --- | --- | --- |
| GET users, GET users/:id | ADMIN_USER_MANAGE | Pagination defaults, role filter, safe projection and detail lookup inspected |
| PATCH users/:id/active | ADMIN_USER_MANAGE | Reject string booleans, protect last active Admin, audit transitions |
| PATCH users/:id/role | ROLE_MANAGE | Validate target, role, actor, last active Admin and transaction lock |
| GET roles | ROLE_MANAGE | Role, user count and permissions projection |
| GET permissions | PERMISSION_MANAGE | Definitions ordered by code |
| PATCH roles/:id/permissions | PERMISSION_MANAGE | Unknown, duplicate and unresolved codes, two restricted grants across all roles, protected Admin permissions and audit |

Previously an actor could lose Admin access while waiting for the advisory lock. All three mutations now share the transaction-scoped $executeRaw lock and reload the active Admin after acquisition. This also serializes concurrent replacement of permission sets. Validation rejects a string value that implicit conversion could turn into an unintended activation. The production permission editor was tested with in-memory doubles only. No persistent role permissions were edited.

## Verification from backend

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests/admin.service.spec.ts -t 'rechecks Admin access|rejects duplicate grants'` exited 0 — Test Files  1 passed (1), Tests  2 passed | 28 skipped (30).
- `pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests src/auth/tests src/prisma/seed-role-permissions.spec.ts` exited 0 — Test Files  5 passed (5), Tests  60 passed (60).
- `pnpm exec tsc --noEmit --incremental false` exited 0.

The focus filter selected two tests and excluded 28. The five-file run included all 30 Admin tests. Changes are limited to this report and the following files.

- `backend/src/modules/admin/admin.service.ts`
- `backend/src/modules/admin/dto/admin.dto.ts`
- `backend/src/modules/admin/tests/admin.service.spec.ts`

## Machine-readable evidence

```json
{
  "stage": 2,
  "status": "PASS WITH ISSUES",
  "files": [
    "backend/src/modules/admin/admin.service.ts",
    "backend/src/modules/admin/dto/admin.dto.ts",
    "backend/src/modules/admin/tests/admin.service.spec.ts"
  ],
  "checks": [
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests/admin.service.spec.ts -t 'rechecks Admin access|rejects duplicate grants'",
      "exit": 0,
      "summary": [
        "Test Files  1 passed (1)",
        "Tests  2 passed | 28 skipped (30)",
        "Duration  2.23s (transform 232ms, setup 0ms, collect 1.39s, tests 19ms, environment 1ms, prepare 342ms)"
      ],
      "specs": [
        "src/modules/admin/tests/admin.service.spec.ts (30)"
      ]
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests src/auth/tests src/prisma/seed-role-permissions.spec.ts",
      "exit": 0,
      "summary": [
        "Test Files  5 passed (5)",
        "Tests  60 passed (60)",
        "Duration  1.99s (transform 316ms, setup 0ms, collect 3.17s, tests 92ms, environment 2ms, prepare 1.85s)"
      ],
      "specs": [
        "src/prisma/seed-role-permissions.spec.ts (11)",
        "src/auth/tests/permission.guard.spec.ts (13)",
        "src/auth/tests/roles.guard.spec.ts (3)",
        "src/auth/tests/auth.service.spec.ts (3)",
        "src/modules/admin/tests/admin.service.spec.ts (30)"
      ]
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "summary": [],
      "specs": []
    }
  ]
}
```
