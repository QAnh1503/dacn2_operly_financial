# ROMS Phase 1 · Issue A · Waiter assignment management

**16 December 2026 · Implementation and isolated tests complete. Migration prepared and unapplied. Live acceptance pending.**

## A1 · Read-only preflight

Before editing, I checked `main` at `0de98322747111c55e77456704dbcbe19c7e963c` and captured the complete status including untracked paths. The 148 existing entries included work in progress across the backend and frontend. The initial content inventory matched the documentation checkpoint.

I reconciled [owner decisions](roms-phase1-owner-policy-decisions.md), the [implementation plan](roms-phase1-remaining-blockers-implementation-plan.md) and the [blocker review](roms-phase1-remaining-blockers-review.md) with the current code. The owner's latest approval limits this work to single primary coverage and MANAGER management.

- The assignment controller had list, create and end operations. It lacked a handoff endpoint and a MANAGER-only guard. Creation checked the table, waiter and shift before the write transaction. Ending could race another change. The schema allowed multiple active rows per table. The existing Batch 4 migration and all other applied migrations remain intact.
- Both assignment codes already existed. Neither had a grant. I checked the permission definitions and the complete per-role mapping builder against [saved Phase 1 evidence](roms-phase1-final-acceptance-report.md) and verified the isolated database. All 50 codes and 117 grants matched at entry. The four unassigned codes were `WAITER_ASSIGNMENT_VIEW`, `WAITER_ASSIGNMENT_MANAGE`, `PAYMENT_VERIFY_TRANSFER` and `RESERVATION_CANCEL_OWN`.
- Existing roles, permission guards, Admin editing, seed restrictions, serving tests and the Phase 1 fixture workflow were reviewed. The former fixture created coverage directly. The new scenario requires the Manager API. No existing assignment or orphaned coverage needed repair on the isolated target.
- Table, session, order and reservation reads already use current coverage. Waiter writes lock the table and recheck the active assignment. Handoff can use these checks without modifying order ownership or adding a second access model.

## A2 · Manager API and ownership

The common route is `/api/v1/operations/waiter-assignments`. Each operation requires JWT authentication, MANAGER and the indicated live grant. The service independently verifies the active Manager and locks the relevant user and grant rows inside the transaction. ADMIN, WAITER, CHEF, CUSTOMER and CASHIER receive no roster or management access.

| Method | Grant | Contract |
| --- | --- | --- |
| GET collection | `WAITER_ASSIGNMENT_VIEW` | Current and ended rows with actors, timestamps, table details, waiter identity, active flag and per-table `rosterVersion`. The table projection excludes QR tokens. |
| POST collection | `WAITER_ASSIGNMENT_MANAGE` | Supply `tableId`, `waiterId`, UUID v4 `operationId` and integer `expectedRosterVersion`. Optional `shiftAssignmentId` must belong to the waiter. |
| POST `/:id/reassign` | `WAITER_ASSIGNMENT_MANAGE` | The path identifies the expected active assignment. Supply the replacement `waiterId`, UUID v4 `operationId` and optional matching shift. The service derives the table. |
| PATCH `/:id/end` | `WAITER_ASSIGNMENT_MANAGE` | End only the expected active row. Preserve history. A repeated end conflicts without a second audit. |

**Client contract.** Creation now requires the operation ID and roster version. Use zero if the table has no assignment history. Otherwise use the version returned by GET. Each retained row contributes one for creation and one more if ended. A handoff advances the version by two. The version therefore detects a full create/end cycle on a currently vacant table. The rule depends on retaining history.

**Concurrency.** The existing serializable transaction helper permits three total attempts for recognized database conflicts. Each attempt rechecks authority and takes the same table lock used by operations. The service checks current coverage under that lock, rejects ambiguity and self-assignment, and locks the active WAITER and optional matching shift. A conditional update requires the expected ID, table, null end timestamp and exactly one affected row. In a handoff, the end, replacement and both audit records commit together. `WAITER_TABLE_ASSIGNMENT_ENDED` and `WAITER_TABLE_ASSIGNED` share an operation ID. Failed creation or audit rolls the transaction back.

**Replays and failures.** An exact create or handoff replay by the same Manager returns its still-current assignment. The service checks the operation, resource, waiter, shift, expected predecessor and version. A cleared optional shift cannot turn a changed request into a valid replay. Stale IDs, repeated ends, conflicting requests, ambiguous coverage and uniqueness conflicts return 409. Missing rows return 404, ineligible targets or mismatched shifts 422, invalid DTOs 400 and denied roles or self-assignment 403.

**Scope after commit.** The outgoing waiter loses table-scoped access. The replacement follows the existing active-coverage rules. The original customer and staff on each order are unchanged. I checked these paths under `/api/v1` in the operations and workflows modules.

| Surface | Existing check preserved |
| --- | --- |
| GET `/operations/tables`, `/operations/tables/:id`, `/operations/sessions`, `/operations/sessions/:id` | Active coverage for WAITER lists, requested table and session detail |
| GET `/orders`, `/orders/:id`, `/reservations/mine` | Current waiter assignment through the table relation, with separate customer ownership |
| POST `/operations/sessions`, POST `/orders`, PATCH `/operations/tables/:id/status` | Table lock and active waiter check in the transaction, with existing cleaning and session rules |
| POST `/orders/:orderId/items/:itemId/serve` | Active assignment under a shared row lock, existing session, parent order and whole-line checks |
| PATCH `/admin/roles/:id/permissions` | Restrict assignment codes to MANAGER. Preserve the Admin `$executeRaw` advisory lock, actor recheck and other role restrictions. |

## Forward migration and database gate

[Review the complete SQL](../backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql). SHA-256 `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc`.

The transaction locks the two affected tables, checks the Manager role and both existing codes, and refuses any preexisting assignment grant or overlapping active rows. It creates `table_waiter_assignments_one_active_idx`, unique on `table_id` where `ended_at IS NULL`. It inserts exactly two role-permission pairs by role name and code and verifies the row count. A failed prerequisite or statement aborts the transaction. Preserve the prior checkpoint and investigate any conflicting rows before a reviewed forward correction. Never delete history to force the index.

| Inventory | Verified | Projected | Change |
| --- | ---: | ---: | --- |
| Permission codes | 50 | 50 | None |
| Role-permission pairs | 117 | 119 | Two additions |
| MANAGER | 34 | 36 | `WAITER_ASSIGNMENT_VIEW`, `WAITER_ASSIGNMENT_MANAGE` |
| ADMIN | 40 | 40 | None |
| CASHIER | 13 | 13 | None |
| WAITER | 13 | 13 | None |
| CHEF | 11 | 11 | None |
| CUSTOMER | 6 | 6 | None |

The final source mapping comparison found exactly this delta with zero removals. `ORDER_SERVE` remains exclusive to WAITER and `BILL_CLOSE` to CASHIER. There were no permission edits, temporary grants, seeds, fixture writes or migration applications.

**Read-only identity evidence.** I verified the isolated Docker binding and pinned container before accessing PostgreSQL. The originally stopped container was started for read-only verification. After verifying zero other client connections I returned it to its original stopped state and confirmed that state by inspection.

- Container `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`, loopback `127.0.0.1:55432`, PostgreSQL 16.15, internal `172.21.0.2:5432`.
- Database `roms_phase2b_test_20261215_131643_38b348`, user `roms_test_app_20261215_131643_38b348`, non-superuser, read-only on. Cluster `roms_isolated_20261215_131643_38b348`, database OID `16389`, system identifier `7719519442926030882`.
- All 11 finished migration checksums matched. Only `20261218130000_issue_a_manager_waiter_assignments` is pending among 12 local migrations. Assignment rows, duplicate active tables and instances of the proposed index were all zero. All 33 table fingerprints matched the saved post-Batch 9.5 evidence.
- The read-only driver submitted Parse and Sync for six outer statements. It never bound or executed the migration. This check does not validate procedural execution, actual index creation or real lock behavior. Neither the main database nor the historical restore was accessed.

## Exact file inventory

These are the 13 existing files edited and three new files relative to the starting workspace. The entry state already included 12 of the edited files as untracked and the schema as modified.

| State | Path | Issue A work |
| --- | --- | --- |
| Edited | `backend/prisma/schema.prisma` | Mirror the partial unique index. |
| Edited | `backend/src/auth/permission-policy.ts` | Allow both assignment codes only for MANAGER. |
| Edited | `backend/src/modules/admin/admin.service.ts` | Report wrong-role permission denials and preserve Admin locking. |
| Edited | `backend/src/modules/admin/tests/admin.service.spec.ts` | Test permission changes, role exclusions and Admin safeguards. |
| Edited | `backend/src/modules/operations/dto/operations.dto.ts` | Validate operation IDs and creation version. |
| Edited | `backend/src/modules/operations/operations.controller.ts` | Restrict all four routes and expose handoff. |
| Edited | `backend/src/modules/operations/operations.service.ts` | Enforce live grants, single coverage, replay, history and atomic transfer. |
| Edited | `backend/src/modules/operations/tests/serving.service.spec.ts` | Exercise serving against ending and replacement. |
| Edited | `backend/src/prisma/seed-role-permissions.spec.ts` | Check exclusive role mapping. |
| Edited | `backend/src/prisma/seed-role-permissions.ts` | Add only the two Manager codes to the mapping source. |
| Edited | `backend/test/phase1/preflight.mjs` | Check the pending and applied inventories and index, and parse the proposed SQL without execution. |
| Edited | `backend/test/phase1/runtime.mjs` | Require the applied checkpoint before live tests and prepare a second WAITER identity. |
| Edited | `backend/test/phase1/workflows.mjs` | Use Manager provisioning, handoff, scope loss, history and end in the deferred HTTP scenario. |
| New | `backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql` | Add the forward-only index and two grants. |
| New | `backend/src/modules/operations/tests/waiter-assignments.service.spec.ts` | Test authorization, validation, ownership, rollback, concurrency and replay. |
| New | `docs/roms-phase1-issue-a-implementation-report.md` | Record the implementation and approval boundary. |

## Test and verification evidence

The following commands ran from `E:\DACN2\backend`. Repeated runs overlap. The final full suite had **386 passed, 0 failed, 0 skipped**. The final two focused suites comprised 27 assignment cases and 33 serving cases.

| Command | Result | Exit |
| --- | --- | ---: |
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/admin/tests/admin.service.spec.ts src/prisma/seed-role-permissions.spec.ts src/auth/tests` | 71 passed in 5 files | 0 |
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/serving.service.spec.ts` | 31 passed in 1 file before the added handoff races | 0 |
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/waiter-assignments.service.spec.ts` | 23 passed in 1 file before additional cases | 0 |
| `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/waiter-assignments.service.spec.ts src/modules/operations/tests/serving.service.spec.ts` | 57 passed in 2 files at the intermediate checkpoint, then **60 passed in 2 files** on final source | 0 |
| `pnpm exec vitest run --no-cache --configLoader runner` | 383 passed in 29 files at the intermediate checkpoint, then **386 passed in 29 files** on final source | 0 |
| `pnpm exec tsc --noEmit --incremental false` | Passed at each checkpoint including final source | 0 |
| `node --check test/phase1/preflight.mjs` | Syntax passed | 0 |
| `node --check test/phase1/runtime.mjs` | Syntax passed | 0 |
| `node --check test/phase1/workflows.mjs` | Syntax passed | 0 |
| `node test/phase1/build.mjs` | Isolated Prisma validation, generation and Nest build passed at each checkpoint | 0 |
| `node test/phase1/preflight.mjs` | Read-only isolated checkpoint passed, source SQL checksum verified | 0 |

**Evidence from simulations.** The focused tests exercise JWT, role and grant metadata, non-Manager denials, inactive or unauthorized actors, invalid waiter or shift, self-assignment, exact replay and stale IDs. Two simultaneous creates, ends, handoffs and a mixed end/handoff each yielded one successful mutation. Tests forced a conditional-update miss, unique collision, audit failure and serialization retry. They verify intact history and rollback, a target becoming ineligible on retry, no duplicate audits and no stale recreation after coverage ends.

The tests use controlled transaction and row-lock doubles. One serving write finished before the handoff. In the reverse order the old waiter was denied and the new waiter could serve. Cleaning queued behind handoff was denied to the outgoing waiter. Reusing the same identities after commit changed access to table, session, order and reservation lists and detail endpoints where applicable. Original order attribution remained intact. These are service-level results.

**Isolated builds.** The repository build helper used a fresh ignored copy for each run, with no database connection. Prisma 7.10.1 validated the schema, generated 40 files, then the helper built the copied workspace client with Nest. The final copy emitted 342 compiled files. I also tested a separate copy retaining the newly generated client. The commands below ran inside the cache copies, each with exit 0. The second build used the final three commands.

```powershell
node ../../prisma/build/index.js validate --schema prisma/schema.prisma
node ../../prisma/build/index.js generate --schema prisma/schema.prisma
node ../../typescript/bin/tsc --noEmit --incremental false
node ../../@nestjs/cli/bin/nest.js build
```

The fresh client differed in `internal/class.ts` and `models/TableWaiterAssignment.ts` under `src/generated/prisma`. The normal client and compiled outputs remain intact. Regenerate for release with the reviewed schema. Ignored build copies under `backend/node_modules/.cache/` are outside the project change inventory. Final copies were `roms-phase1-build-gFyTtJ` and `roms-issue-a-fresh-BZvflj`.

## Git and preservation

I compared complete outputs of `git --no-optional-locks status --short --branch --untracked-files=all` at entry and exit. `git --no-optional-locks branch --show-current` and `git --no-optional-locks rev-parse HEAD` confirmed the same branch and commit. `git --no-optional-locks diff --cached --name-status` was empty. `git --no-optional-locks diff --check -- backend/prisma/schema.prisma` exited 0 with a Windows LF-to-CRLF advisory.

| Status | Entry | Exit |
| --- | ---: | ---: |
| Modified | 24 | 24 |
| Deleted | 18 | 18 |
| Untracked | 106 | 109 |
| Staged | 0 | 0 |
| Total paths | 148 | 151 |

All 148 original status entries survived. Only the three new paths in the inventory appeared in status. No additional deletion, rename, staging, branch operation, reset, stash, commit or push occurred. The content comparison covered 988 starting files and 991 final files, excluding dependency and build caches except the preserved preparation directory. Exactly 13 existing hashes changed, all listed above. No prior path disappeared.

- All 321 normal compiled outputs and 40 generated Prisma files matched the approved manifest and Admin refresh hashes. The three preparation artifacts, refresh evidence and two stored Admin backups were unchanged.
- All 58 inventoried frontend files, 413 reference files under `Roms_6roles`, 11 applied SQL files, existing documentation, environment files and unrelated changes retained their starting hashes. The seed mapping source changed as listed, with no seed execution.
- No frontend work, Issues B, C or D, or Phase 2 work began. Refund Policy A and the block on REFUNDED-dependent closure remain unchanged.

## Remaining boundary

The isolated database still has no assignment grants. The new Manager API remains unavailable there until separate approval and application. The live workflow is prepared and syntax-checked only. It requires the applied checkpoint, correct mappings and index before fixture writes. No HTTP fixture scenario or live database race ran in this task. Live acceptance still requires authorized verification of all six roles, handoff with existing identities, the database constraint, transactional behavior and fixture cleanup against a new post-migration baseline.

Optional WAITER roster visibility, shared coverage, shift-boundary behavior and automatic termination remain off. A matching shift reference does not impose time or attendance rules. Manual end retains the existing behavior, including during service. No occupied-table handoff requirement, mandatory reason, automatic deactivation cleanup or new historical-session visibility rule was introduced.

**Stopped at the explicit migration approval gate.** No full Phase 1 acceptance is claimed.
