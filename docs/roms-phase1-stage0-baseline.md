# ROMS Phase 1 baseline

**Stage 0 · Read-only checkpoint verified. Application acceptance remains open.**

Branch `main` at `0de98322747111c55e77456704dbcbe19c7e963c` matches the expected HEAD. All 227 regular files in the last working-tree snapshot match Git’s filtered hashes. Of the 972 SHA-256 entries at entry, all 971 preceding files match the pre-migration checkpoint. The sole addition is the prepared permission migration. All 321 normal outputs, 40 generated files and three preparation JSON files match their approved references. This baseline excludes dependency and Next build caches and Git internals. The only Stage 0 addition is this report.

## Reconciliation

| Scope | Evidence at entry |
| --- | --- |
| Architecture and tests | AppModule registers Prisma, Auth, Analytics, Catalog, Operations, Workflows, Inventory, Finance, Attendance and Admin. 26 backend specs. The active schema and source contain no branch or restaurant foreign-key dependency. |
| Identity and history | Docker inspection found the named isolated container stopped and bound to 127.0.0.1 port 55432. No connection in Stage 0. The prior read-only baseline recorded ten finished migrations, 49 codes and 115 grants. The eleventh directory is the proposed permission migration with the expected SHA-256 below. Live identity, history and counts require a new check. |
| Configuration | The PostgreSQL schema generates into src/generated/prisma. prisma7.config.ts imports dotenv. The test process must pin the isolated target independently, bypass main.ts and avoid the default config. Nest normally clears dist. Use a separate output tree for verification. |
| Authorization | PermissionGuard requires nonempty metadata, an active database user and every requested code. Admin uses $executeRaw at both advisory-lock calls. Shared policy and seed mapping restrict ORDER_SERVE to WAITER and BILL_CLOSE to CASHIER. An installed grant still depends on deployment. |
| QR and serving | Source now contains authenticated resolution, rate limiting, random token rotation, seed preservation and whole-line serving. The original post-Stage-1 findings are superseded. OperationsService checks the table’s sole OPEN session before a conditional row lock. QrService uses one shared three-attempt budget and scopes collision handling to the token write. The new tests cover mixed failures and cross-table locks. |
| Attendance | Source restricts the override to explicit development or test opt-in, handles the UTC+7 overnight boundary and 30-minute threshold, locks by employee and audits corrections. Fresh regression remains due. |
| Finance | No close route exists at entry. Policy A blocks pending/approved requests and preserves terminal/legacy history. Bill and payment flags and the two refund histories lack an authoritative post-refund obligation disposition. That case requires a separate owner decision. |
| Previous evidence | The 286-case full run predates the seven Stage 1.1 regressions. The later 101-case operations run overlaps with it. The older 83-route Gate 4 inventory predates QR and serving. Phase 2C’s 113 cases included test-only guards and direct fixture setup. None are counted as fresh runtime results here. |

Reviewed the [prior baseline](roms-batch95-batch10-baseline-report.md), [implementation plan](roms-batch95-implementation-plan.md), [unit report](roms-batch95-backend-test-report.md), [audit](roms-batch95-post-stage1-audit.md), [policy history](roms-batches-2-9-policy-decisions.md), backend/docs stage 3–5 audits and the saved Gate 4 and Phase 2C evidence. The older policies describing customer cancellation or BILL_CLOSE as pending have been superseded by owner decisions. The assignment management, transfer verification and reservation cancellation grants still lack approved mappings.

## Complete entry status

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
?? backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql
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

## Machine-readable evidence

```json
{
  "stage": 0,
  "branch": "main",
  "head": "0de98322747111c55e77456704dbcbe19c7e963c",
  "counts": {
    "modified": 21,
    "deleted": 18,
    "untracked": 90,
    "staged": 0
  },
  "total": 129,
  "checkpoint": "ce11a7a2dce21ce5ce9433878e4fe5035719c758",
  "files": 972,
  "compiled": 321,
  "generated": 40,
  "migrations": {
    "20261117000000_init_operly_v2": "da0306fae5f518b8d8e86ffa16a4d28dc1971f0dcfee88afe2af2ee9de3ac115",
    "20261118131352_add_restaurants_and_branches": "bf9d06e319a36bdcd1464aa7358046d60c364e7d87baa803f79682be21e5d0b5",
    "20261124000000_phase4_operations_and_leave_requests": "bfa73158443e11561943fc04f29b20ff7c708895effe856415dc46d063e853cd",
    "20261215000000_remove_restaurants_and_branches": "9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732",
    "20261215120000_batch2_permissions": "ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78",
    "20261215130000_batch2a_permission_policy_hardening": "19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac",
    "20261216100000_batch4_order_customer_waiter_assignments": "84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774",
    "20261217100000_batch7_billing_refunds": "4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266",
    "20261218100000_batch8_attendance_shifts": "35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95",
    "20261218110000_batch8_attendance_exceptions": "e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d",
    "20261218120000_batch95_serving_bill_closure_permissions": "8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00",
    "migrations": "9c658bc8ddf59bc831419e5544171761313b61f089cebf8e2462392e083d243e"
  },
  "checks": [
    {
      "command": "git --no-optional-locks status --short --branch --untracked-files=all",
      "exit": 0
    },
    {
      "command": "git rev-parse HEAD",
      "exit": 0
    },
    {
      "command": "git ls-tree -r ce11a7a2 + git hash-object --stdin-paths (read only)",
      "exit": 0,
      "checked": 227,
      "differences": 0
    },
    {
      "command": "Get-FileHash -LiteralPath backend/prisma/migrations/20261218120000_batch95_serving_bill_closure_permissions/migration.sql -Algorithm SHA256",
      "exit": 0
    },
    {
      "command": "docker inspect --type container --format '{{.Id}} {{.Name}} {{.State.Status}} {{.Image}} {{json .HostConfig.PortBindings}}' roms_phase2b_pg16_20261215_131643_38b348",
      "exit": 0
    }
  ],
  "testFiles": 26
}
```
