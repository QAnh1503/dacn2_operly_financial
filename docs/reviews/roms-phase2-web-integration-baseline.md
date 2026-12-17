# Phase 2 web integration baseline

17 December 2026. Saved after read-only audit and before implementation. Source of record for prior execution is the [Phase 1 final report](roms-phase1-final-execution-report.md). No earlier test counts are credited to this run.

Phase 1 remains incomplete. Five batches passed and four remain blocked.

- Batch 2 requires owner approval and deployment of the permission proposal. The stored 119 mappings remain unchanged. Eligibility alone cannot activate an absent grant.
- Batch 5 requires CUSTOMER RESERVATION_CANCEL_OWN and trusted deposit ownership. Payments still require a dining bill. A quoted deposit or reservation status cannot prove collection.
- Batch 7 requires MANAGER REFUND_APPROVE and PAYMENT_VERIFY_TRANSFER, CASHIER REFUND_EXECUTE, real bank evidence and a trustworthy reservation payment link. Approval cannot substitute for execution. No simulated status changes.
- Batch 9 requires separate authorization to replace persistent permissions. Permission lists remain read-only. No writes to role-permission mappings.

## Starting point and UI provenance

Branch `main` at `0de98322747111c55e77456704dbcbe19c7e963c`. Full Git output below matches the Phase 1 finish. No staged changes, 35 modified, 18 deleted and 136 untracked entries. All 1,018 hashes matched the preserved inventory including 321 normal compiled files, 40 generated files, six preparation artifacts, 58 frontend and 413 reference files. Dependencies, Git internals and transient build caches are excluded. The 43 earlier edits and the resumed nine files and two reports are preserved. The existing 18 frontend deletions have counterparts under the Manager tree.

The active Next app has one page, `frontend/app/page.tsx`, which imports `frontend/App.tsx` and the protected Manager workspace. Its Sidebar, Header, AuthPromptPanel, shared API client and styling are out of scope. No existing page in this app registers the other five roles. The different web app in `Roms_6roles/roms-web` is a read-only Vite reference. It has React Router, different stores, third-party query hooks and a different API contract. There are no independent Waiter or Admin routes in its AppRoutes file. No use-case diagram was attached with this brief or found by name in the project. The written role list and existing API contracts supply the verifiable scope. No mobile or Manager view is a candidate for editing.

| Role | Existing web references under roms-web/src | Main gap and mock risk | Supported integration and permissions |
|---|---|---|---|
| CUSTOMER | features/auth/LoginPage, layouts/ClientLayout, features/client-qr Home, Menu, DishDetail, Cart, OrderStatus, Reservation, detail, list, Deposit and About | Unmounted. Cart store and reservation_draft are local. Menu feedback is static. Old routing by table ID and deposit controls cannot establish authorization or receipt. Preserve menu hero, category controls, cards, cart and booking structure. | Public categories/menu, register/login, CUSTOMER-only recommendations, QR resolution by token, customer orders plus owner list, availability and reservation creation. Deposit and booking cancellation blocked. |
| CHEF | features/kds-kitchen ChefSidebar, Dashboard, KitchenQueue, Inventory, MenuManagement and AIAnalytics | INITIAL_ORDERS, INITIAL_DISHES and sample metrics are local. Preserve dark sidebar, queue tickets, status columns and ingredient/dish views. No Chef analytics grant. | KITCHEN_VIEW/MANAGE queue, priority and line status. INVENTORY_VIEW reports. MENU_AVAILABILITY_MANAGE enables availability updates. Public catalog excludes hidden dishes. |
| WAITER | No web Waiter route. Reference web service definitions for tables and orders only. | No mounted data, assigned roster interface or supported merge/split API. Preserve the existing staff web styling and table visual conventions. No mobile screens. | Own shift assignments, assigned tables/sessions/orders, confirmed guest seating, order creation, assigned serving, payment calls and table lifecycle only. Bill splitting is Cashier-only. |
| CASHIER | components/cashier, layouts/CashierLayout and features/cashier-pos POSDashboard, TableStatus, PendingTableDetailCheckout, Checkout, HistoryAndRefund, SplitBill, reports and settings | Sample orderItems, pendingOrders and transactions. Maintain the sidebar, checkout columns, tender controls, split dialog, receipt and history. Merge and privileged reporting lack authorized APIs. | Payment calls, session detail, bills, cash and pending transfer recording, authorized promotion, special discount request and application, direct split, close, own refund requests. No approval, verification or execution. |
| ADMIN | layouts/AdminLayout shell only. The separately routed management dashboard belongs to Manager. | No standalone account/roles/audit web pages. Use existing dark web administration layout without Manager routes. | Active Admin guard plus ADMIN_USER_MANAGE, ROLE_MANAGE and PERMISSION_MANAGE. User details, active state, user role, roles, permission definitions and metadata-only audit. No grant writes or Manager changes. |

The protected app uses localStorage keys roms_access_token, roms_refresh_token and roms_auth_user with refresh on authentication failure. Manager data modules in `frontend/src/data` are unchanged. The new role routes must use independent authentication storage and load the profile from auth/me. No fallback user, permission, order or transaction data. Backend JWT, RolesGuard, PermissionGuard, assignment checks and service-level checks remain authoritative.

## API inventory

The table maps existing method metadata from the preserved backend to the inspected current controllers. Only the five roles are shown. Public and authentication endpoints also have individual validation requirements. The eligibility list reflects stored grants intersected with source restrictions and does not replace service ownership checks. All paths follow /api/v1.

| Method and path | Handler | Required permissions | Eligible roles in scope |
|---|---|---|---|
| `GET health` | AppController.health | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `POST auth/register` | AuthService.register | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `POST auth/login` | AuthService.login | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `POST auth/refresh` | AuthService.refresh | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `POST auth/logout` | AuthService.logout | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `GET auth/me` | AuthService.getProfile | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `GET customer/recommendations` | AnalyticsService.customerRecommendations | MENU_VIEW | CUSTOMER |
| `GET catalog/categories` | CatalogService.listPublicCategories | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `GET catalog/menu-items` | CatalogService.listPublicMenu | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `GET catalog/menu-items/:id` | CatalogService.getPublicMenuItem | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `PATCH catalog/manage/menu-items/:id/availability` | CatalogService.setAvailability | MENU_AVAILABILITY_MANAGE | CHEF |
| `GET operations/tables` | OperationsService.listTables | TABLE_VIEW | CASHIER, WAITER |
| `GET operations/tables/:id` | OperationsService.getTable | TABLE_VIEW | CASHIER, WAITER |
| `PATCH operations/tables/:id/status` | OperationsService.updateTableStatus | TABLE_STATUS_UPDATE | WAITER |
| `GET operations/sessions` | OperationsService.listSessions | SESSION_VIEW | CASHIER, CHEF, WAITER |
| `GET operations/sessions/:id` | OperationsService.getSession | SESSION_VIEW | CASHIER, CHEF, WAITER |
| `POST operations/sessions/:id/payment-call` | OperationsService.callForPayment | SESSION_MANAGE | WAITER |
| `GET operations/payment-calls` | OperationsService.paymentCalls | BILL_VIEW | CASHIER |
| `POST operations/sessions` | OperationsService.createSession | SESSION_MANAGE | WAITER |
| `POST orders/:orderId/items/:itemId/serve` | OperationsService.serveOrderItem | ORDER_SERVE | WAITER |
| `GET orders` | OperationsService.listOrders | ORDER_VIEW | CASHIER, CHEF, WAITER, CUSTOMER |
| `GET orders/:id` | OperationsService.getOrder | ORDER_VIEW | CASHIER, CHEF, WAITER, CUSTOMER |
| `POST orders` | OperationsService.createStaffOrder | ORDER_CREATE | WAITER |
| `POST customer/orders` | OperationsService.createCustomerOrder | ORDER_CREATE_CUSTOMER | CUSTOMER |
| `POST customer/orders/:id/cancel` | OperationsService.cancelOwnOrder | ORDER_CANCEL_OWN | CUSTOMER |
| `POST customer/qr/resolve` | QrService.resolve | ORDER_CREATE_CUSTOMER | CUSTOMER |
| `POST admin/tables/:id/qr/rotate` | QrService.rotate | ADMIN_USER_MANAGE | ADMIN |
| `GET kitchen/queue` | WorkflowsService.getKitchenQueue | KITCHEN_VIEW | CHEF |
| `POST kitchen/order-items/:id/priority` | WorkflowsService.prioritize | KITCHEN_MANAGE | CHEF |
| `PATCH kitchen/order-items/:id/status` | WorkflowsService.updateKitchenItem | KITCHEN_MANAGE | CHEF |
| `GET reservations/availability` | WorkflowsService.getReservationAvailability | — | ADMIN, CASHIER, CHEF, WAITER, CUSTOMER |
| `GET reservations/mine` | WorkflowsService.listReservations | RESERVATION_VIEW | WAITER, CUSTOMER |
| `POST reservations` | WorkflowsService.createReservation | RESERVATION_CREATE | CUSTOMER |
| `PATCH reservations/:id/cancel` | WorkflowsService.cancelReservation | RESERVATION_CANCEL_OWN | Blocked |
| `GET inventory/items` | InventoryService.listItems | INVENTORY_VIEW | CHEF |
| `POST inventory/items/:id/unavailable` | InventoryService.reportUnavailable | INVENTORY_VIEW | CHEF |
| `GET inventory/items/:id` | InventoryService.getItem | INVENTORY_VIEW | CHEF |
| `GET inventory/low-stock` | InventoryService.lowStockItems | INVENTORY_VIEW | CHEF |
| `POST bills` | FinanceService.createBill | BILL_CREATE | CASHIER |
| `GET bills` | FinanceService.listBills | BILL_VIEW | CASHIER |
| `GET bills/:id` | FinanceService.getBill | BILL_VIEW | CASHIER |
| `POST bills/:id/payments` | FinanceService.recordPayment | PAYMENT_PROCESS | CASHIER |
| `POST bills/:id/close` | FinanceService.closeBill | BILL_CLOSE | CASHIER |
| `PATCH payments/:id/transfer-verification` | FinanceService.verifyBankTransfer | PAYMENT_VERIFY_TRANSFER | Blocked |
| `POST refund-requests` | FinanceService.requestRefund | REFUND_REQUEST | CASHIER |
| `GET refund-requests/mine` | FinanceService.listMyRefundRequests | REFUND_REQUEST | CASHIER |
| `PATCH refund-requests/:id/decision` | FinanceService.decideRefund | REFUND_APPROVE | Blocked |
| `POST refund-requests/:id/execute` | FinanceService.executeRefund | REFUND_EXECUTE | Blocked |
| `POST bills/:id/split` | BillAdjustmentsService.split | BILL_CREATE | CASHIER |
| `POST bills/:id/promotion` | BillAdjustmentsService.promotion | BILL_CREATE | CASHIER |
| `POST bills/:id/discount-requests` | BillAdjustmentsService.request | BILL_CREATE | CASHIER |
| `POST bills/:id/discount-requests/:requestId/apply` | BillAdjustmentsService.apply | BILL_CREATE | CASHIER |
| `GET shifts` | AttendanceService.listShifts | SHIFT_VIEW | CASHIER, CHEF, WAITER |
| `GET shift-assignments` | AttendanceService.listAssignments | SHIFT_VIEW | CASHIER, CHEF, WAITER |
| `POST shift-assignments/:id/check-in` | AttendanceService.checkIn | ATTENDANCE_SELF | CASHIER, CHEF, WAITER |
| `POST shift-assignments/:id/check-out` | AttendanceService.checkOut | ATTENDANCE_SELF | CASHIER, CHEF, WAITER |
| `POST attendance/check-in` | AttendanceService.checkInWithoutAssignment | ATTENDANCE_SELF | CASHIER, CHEF, WAITER |
| `POST attendance/:id/check-out` | AttendanceService.checkOutAttendance | ATTENDANCE_SELF | CASHIER, CHEF, WAITER |
| `GET admin/audit-logs` | AdminService.auditLogs | ADMIN_USER_MANAGE | ADMIN |
| `GET admin/users` | AdminService.listUsers | ADMIN_USER_MANAGE | ADMIN |
| `GET admin/users/:id` | AdminService.getUser | ADMIN_USER_MANAGE | ADMIN |
| `PATCH admin/users/:id/active` | AdminService.setActive | ADMIN_USER_MANAGE | ADMIN |
| `PATCH admin/users/:id/role` | AdminService.setRole | ROLE_MANAGE | ADMIN |
| `GET admin/roles` | AdminService.listRoles | ROLE_MANAGE | ADMIN |
| `GET admin/permissions` | AdminService.listPermissions | PERMISSION_MANAGE | ADMIN |
| `PATCH admin/roles/:id/permissions` | AdminService.setRolePermissions | PERMISSION_MANAGE | ADMIN |

DTO inspection found that QR resolution needs qrToken, orders need an active session ID and one whole positive integer quantity per menu ID, rejection needs rejectionReason, reservations need partySize and an instant, and monetary inputs have two decimal places. Cash and refund requests require stable UUID Idempotency-Key headers. Manager's existing browser client and the Nest CORS policy must remain untouched. The current CORS header allowlist excludes Idempotency-Key. Use an isolated same-origin web relay limited to required routes. Keep configured ports 3000 and 3001. The backend .env targets a protected database. Do not use its normal bootstrap for acceptance. Use a loopback-only process against the independently verified isolated target. Leave all environment files untouched.

## Read-only database evidence

The isolated container was stopped on entry. Its ID, volume and host binding matched the owner-designated target before starting it. Read-only Prisma preflight verified `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`, volume `roms_phase2b_data_20261215_131643_38b348`, `127.0.0.1:55432/roms_phase2b_test_20261215_131643_38b348`, user `roms_test_app_20261215_131643_38b348`, system `7719519442926030882`, database OID 16389, PostgreSQL 16.15 and read_only=on. All 33 table fingerprints, 50 permissions, 119 grants, six roles and 12 completed migration hashes match Phase 1. Public schema SHA-256 `9502ae0e34047e8d94e50e9246fa80c71de9a183a55d01ca50da80c05c18d989`. Prisma schema SHA-256 `ff372d96eaa9cd8cdb9041883710b43f5891a92e5e72afe74c74fdb269af9ba4`. Existing unique active assignment index verified. Generated Prisma client predates that partial index declaration and remains protected. No schema or grant work is authorized.

| Local migration | Applied SHA-256 |
|---|---|
| 20261117000000_init_operly_v2 | `da0306fae5f518b8d8e86ffa16a4d28dc1971f0dcfee88afe2af2ee9de3ac115` |
| 20261118131352_add_restaurants_and_branches | `bf9d06e319a36bdcd1464aa7358046d60c364e7d87baa803f79682be21e5d0b5` |
| 20261124000000_phase4_operations_and_leave_requests | `bfa73158443e11561943fc04f29b20ff7c708895effe856415dc46d063e853cd` |
| 20261215000000_remove_restaurants_and_branches | `9af1522761d43f3fb929570e4198570fd6d52467aa0bd90101e34ec62a49b732` |
| 20261215120000_batch2_permissions | `ec311c6ee69e5ddf54e8f5cbb6979d133a6247dc5ec0eb1bd861c151d4496b78` |
| 20261215130000_batch2a_permission_policy_hardening | `19464b5a80262136d5d71ee8f522be4fcbb081bb083200bcd13c9397951295ac` |
| 20261216100000_batch4_order_customer_waiter_assignments | `84aa29e6e15dfac000f0cbfdf86f871ffb57b3374fb4152a6cd484c7418e3774` |
| 20261217100000_batch7_billing_refunds | `4fac9269b4e2a636e764212374fb6427d5bfb2fd742576eb6de45b4309c6b266` |
| 20261218100000_batch8_attendance_shifts | `35a1b35035faa767af9729cabc7d7abc58633b13ef627fd1d96173ac3c17ad95` |
| 20261218110000_batch8_attendance_exceptions | `e0564de6faa9fed39e5e30a8f51331014fefd83d039f4780d4e3adb04e13257d` |
| 20261218120000_batch95_serving_bill_closure_permissions | `8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00` |
| 20261218130000_issue_a_manager_waiter_assignments | `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc` |

## Build directory investigation

The only project-owned directory named build outside dependencies and caches is `E:\DACN2\build`. It is ignored by .gitignore line 15. git ls-files returned no entries. Both subfolders have a node_modules junction to the live frontend installation, excluded from counts. Both have byte-identical App.tsx to the active frontend. Neither is a shipping entry point.

| Scratch child | Regular files and bytes | Contents and provenance |
|---|---|---|
| roms-phase1-web-JVsADD | 153, 172879204 | Next .next output, app, App.tsx, components, lib, public, src, TypeScript and Next configuration, package manifests and lockfiles. Phase 1 final report identifies the webpack build. |
| roms-phase1-web-kgyf5o | 152, 172824834 | Earlier scratch copy with .next, same application directories, next-env, next.config, tsconfig, package.json, pnpm lock and PostCSS configuration. Consistent with the earlier isolated frontend build. |

Retain both copies and junctions in place. Never recurse through a junction for cleanup.

## Complete Git checkpoint

```text
main
0de98322747111c55e77456704dbcbe19c7e963c
 M backend/.env.example
 M backend/prisma/schema.prisma
 M backend/src/app.module.ts
 M backend/src/auth/auth.controller.ts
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
 M backend/src/modules/analytics/analytics.service.ts
 M backend/src/modules/analytics/dish-profitability.controller.ts
 M backend/src/modules/analytics/revenue-analytics.controller.ts
 M backend/src/modules/analytics/revenue-analytics.service.ts
 M backend/src/modules/analytics/tests/revenue-analytics.controller.spec.ts
 M backend/src/modules/analytics/tests/revenue-analytics.service.spec.ts
 M backend/src/modules/analytics/tests/revenue-consistency.spec.ts
 M backend/src/modules/analytics/tests/revenue-sales-breakdown.service.spec.ts
 M backend/src/modules/analytics/tests/revenue-trends.service.spec.ts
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
?? backend/prisma/migrations/20261218130000_issue_a_manager_waiter_assignments/migration.sql
?? backend/src/auth/decorators/permissions.decorator.ts
?? backend/src/auth/dto/register.dto.ts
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
?? backend/src/modules/analytics/period-returns.ts
?? backend/src/modules/analytics/tests/analytics.controller.spec.ts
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
?? backend/src/modules/finance/bill-adjustments.controller.ts
?? backend/src/modules/finance/bill-adjustments.service.ts
?? backend/src/modules/finance/dto/finance.dto.ts
?? backend/src/modules/finance/finance.controller.ts
?? backend/src/modules/finance/finance.module.ts
?? backend/src/modules/finance/finance.service.ts
?? backend/src/modules/finance/payment-evidence.ts
?? backend/src/modules/finance/refund-requests.ts
?? backend/src/modules/finance/reservation-deposit-evidence.ts
?? backend/src/modules/finance/tests/bill-adjustments.spec.ts
?? backend/src/modules/finance/tests/bill-refund-helpers.spec.ts
?? backend/src/modules/finance/tests/closure.service.spec.ts
?? backend/src/modules/finance/tests/finance.service.spec.ts
?? backend/src/modules/finance/tests/financial-retry.spec.ts
?? backend/src/modules/finance/tests/reservation-deposit-evidence.spec.ts
?? backend/src/modules/inventory/consume-recipe.ts
?? backend/src/modules/inventory/dto/inventory.dto.ts
?? backend/src/modules/inventory/inventory.controller.ts
?? backend/src/modules/inventory/inventory.module.ts
?? backend/src/modules/inventory/inventory.service.ts
?? backend/src/modules/inventory/tests/inventory.service.spec.ts
?? backend/src/modules/numeric.spec.ts
?? backend/src/modules/numeric.ts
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
?? backend/src/modules/operations/tests/waiter-assignments.service.spec.ts
?? backend/src/modules/operations/write-intent.ts
?? backend/src/modules/workflows/dto/workflows.dto.ts
?? backend/src/modules/workflows/manager.controller.ts
?? backend/src/modules/workflows/manager.service.ts
?? backend/src/modules/workflows/tests/workflows.service.spec.ts
?? backend/src/modules/workflows/workflows.controller.ts
?? backend/src/modules/workflows/workflows.module.ts
?? backend/src/modules/workflows/workflows.service.ts
?? backend/src/prisma/seed-role-permissions.spec.ts
?? backend/src/prisma/seed-role-permissions.ts
?? backend/test/phase1/build.mjs
?? backend/test/phase1/preflight.mjs
?? backend/test/phase1/runtime.mjs
?? backend/test/phase1/workflows.mjs
?? docs/reviews/20261218140000_phase1_role_permissions.sql
?? docs/reviews/reservation-payment-link.example.sql
?? docs/reviews/roms-phase1-final-execution-report.md
?? docs/reviews/roms-phase1-master-roadmap-gap-audit.md
?? docs/reviews/roms-phase1-payment-link-recovery-report.md
?? docs/reviews/roms-phase1-permission-migration-review.md
?? docs/reviews/roms-phase1-reservation-payment-link-proposal.md
?? docs/reviews/roms-phase1-resume-checkpoint.md
?? docs/roms-batch95-backend-test-report.md
?? docs/roms-batch95-batch10-baseline-report.md
?? docs/roms-batch95-implementation-plan.md
?? docs/roms-batch95-post-stage1-audit.md
?? docs/roms-batches-2-9-policy-decisions.md
?? docs/roms-phase1-batch1b-8-acceptance.md
?? docs/roms-phase1-batch9-acceptance.md
?? docs/roms-phase1-batch95-acceptance.md
?? docs/roms-phase1-completion-report.md
?? docs/roms-phase1-final-acceptance-report.md
?? docs/roms-phase1-issue-a-implementation-report.md
?? docs/roms-phase1-owner-policy-decisions.md
?? docs/roms-phase1-regression-report.md
?? docs/roms-phase1-remaining-blockers-implementation-plan.md
?? docs/roms-phase1-remaining-blockers-review.md
?? docs/roms-phase1-six-role-api-acceptance.md
?? docs/roms-phase1-stage0-baseline.md
?? docs/roms-phase2-web-handoff.md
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
=== staged ===
=== unstaged ===
 backend/.env.example                               |    4 +
 backend/prisma/schema.prisma                       |   90 +-
 backend/src/app.module.ts                          |    9 +-
 backend/src/auth/auth.controller.ts                |    7 +
 backend/src/auth/auth.module.ts                    |    5 +-
 backend/src/auth/auth.service.ts                   |   46 +-
 backend/src/auth/tests/auth.service.spec.ts        |   40 +
 backend/src/generated/prisma/browser.ts            |   10 +
 backend/src/generated/prisma/client.ts             |   10 +
 backend/src/generated/prisma/commonInputTypes.ts   |   34 +
 backend/src/generated/prisma/enums.ts              |   10 +
 backend/src/generated/prisma/internal/class.ts     |   32 +-
 .../generated/prisma/internal/prismaNamespace.ts   |  207 +-
 .../prisma/internal/prismaNamespaceBrowser.ts      |   41 +
 backend/src/generated/prisma/models.ts             |    2 +
 backend/src/generated/prisma/models/Attendance.ts  |  120 +-
 backend/src/generated/prisma/models/Order.ts       |  214 +-
 backend/src/generated/prisma/models/Payment.ts     |  480 +++-
 .../src/generated/prisma/models/ShiftAssignment.ts |  134 +-
 backend/src/generated/prisma/models/Table.ts       |  134 ++
 backend/src/generated/prisma/models/User.ts        | 2426 +++++++++++++++++++-
 .../src/modules/analytics/analytics.controller.ts  |   49 +-
 backend/src/modules/analytics/analytics.module.ts  |    6 +-
 backend/src/modules/analytics/analytics.service.ts |   11 +
 .../analytics/dish-profitability.controller.ts     |   11 +-
 .../analytics/revenue-analytics.controller.ts      |   23 +-
 .../modules/analytics/revenue-analytics.service.ts |   47 +-
 .../tests/revenue-analytics.controller.spec.ts     |   10 +-
 .../tests/revenue-analytics.service.spec.ts        |    2 +
 .../analytics/tests/revenue-consistency.spec.ts    |   24 +
 .../tests/revenue-sales-breakdown.service.spec.ts  |    2 +
 .../analytics/tests/revenue-trends.service.spec.ts |    2 +
 backend/src/prisma/seed.ts                         |   95 +-
 frontend/App.tsx                                   |   32 +-
 frontend/src/components/AuthPromptPanel.tsx        |    2 +-
 frontend/src/screens/account/AccountViews.tsx      |    8 -
 frontend/src/screens/ai/AnomalyDetectionScreen.tsx |   37 -
 .../src/screens/ai/DemandForecastingScreen.tsx     |   72 -
 .../src/screens/ai/InventoryOptimizationScreen.tsx |   63 -
 frontend/src/screens/ai/OverviewScreen.tsx         |   58 -
 .../src/screens/ai/ProfitabilityAnalysisScreen.tsx |  658 ------
 .../src/screens/ai/RecommendationEngineScreen.tsx  |   38 -
 frontend/src/screens/ai/RevenueAnalyticsScreen.tsx |  880 -------
 .../src/screens/ai/RevenueForecastingScreen.tsx    |   58 -
 frontend/src/screens/ai/profitabilityDateRange.ts  |  159 --
 frontend/src/screens/ai/shared.tsx                 |   33 -
 .../screens/operations/FinanceManagementScreen.tsx |   37 -
 .../operations/InventoryManagementScreen.tsx       |   38 -
 .../screens/operations/MenuManagementScreen.tsx    |   39 -
 .../screens/operations/OrderManagementScreen.tsx   |   39 -
 .../operations/ReservationManagementScreen.tsx     |   30 -
 .../screens/operations/StaffManagementScreen.tsx   |   27 -
 .../screens/operations/TableManagementScreen.tsx   |   35 -
 53 files changed, 4071 insertions(+), 2609 deletions(-)
```

The following resumed files and reports were individually checked against their Phase 1 finish hashes.

- `backend/src/modules/finance/finance.service.ts` — `6aac503dd6339c4fc98e7f6511965e04c1f2379e05cf62c8e0c1b5f65571d498`
- `backend/src/modules/finance/tests/financial-retry.spec.ts` — `b7c9b9adcd8078a63c24289872f69e1d1081b7660e1981342c023b1d69a54c60`
- `backend/src/modules/inventory/inventory.service.ts` — `fc63ebf7b7a6eeb4edc1f47f4c87775498c6cdc769c80cf904baf338e42bd8fe`
- `backend/src/modules/operations/operations.service.ts` — `2c48543a88164a676b4e7c4f2d10614c1965afbf4cd4e7927d2db947facb7885`
- `backend/src/modules/workflows/tests/workflows.service.spec.ts` — `f02dae1ec63c8116f9e892e7411c4731dec14a5c087c49a8c081e106352a6a5e`
- `backend/src/modules/workflows/workflows.service.ts` — `086a9f031ba600e687a023dc04dbfc2b4c3f346154131317560ccf87caa241e8`
- `backend/test/phase1/preflight.mjs` — `a564ce8f6ddc9c0032965ad4493298ea7f1388e139298866b4786cccb003fc28`
- `backend/test/phase1/runtime.mjs` — `f09453fad2131b08712f623c1d9993bce78513d1312b93ac65954cf37fd8a8f0`
- `backend/test/phase1/workflows.mjs` — `56e019d66506b895561382d203ea9bb401a621b7dcc62b5582cd591afaa78c62`
- `docs/reviews/roms-phase1-final-execution-report.md` — `9e37b701e07f6837c7483a43d9659f02609ad8ba3c03b06fe1e15ef255dc0840`
- `docs/reviews/roms-phase1-resume-checkpoint.md` — `393a57a82edc3f0191f43b23c9e98b4b76250fabdce778f4994daa6212655b2d`
