# Phase 1 · Batch 9.5

**BLOCKED** for REFUNDED obligation adjudication. The independent workflows and the explicitly approved isolated permission migration are ready for the [Stage 4 runtime campaign](roms-phase1-regression-report.md).

## Workflow review

- CUSTOMER resolves a persistent table token under authentication and rate limiting. The transaction checks the table/session relationship before locking the submitted session and rechecks state under lock. Individual ownership survives a shared session. There is no independent QR expiry time in this model. Rotation invalidates the old value and eligibility depends on live table/session state.
- ADMIN rotates with cryptographic randomness and a single transaction for update and audit. Collision and serialization retries share three attempts total. Seed updates preserve existing tokens. No real tokens are recorded here.
- Assigned WAITER serves whole READY lines. Parent progression, replay and audit uniqueness have service tests. CHEF retains preparation. See Stage 4 for simultaneous requests.
- Added CASHIER + BILL_CLOSE POST /api/v1/bills/:id/close. The handler returns HTTP 200 on success. The serializable transaction locks the table, session, ordered parent rows, bills and payments, with at most three attempts. It checks OCCUPIED, PAYING, one applicable PAID bill, served lines, totals and successful tender coverage. It closes the session with actor and timestamp, moves the table to CLEANING and writes two audits. Replay requires matching history and leaves a reused table alone.
- PATCH /api/v1/operations/tables/:id/status accepts cleaning completion from ADMIN, MANAGER or the assigned WAITER under existing access rules. Supply expectedUpdatedAt from the table read for CLEANING → AVAILABLE. This additional request field distinguishes cleaning cycles. Active sessions and stale versions cannot be overwritten.
- Refund Policy A uses HTTP 409 BILL_CLOSURE_REFUND_PENDING or BILL_CLOSURE_REFUND_APPROVED. EXECUTED, REJECTED and legacy history alone are insufficient grounds to deny closure. No refund records are changed by closure.

## Unresolved evidence

Payment status, billed total, tender, change, legacy refunds and request state do not establish whether a return of funds discharged the underlying obligation or payment is still due. No authoritative decision connects a REFUNDED payment to that disposition. The check returns HTTP 501 BILL_CLOSURE_OBLIGATION_EVIDENCE_UNAVAILABLE and changes nothing. Neither the settled nor the outstanding case is accepted as implemented. The owner approved the design direction for later review only. Propose a versioned audited disposition per bill and payment, linked to the relevant refund evidence, decision actor and time. Require an explicit settled or outstanding outcome. Unknown, stale or inconsistent evidence stays unavailable. Confirm who may decide and when the disposition expires before any schema or implementation work.

## Isolated permission migration

The owner explicitly approved only 20261218120000_batch95_serving_bill_closure_permissions, SHA-256 `8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00`, on roms_phase2b_test_20261215_131643_38b348 at 127.0.0.1 port 55432. Docker identity, cluster and PostgreSQL identity were rechecked, then all 33 table fingerprints, ten history checksums and current grants matched the prior read-only preflight. SQL review found transactional preconditions, unique constraints and two conflict-safe inserts. The server parsed all five outer statements. The approved deployment subsequently executed the procedural checks.

|Inventory|Before|After|
|---|---:|---:|
|Codes|49|50|
|Mappings|115|117|
|ADMIN|40|40|
|MANAGER|34|34|
|CASHIER|12|13|
|CHEF|11|11|
|WAITER|12|13|
|CUSTOMER|6|6|

Only ORDER_SERVE for WAITER and BILL_CLOSE for CASHIER were added. No prior grant was removed. Only _prisma_migrations, permissions and role_permissions changed fingerprints. No previous SQL changed. No seed, direct grant, main database or historical restore was used.

## Commands and evidence

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/finance/tests/closure.service.spec.ts src/modules/operations/tests/operations.service.spec.ts` exited 0 — Test Files  2 passed (2), Tests  42 passed (42).
- `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests src/modules/finance/tests src/modules/workflows/tests src/auth/tests/permission.guard.spec.ts src/prisma/seed-role-permissions.spec.ts` exited 0 — Test Files  11 passed (11), Tests  177 passed (177).
- `pnpm exec tsc --noEmit --incremental false` exited 0.
- `node test/phase1/preflight.mjs` from backend exited 0 before and after. The earlier pre-application version now corresponds to --before. Two initial protocol probes exited 1 because the parse-only client missed the active query queue. The corrected probe passed before application.
- A sandbox child-process denial (EPERM, wrapper exit 1) occurred before CLI status. The authorized run used a fresh allowlisted environment, no dotenv and a copied schema, lock and checksum-verified migration set in backend/node_modules/.cache/roms-p1-approved-UwLRam. The config referenced the pinned in-memory URL. Commands below used the backend-local CLI via Node. The initial status exit 1 reported exactly the expected pending file.
- `node ../../prisma/build/index.js migrate status --config prisma.config.ts` exited 1. 11 migrations found in prisma/migrations Following migration have not yet been applied: 20261218120000_batch95_serving_bill_closure_permissions
- `node ../../prisma/build/index.js migrate deploy --config prisma.config.ts` exited 0. 11 migrations found in prisma/migrations Applying migration `20261218120000_batch95_serving_bill_closure_permissions` All migrations have been successfully applied.
- `node ../../prisma/build/index.js migrate status --config prisma.config.ts` exited 0. 11 migrations found in prisma/migrations Database schema is up to date!
- Recovery requires stopping further writes, retaining history and investigating any mismatch. An owner-reviewed forward correction would have to account for later usage. Never edit the applied SQL or remove unrelated grants.

## Files changed in Stage 3

- backend/src/modules/finance/finance.controller.ts
- backend/src/modules/finance/finance.service.ts
- backend/src/modules/finance/tests/closure.service.spec.ts
- backend/src/modules/operations/dto/operations.dto.ts
- backend/src/modules/operations/operations.controller.ts
- backend/src/modules/operations/operations.service.ts
- backend/src/modules/operations/tests/operations.service.spec.ts
- backend/test/phase1/preflight.mjs

The protected output comparison was clean. Tests in this section use mocks. The isolated database inventory and migration evidence are live.

## Machine-readable evidence

```json
{
  "stage": 3,
  "status": "BLOCKED",
  "files": [
    "backend/src/modules/finance/finance.controller.ts",
    "backend/src/modules/finance/finance.service.ts",
    "backend/src/modules/finance/tests/closure.service.spec.ts",
    "backend/src/modules/operations/dto/operations.dto.ts",
    "backend/src/modules/operations/operations.controller.ts",
    "backend/src/modules/operations/operations.service.ts",
    "backend/src/modules/operations/tests/operations.service.spec.ts",
    "backend/test/phase1/preflight.mjs"
  ],
  "commands": [
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/finance/tests/closure.service.spec.ts src/modules/operations/tests/operations.service.spec.ts",
      "exit": 0,
      "summary": [
        "Test Files  2 passed (2)",
        "Tests  42 passed (42)",
        "Duration  3.20s (transform 467ms, setup 0ms, collect 2.98s, tests 115ms, environment 1ms, prepare 795ms)"
      ],
      "specs": [
        "src/modules/operations/tests/operations.service.spec.ts (14)",
        "src/modules/finance/tests/closure.service.spec.ts (28)"
      ]
    },
    {
      "command": "pnpm exec vitest run --no-cache --configLoader runner src/modules/operations/tests src/modules/finance/tests src/modules/workflows/tests src/auth/tests/permission.guard.spec.ts src/prisma/seed-role-permissions.spec.ts",
      "exit": 0,
      "summary": [
        "Test Files  11 passed (11)",
        "Tests  177 passed (177)",
        "Duration  3.52s (transform 1.77s, setup 0ms, collect 16.88s, tests 507ms, environment 5ms, prepare 4.44s)"
      ],
      "specs": [
        "src/prisma/seed-role-permissions.spec.ts (11)",
        "src/modules/operations/tests/qr-rate-limit.guard.spec.ts (5)",
        "src/auth/tests/permission.guard.spec.ts (13)",
        "src/modules/workflows/tests/workflows.service.spec.ts (6)",
        "src/modules/operations/tests/lifecycle-locks.spec.ts (8)",
        "src/modules/finance/tests/finance.service.spec.ts (8)",
        "src/modules/operations/tests/order-preparation-concurrency.spec.ts (7)",
        "src/modules/operations/tests/operations.service.spec.ts (14)",
        "src/modules/operations/tests/serving.service.spec.ts (31)",
        "src/modules/finance/tests/closure.service.spec.ts (28)",
        "src/modules/operations/tests/qr.service.spec.ts (46)"
      ]
    },
    {
      "command": "pnpm exec tsc --noEmit --incremental false",
      "exit": 0,
      "summary": [],
      "specs": []
    }
  ],
  "before": {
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
      }
    ],
    "pending": "20261218120000_batch95_serving_bill_closure_permissions",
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
        "rows": 10,
        "fingerprint": "399c594a2f6657dedfc3e9f63aa7b2c6"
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
        "rows": 49,
        "fingerprint": "24278e1c3290d5a7f0e7d00e93b48de0"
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
        "rows": 115,
        "fingerprint": "234875cfcefddc9677ce11f7491f007e"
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
    }
  },
  "after": {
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
    }
  },
  "deploy": [
    {
      "dir": "node_modules/.cache/roms-p1-approved-UwLRam",
      "arg": "status",
      "exit": 1,
      "lines": [
        "11 migrations found in prisma/migrations",
        "Following migration have not yet been applied:",
        "20261218120000_batch95_serving_bill_closure_permissions"
      ],
      "errorCodes": null
    },
    {
      "dir": "node_modules/.cache/roms-p1-approved-UwLRam",
      "arg": "deploy",
      "exit": 0,
      "lines": [
        "11 migrations found in prisma/migrations",
        "Applying migration `20261218120000_batch95_serving_bill_closure_permissions`",
        "All migrations have been successfully applied."
      ],
      "errorCodes": null
    },
    {
      "dir": "node_modules/.cache/roms-p1-approved-UwLRam",
      "arg": "status",
      "exit": 0,
      "lines": [
        "11 migrations found in prisma/migrations",
        "Database schema is up to date!"
      ],
      "errorCodes": null
    }
  ]
}
```
