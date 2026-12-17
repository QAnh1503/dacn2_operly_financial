# ROMS Batch 9.5 Stage 1 backend test report

**Status: independent backend source implemented and unit-tested. Stopped at the permission migration approval gate.**

Scope covers Customer QR resolution, Admin QR rotation, assigned Waiter serving and source restrictions on the two approved permissions. Tests used in-memory doubles. Database identity, database contents, HTTP routing against a running application and PostgreSQL lock behavior were not tested in this stage.

## Implemented behavior

| Entry point | Authorization and behavior |
| --- | --- |
| `POST /api/v1/customer/qr/resolve` | Requires authenticated CUSTOMER and `ORDER_CREATE_CUSTOMER`. Validates the exact token, an OCCUPIED table and one active OPEN session. Returns only table and session identity. Malformed requests receive 400, unknown or rotated tokens 404, ineligible or ambiguous sessions 409 and throttled requests 429 with `Retry-After`. Successful responses use `Cache-Control: no-store`. |
| Customer order creation | Revalidates the token, table and session in its own transaction using the same table lock as rotation. Each order retains its authenticated customer owner, including when customers share a session. |
| `POST /api/v1/admin/tables/:id/qr/rotate` | Requires authenticated ADMIN and `ADMIN_USER_MANAGE`, then rechecks current Admin role and activation. Replaces the token and records the audit in one transaction. Returns the new token only in the authorized no-store response. Audit records the change without either token. |
| Future table seed upsert | Uses 32 cryptographically random bytes encoded as base64url on create. The update branch preserves the existing token. A failed table upsert produces a fixed error before it reaches the seed logger. |
| `POST /api/v1/orders/:orderId/items/:itemId/serve` | Requires WAITER, `ORDER_SERVE` and an active assignment to the table. Locks the table, session, order and qualifying assignment. Serves the whole READY line in the active OPEN session. The parent becomes SERVED when all non-rejected lines are served. Item, parent and audit share a transaction. Authorized replay produces no duplicate audit. |
| Admin role-permission replacement and seed mapping | Restricts `ORDER_SERVE` to WAITER and `BILL_CLOSE` to CASHIER. The Admin catch-all excludes both codes. The four previously unresolved permissions stay restricted. Both Admin advisory locks still use `$executeRaw`. |

The resolver permits 30 requests per authenticated account and 120 per direct peer IP in each 60-second window. Its in-memory counters cover one process, with a cap of 10,000 active buckets. The direct socket address determines the IP bucket. A deployment behind a proxy shares that peer’s quota, and multiple backend processes have independent quotas.

## Executed checks

Commands ran from `backend`. The focused runs overlap with the full suite. Each count below belongs to its own run.

| Run | Files | Tests | Result |
| --- | ---: | ---: | --- |
| Permission policy, seed mappings and Admin service | 2 | 39 | Passed |
| Initial QR, rate limiter, transaction helper and existing operations/preparation regressions | 5 | 58 | Passed |
| Serving plus existing operations, preparation/cancellation and workflows | 4 | 48 | Passed |
| Final `pnpm exec vitest run` | 26 | **286** | All passed, zero failures or skips |
| `pnpm exec tsc --noEmit --incremental false` | — | — | Passed, exit 0 |

The final suite includes 39 QR tests, 5 rate-limiter tests, 8 transaction-helper tests and 31 serving tests. Test cases cover token rotation versus order creation in both commit orders, individual ownership, audit failure, collision exhaustion, invalid inputs, assignment ending versus serving, same-line and different-line serving, parent state, replay and partial-order billing rejection. Permission tests cover each restricted code across all six roles. Concurrency and rollback use in-memory simulations. Existing backend preparation, cancellation and Manager analytics tests also passed.

## Files and Git status

Branch `main` at `0de98322747111c55e77456704dbcbe19c7e963c` throughout. Counts below use `git status --porcelain=v1 --untracked-files=all`. All initial entries were preserved. Several source files already appeared as untracked at the start, so the file inventory uses SHA-256 comparisons as well as Git.

| Checkpoint | Tracked modified | Tracked deleted | Untracked | Total |
| --- | ---: | ---: | ---: | ---: |
| Start | 21 | 18 | 76 | 115 |
| After permission unit | 21 | 18 | 77 | 116 |
| After QR unit | 21 | 18 | 86 | 125 |
| After serving and final source verification | 21 | 18 | 87 | 126 |
| With this report | 21 | 18 | 88 | 127 |

**Existing files edited during Stage 1**

- `backend/src/modules/admin/admin.service.ts`
- `backend/src/modules/admin/tests/admin.service.spec.ts`
- `backend/src/modules/operations/dto/operations.dto.ts`
- `backend/src/modules/operations/operations.controller.ts`
- `backend/src/modules/operations/operations.module.ts`
- `backend/src/modules/operations/operations.service.ts`
- `backend/src/prisma/seed-role-permissions.spec.ts`
- `backend/src/prisma/seed-role-permissions.ts`
- `backend/src/prisma/seed.ts`

**Files added during Stage 1**

- `backend/src/auth/permission-policy.ts`
- `backend/src/modules/operations/dto/qr.dto.ts`
- `backend/src/modules/operations/guards/qr-rate-limit.guard.ts`
- `backend/src/modules/operations/lifecycle-locks.ts`
- `backend/src/modules/operations/qr-token.ts`
- `backend/src/modules/operations/qr.controller.ts`
- `backend/src/modules/operations/qr.service.ts`
- `backend/src/modules/operations/tests/lifecycle-locks.spec.ts`
- `backend/src/modules/operations/tests/qr-rate-limit.guard.spec.ts`
- `backend/src/modules/operations/tests/qr.service.spec.ts`
- `backend/src/modules/operations/tests/serving.service.spec.ts`
- `docs/roms-batch95-backend-test-report.md`

The Stage 1 workspace comparisons found no newly deleted or staged files. All 321 compiled outputs, including the two previously refreshed Admin files, all 40 generated Prisma files, the existing migration files and the three preparation JSON files matched their starting hashes. The frontend, read-only reference project, schema, environment files and existing plan and baseline reports also matched the snapshot. No commit or push was made.

## Remaining gates

- **Permission migration — awaiting separate approval.** The last verified Stage 0 database inventory had no `ORDER_SERVE` code and no grants for `BILL_CLOSE`. Source changes do not grant access to an installed database. No migration was prepared or applied, no permissions were granted, and no seed was run.
- **HTTP and PostgreSQL integration — not tested.** There was no database connection, persistent fixture, write, real token rotation, application startup or production build. The preserved compiled backend does not contain these new routes. Database-backed verification requires separate authorization for the isolated environment.
- **Bill/session closure — blocked.** Refund Policy A remains authoritative. The model has no authoritative remaining-obligation field or settlement disposition after a refund, and it cannot reconcile a legacy refund with an executed request as one economic event. Neither the presence nor absence of debt can be inferred from `REFUNDED`. There is no closure endpoint or accounting workaround in this change. Both obligation-dependent cases remain blocked.
- **Batch 9.5 acceptance and Batch 10.** Full acceptance remains open. This stage made no UI changes and performed no browser tests.

Prior database inventory and the approved refund decision are recorded in the [Stage 0 baseline](roms-batch95-batch10-baseline-report.md) and [implementation plan](roms-batch95-implementation-plan.md).
