# Batches 1B–8 acceptance

**Stage 1 · Service tests passed. Runtime checks are tracked in the [regression report](roms-phase1-regression-report.md).** All persistence in this stage was simulated in memory. The broad run includes the focused cases.

| Batch | Verified at this stage | Outstanding boundary |
| --- | --- | --- |
| 1B | No active restaurant/branch key references in backend source or schema. Forward removal migration retained. | Live catalog and migration history require isolated verification. |
| 2 | Six role definitions, all-of and fail-closed checks, scoped seed mappings. | The new grants are pending. Existing assignments and permission inventory require a live check. |
| 3 | Public lists exclude inactive categories and unavailable dishes. Blank names and string booleans could previously slip through transformation. DTOs now reject both. | Staff category and availability HTTP operations require live evidence. |
| 4 | Rechecked and locked waiter assignment inside session opening and staff ordering. Staff order placement locks table then session and verifies occupancy. Direct customer entry to staff ordering is denied even if the wrong permission were assigned. QR ordering retains shared sessions and individual ownership. | Assignment administration permissions remain unassigned. |
| 5 | Preparation and cancellation share the parent lock. Reservation list ownership, confirmation compare-and-set and kitchen transitions covered by source and workflow tests. | Availability is provisional. Owner has approved confirmation only. Customer cancellation of reservations has no grant. |
| 6 | Inspected receipt detail creation, balance increments, movement and audit in one transaction. Tests reject duplicated items and negative adjustments. | Positive receipt, ledger and balance checks require live data. |
| 7 | Billing now checks every non-rejected line and requires at least one served line per order. Payment and refund operations retry recognized serialization errors only. Refund history is cashier-scoped. Partial payments, change and retry behavior exercised. | Transfers stay pending. Review and execution are Admin-only. No remaining debt inference for REFUNDED. |
| 8 | Employee locks, 30-minute early boundary, late and overnight attendance, actual times, default-off development/test exceptions with and without assignment, checkout sequence, corrections and reason audits are covered. | Live concurrency is a separate test. No automatic lateness inference. |

## Verification from backend

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/operations.service.spec.ts src/modules/catalog/tests/catalog.service.spec.ts src/modules/finance/tests/finance.service.spec.ts` exited 0 — Test Files  3 passed (3), Tests  21 passed (21).
- `pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/prisma/seed-role-permissions.spec.ts src/modules/catalog/tests src/modules/operations/tests src/modules/workflows/tests src/modules/inventory/tests src/modules/finance/tests src/modules/attendance/tests` exited 0 — Test Files  16 passed (16), Tests  197 passed (197).
- `pnpm exec tsc --noEmit --incremental false` exited 0.

Reviewed the before/after SHA-256 inventory. Source and tests edited in this stage are listed below. This report is the only additional file.

- `backend/src/modules/catalog/dto/catalog.dto.ts`
- `backend/src/modules/catalog/tests/catalog.service.spec.ts`
- `backend/src/modules/finance/finance.service.ts`
- `backend/src/modules/finance/tests/finance.service.spec.ts`
- `backend/src/modules/operations/operations.service.ts`
- `backend/src/modules/operations/tests/operations.service.spec.ts`

## Machine-readable evidence

```json
{
  "stage": 1,
  "status": "PASS WITH ISSUES",
  "scope": "Source and isolated unit verification",
  "files": [
    "backend/src/modules/catalog/dto/catalog.dto.ts",
    "backend/src/modules/catalog/tests/catalog.service.spec.ts",
    "backend/src/modules/finance/finance.service.ts",
    "backend/src/modules/finance/tests/finance.service.spec.ts",
    "backend/src/modules/operations/operations.service.ts",
    "backend/src/modules/operations/tests/operations.service.spec.ts"
  ],
  "checks": [
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests/operations.service.spec.ts src/modules/catalog/tests/catalog.service.spec.ts src/modules/finance/tests/finance.service.spec.ts",
      "exit": 0,
      "summary": [
        "Test Files  3 passed (3)",
        "Tests  21 passed (21)",
        "Duration  14.07s (transform 371ms, setup 0ms, collect 25.95s, tests 81ms, environment 1ms, prepare 2.26s)"
      ],
      "specs": [
        "src/modules/operations/tests/operations.service.spec.ts (7)",
        "src/modules/finance/tests/finance.service.spec.ts (8)",
        "src/modules/catalog/tests/catalog.service.spec.ts (6)"
      ]
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/auth/tests src/prisma/seed-role-permissions.spec.ts src/modules/catalog/tests src/modules/operations/tests src/modules/workflows/tests src/modules/inventory/tests src/modules/finance/tests src/modules/attendance/tests",
      "exit": 0,
      "summary": [
        "Test Files  16 passed (16)",
        "Tests  197 passed (197)",
        "Duration  9.09s (transform 3.45s, setup 0ms, collect 39.57s, tests 943ms, environment 7ms, prepare 6.23s)"
      ],
      "specs": [
        "src/prisma/seed-role-permissions.spec.ts (11)",
        "src/modules/attendance/tests/attendance-records.spec.ts (5)",
        "src/modules/operations/tests/lifecycle-locks.spec.ts (8)",
        "src/modules/operations/tests/qr-rate-limit.guard.spec.ts (5)",
        "src/modules/operations/tests/order-preparation-concurrency.spec.ts (7)",
        "src/modules/finance/tests/finance.service.spec.ts (8)",
        "src/modules/attendance/tests/attendance.service.spec.ts (36)",
        "src/modules/workflows/tests/workflows.service.spec.ts (6)",
        "src/auth/tests/permission.guard.spec.ts (13)",
        "src/modules/operations/tests/operations.service.spec.ts (7)",
        "src/modules/inventory/tests/inventory.service.spec.ts (2)",
        "src/modules/catalog/tests/catalog.service.spec.ts (6)",
        "src/auth/tests/roles.guard.spec.ts (3)",
        "src/auth/tests/auth.service.spec.ts (3)",
        "src/modules/operations/tests/serving.service.spec.ts (31)",
        "src/modules/operations/tests/qr.service.spec.ts (46)"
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
