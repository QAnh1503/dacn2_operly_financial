# Six-role API acceptance

**PASS WITH ISSUES** for tested access boundaries. Assignment administration remains blocked by owner decision. Settlement evidence is missing for REFUNDED closure. The permission editor was never allowed to replace real mappings in this campaign.

## Evidence by role

|Role|Grants|Allowed GET|Allowed POST/PATCH|2xx pairs|403 excluded pairs|Scope and limits|
|---|---:|---:|---:|---:|---:|---|
|ADMIN|40|30|27|56|23|Admin users, role catalog, audited QR rotation and refund decisions. Existing shared management access includes menu, kitchen, inventory, billing and attendance. Grant replacement was exercised with invalid inputs only.|
|MANAGER|34|33|24|57|23|Manager analytics, menu, staff attendance, reservations, kitchen, inventory and shared billing. No Admin permission, refund execution, QR rotation, serving or closure.|
|CASHIER|13|12|9|21|59|Cash payments, bills, own refund requests and eligible paid-session closure. Transfer verification has no grant. No refund review or QR rotation.|
|CHEF|11|11|7|18|62|Queue, preparation, dish availability, inventory reads and own attendance. Cannot serve or close.|
|WAITER|13|10|9|19|61|Assigned tables, sessions, orders and reservation visibility only. Serve READY lines on own table. No cross-table access or assignment administration.|
|CUSTOMER|6|4|5|9|71|Authenticated QR resolution, own orders in a shared session and cancellation before preparation. Own reservation creation and listing. Cannot use staff ordering.|

Counts apply to the 80 JWT-protected routes. Each allowed role/route pair has a recorded success except Admin role-permission replacement. Across six roles, 180 of 181 permitted pairs returned 2xx and 299 of 299 excluded pairs returned 403. All protected routes returned 401 for anonymous requests. The seven public routes are separate. The recommendations GET can also create records. The QR resolution POST only reads state.

## Traceability by endpoint

The route number indexes the routes array below, starting at 1. Every row maps a requirement to the actual Nest handler's service call, declared authorization and observed HTTP test result by role. The prefix is /api/v1. The test entry point is `backend/test/phase1/runtime.mjs`, with the named ownership, business and concurrency cases in `backend/test/phase1/workflows.mjs`. Both the grouped matrix probes and individual actions contribute to the observed status sets. A 403 in an otherwise allowed cell is an ownership or operational restriction. Other expected failures include 400 for invalid input, 404 for hidden records, 409 for stale or ineligible state, 422 for business validation, 429 for throttling and 501 for the unresolved settlement check. Public login and refresh used no bearer credential and succeeded for every role.

|Requirement|Route|Required permission or role|Implementation|ADMIN|MANAGER|CASHIER|CHEF|WAITER|CUSTOMER|
|---|---|---|---|---|---|---|---|---|---|
|1 Access · 2|`GET /health`|Public|`AppController.health`|200|200|200|200|200|200|
|2 Access · 2|`POST /auth/login`|Public|`AuthService.login`|Public|Public|Public|Public|Public|Public|
|3 Access · 2|`POST /auth/refresh`|Public|`AuthService.refresh`|Public|Public|Public|Public|Public|Public|
|4 Access · 2|`POST /auth/logout`|JWT|`AuthService.logout`|200|200|200|200|200|200|
|5 Access · 2|`GET /auth/me`|JWT|`AuthService.getProfile`|200|200|200|200|200|200|
|6 Reporting|`GET /analytics/dashboard`|MANAGER|`AnalyticsService.getDashboardSummary`|403|200|403|403|403|403|
|7 Reporting|`GET /analytics/revenue`|MANAGER|`AnalyticsService.getRevenueAnalytics`|403|200/400|403|403|403|403|
|8 Reporting|`GET /analytics/revenue-forecast`|MANAGER|`AnalyticsService.getRevenueForecast`|403|200/400|403|403|403|403|
|9 Reporting|`GET /analytics/demand-forecast`|MANAGER|`AnalyticsService.getDemandForecast`|403|200/400|403|403|403|403|
|10 Reporting|`GET /analytics/profitability`|MANAGER|`AnalyticsService.getProfitabilityAnalysis`|403|200|403|403|403|403|
|11 Reporting|`GET /analytics/inventory-intelligence`|MANAGER|`AnalyticsService.getInventoryIntelligence`|403|200/400|403|403|403|403|
|12 Reporting|`GET /analytics/anomalies`|MANAGER|`AnalyticsService.getAnomalies`|403|200|403|403|403|403|
|13 Reporting|`POST /analytics/anomalies/scan`|MANAGER|`AnalyticsService.runAnomalyScan`|403|201|403|403|403|403|
|14 Reporting|`PATCH /analytics/anomalies/:id`|MANAGER|`AnalyticsService.updateAnomalyStatus`|403|200/400|403|403|403|403|
|15 Reporting|`GET /analytics/recommendations`|MANAGER|`AnalyticsService.getRecommendations`|403|200|403|403|403|403|
|16 Reporting|`PATCH /analytics/recommendations/:id`|MANAGER|`AnalyticsService.updateRecommendationStatus`|403|200/400|403|403|403|403|
|17 Reporting|`GET /analytics/revenue/foundation-check`|ADMIN or MANAGER|`RevenueAnalyticsService.validateDateRange`|200|200|403|403|403|403|
|18 Reporting|`GET /analytics/revenue/overview`|ADMIN or MANAGER|`RevenueAnalyticsService.getRevenueOverview`|200|200|403|403|403|403|
|19 Reporting|`GET /analytics/revenue/trends`|ADMIN or MANAGER|`RevenueAnalyticsService.getRevenueTrends`|200|200|403|403|403|403|
|20 Reporting|`GET /analytics/revenue/sales-breakdown`|ADMIN or MANAGER|`RevenueAnalyticsService.getRevenueSalesBreakdown`|200|200|403|403|403|403|
|21 Reporting|`GET /analytics/dish-profitability`|ADMIN or MANAGER|`DishProfitabilityService.getDishProfitability`|200|200|403|403|403|403|
|22 Menu · 3|`GET /catalog/categories`|Public|`CatalogService.listPublicCategories`|200|200|200|200|200|200|
|23 Menu · 3|`GET /catalog/menu-items`|Public|`CatalogService.listPublicMenu`|200|200|200|200|200|200|
|24 Menu · 3|`GET /catalog/menu-items/:id`|Public|`CatalogService.getPublicMenuItem`|200|200|200|200|200|200|
|25 Menu · 3|`GET /catalog/manage/categories`|MENU_MANAGE|`CatalogService.listStaffCategories`|200|200|403|403|403|403|
|26 Menu · 3|`POST /catalog/manage/categories`|MENU_MANAGE|`CatalogService.createCategory`|201|201/400|403|403|403|403|
|27 Menu · 3|`PATCH /catalog/manage/categories/:id`|MENU_MANAGE|`CatalogService.updateCategory`|200|200|403|403|403|403|
|28 Menu · 3|`GET /catalog/manage/menu-items`|MENU_MANAGE|`CatalogService.listStaffMenu`|200|200|403|403|403|403|
|29 Menu · 3|`POST /catalog/manage/menu-items`|MENU_MANAGE|`CatalogService.createMenuItem`|201|201|403|403|403|403|
|30 Menu · 3|`PATCH /catalog/manage/menu-items/:id`|MENU_MANAGE|`CatalogService.updateMenuItem`|200|200|403|403|403|403|
|31 Menu · 3|`PATCH /catalog/manage/menu-items/:id/availability`|MENU_AVAILABILITY_MANAGE|`CatalogService.setAvailability`|200|200/400|403|200|403|403|
|32 Dining · 4|`GET /operations/tables`|TABLE_VIEW|`OperationsService.listTables`|200|200|200|403|200|403|
|33 Dining · 4|`GET /operations/tables/:id`|TABLE_VIEW|`OperationsService.getTable`|200|200|200|403|200/403|403|
|34 Table · 4/9.5|`PATCH /operations/tables/:id/status`|TABLE_STATUS_UPDATE|`OperationsService.updateTableStatus`|200/409|200/409|403|403|200/409|403|
|35 Dining · 4|`GET /operations/sessions`|SESSION_VIEW|`OperationsService.listSessions`|200|200|200|200|200|403|
|36 Dining · 4|`GET /operations/sessions/:id`|SESSION_VIEW|`OperationsService.getSession`|200|200|200|200|200/403|403|
|37 Dining · 4|`POST /operations/sessions`|SESSION_MANAGE|`OperationsService.createSession`|201|201|403|403|201/403/409|403|
|38 Assignment · 4|`GET /operations/waiter-assignments`|WAITER_ASSIGNMENT_VIEW|`OperationsService.listAssignments`|403|403|403|403|403|403|
|39 Assignment · 4|`POST /operations/waiter-assignments`|WAITER_ASSIGNMENT_MANAGE|`OperationsService.createAssignment`|403|403|403|403|403|403|
|40 Assignment · 4|`PATCH /operations/waiter-assignments/:id/end`|WAITER_ASSIGNMENT_MANAGE|`OperationsService.endAssignment`|403|403|403|403|403|403|
|41 Serve · 9.5|`POST /orders/:orderId/items/:itemId/serve`|ORDER_SERVE with WAITER|`OperationsService.serveOrderItem`|403|403|403|403|200/400/403/409|403|
|42 Orders · 4|`GET /orders`|ORDER_VIEW|`OperationsService.listOrders`|200|200|200|200|200|200|
|43 Orders · 4|`GET /orders/:id`|ORDER_VIEW|`OperationsService.getOrder`|200|200|200|200|200/404|200/404|
|44 Orders · 4|`POST /orders`|ORDER_CREATE|`OperationsService.createStaffOrder`|201|201|403|403|201/403|403|
|45 Orders · 4|`POST /customer/orders`|ORDER_CREATE_CUSTOMER|`OperationsService.createCustomerOrder`|403|403|403|403|403|201/409/422|
|46 Orders · 4|`POST /customer/orders/:id/cancel`|ORDER_CANCEL_OWN|`OperationsService.cancelOwnOrder`|403|403|403|403|403|201/404/409|
|47 QR · 9.5|`POST /customer/qr/resolve`|ORDER_CREATE_CUSTOMER with CUSTOMER|`QrService.resolve`|403|403|403|403|403|200/400/404/409/429|
|48 QR · 9.5|`POST /admin/tables/:id/qr/rotate`|ADMIN_USER_MANAGE with ADMIN|`QrService.rotate`|200|403|403|403|403|403|
|49 Kitchen · 5|`GET /kitchen/queue`|KITCHEN_VIEW|`WorkflowsService.getKitchenQueue`|200|200|403|200|403|403|
|50 Kitchen · 5|`PATCH /kitchen/order-items/:id/status`|KITCHEN_MANAGE|`WorkflowsService.updateKitchenItem`|200|200|403|200/409|403|403|
|51 Reservations · 5|`GET /reservations/availability`|Public|`WorkflowsService.getReservationAvailability`|200|200|200|200|200|200|
|52 Reservations · 5|`GET /reservations/mine`|RESERVATION_VIEW|`WorkflowsService.listReservations`|200|200|403|403|200|200|
|53 Reservations · 5|`POST /reservations`|RESERVATION_CREATE|`WorkflowsService.createReservation`|403|403|403|403|403|201|
|54 Reservations · 5|`PATCH /reservations/:id/confirm`|RESERVATION_MANAGE|`WorkflowsService.confirmReservation`|200|200/409|403|403|403|403|
|55 Inventory · 6|`GET /inventory/items`|INVENTORY_VIEW|`InventoryService.listItems`|200|200|403|200|403|403|
|56 Inventory · 6|`GET /inventory/items/:id`|INVENTORY_VIEW|`InventoryService.getItem`|200|200|403|200|403|403|
|57 Inventory · 6|`GET /inventory/low-stock`|INVENTORY_VIEW|`InventoryService.lowStockItems`|200|200|403|200|403|403|
|58 Inventory · 6|`GET /inventory/items/:id/movements`|INVENTORY_MANAGE|`InventoryService.listMovements`|200|200|403|403|403|403|
|59 Inventory · 6|`POST /inventory/receipts`|INVENTORY_MANAGE|`InventoryService.createReceipt`|201|201/400|403|403|403|403|
|60 Inventory · 6|`POST /inventory/items/:id/adjustments`|INVENTORY_MANAGE|`InventoryService.adjustStock`|201|201/409|403|403|403|403|
|61 Finance · 7|`POST /bills`|BILL_CREATE|`FinanceService.createBill`|201|201|201/409|403|403|403|
|62 Finance · 7|`GET /bills`|BILL_VIEW|`FinanceService.listBills`|200|200|200|403|403|403|
|63 Finance · 7|`GET /bills/:id`|BILL_VIEW|`FinanceService.getBill`|200|200|200|403|403|403|
|64 Finance · 7|`POST /bills/:id/payments`|PAYMENT_PROCESS|`FinanceService.recordPayment`|201|201|201/409|403|403|403|
|65 Close · 9.5|`POST /bills/:id/close`|BILL_CLOSE with CASHIER|`FinanceService.closeBill`|403|403|200/409/501|403|403|403|
|66 Finance · 7|`PATCH /payments/:id/transfer-verification`|PAYMENT_VERIFY_TRANSFER|`FinanceService.verifyBankTransfer`|403|403|403|403|403|403|
|67 Finance · 7|`POST /refund-requests`|REFUND_REQUEST|`FinanceService.requestRefund`|403|403|201|403|403|403|
|68 Finance · 7|`GET /refund-requests/mine`|REFUND_REQUEST|`FinanceService.listMyRefundRequests`|403|403|200|403|403|403|
|69 Finance · 7|`GET /admin/refund-requests`|REFUND_APPROVE|`FinanceService.listAllRefundRequests`|200|403|403|403|403|403|
|70 Finance · 7|`PATCH /admin/refund-requests/:id/decision`|REFUND_APPROVE|`FinanceService.decideRefund`|200|403|403|403|403|403|
|71 Finance · 7|`POST /admin/refund-requests/:id/execute`|REFUND_EXECUTE|`FinanceService.executeRefund`|201/409|403|403|403|403|403|
|72 Shifts · 8|`GET /shifts`|SHIFT_VIEW|`AttendanceService.listShifts`|200|200|200|200|200|403|
|73 Shifts · 8|`GET /shift-assignments`|SHIFT_VIEW|`AttendanceService.listAssignments`|200|200|200|200|200|403|
|74 Shifts · 8|`POST /shift-assignments`|SHIFT_MANAGE|`AttendanceService.assign`|201|201/409|403|403|403|403|
|75 Shifts · 8|`POST /shift-assignments/:id/check-in`|ATTENDANCE_SELF|`AttendanceService.checkIn`|201|201|201|201/409|201/403|403|
|76 Shifts · 8|`POST /shift-assignments/:id/check-out`|ATTENDANCE_SELF|`AttendanceService.checkOut`|201|201|201|201/409|201|403|
|77 Shifts · 8|`GET /attendance`|ATTENDANCE_VIEW|`AttendanceService.listAttendance`|200|200|403|403|403|403|
|78 Shifts · 8|`POST /attendance/check-in`|ATTENDANCE_SELF|`AttendanceService.checkInWithoutAssignment`|201|201|201|201|201/403|403|
|79 Shifts · 8|`POST /attendance/:id/check-out`|ATTENDANCE_SELF|`AttendanceService.checkOutAttendance`|201|201|201|201|201|403|
|80 Shifts · 8|`PATCH /attendance/:id/correction`|ATTENDANCE_CORRECT|`AttendanceService.correctAttendance`|200|200/422|403|403|403|403|
|81 Administration · 9|`GET /admin/users`|ADMIN_USER_MANAGE|`AdminService.listUsers`|200|403|403|403|403|403|
|82 Administration · 9|`GET /admin/users/:id`|ADMIN_USER_MANAGE|`AdminService.getUser`|200|403|403|403|403|403|
|83 Administration · 9|`PATCH /admin/users/:id/active`|ADMIN_USER_MANAGE|`AdminService.setActive`|200/400|403|403|403|403|403|
|84 Administration · 9|`PATCH /admin/users/:id/role`|ROLE_MANAGE|`AdminService.setRole`|200/404|403|403|403|403|403|
|85 Administration · 9|`GET /admin/roles`|ROLE_MANAGE|`AdminService.listRoles`|200|403|403|403|403|403|
|86 Administration · 9|`GET /admin/permissions`|PERMISSION_MANAGE|`AdminService.listPermissions`|200|403|403|403|403|403|
|87 Administration · 9|`PATCH /admin/roles/:id/permissions`|PERMISSION_MANAGE|`AdminService.setRolePermissions`|400/404|403|403|403|403|403|

## Interpretation

- The role matrix preserves database grants for shared billing and kitchen actions. ADMIN and MANAGER may prepare food and create bills or payments under existing grants. Only WAITER may serve and only CASHIER may close. ADMIN can review and execute refunds. CASHIER requests them.
- Legacy analytics use JWT and RolesGuard with the current database role. They have no permission metadata. The original Manager routes remain Manager-only. ADMIN also has the five date-range reporting routes. Auth profile and logout are tied to the authenticated user. Routes using PermissionGuard require every listed code. Guard unit tests cover missing and multiple permissions.
- Staff attendance requires the actor’s own shift or record for check-in and checkout. Unassigned attendance succeeded only under the explicit test flag. Manager and Admin correction requires a reason. CUSTOMER reservation history is private. WAITER listing uses currently assigned tables. The session can hold independent orders belonging to two customers.
- All roles were denied waiter assignment listing, creation and termination, plus transfer verification. Isolated setup linked only a new waiter and table. No role grants changed. RESERVATION_CANCEL_OWN remains unassigned with no self-cancel endpoint. The Admin editor returned 400 for duplicate codes and 404 for a nonexistent role. The positive replacement path has unit coverage only.
- Multi-line cases verified IN_PROGRESS before the last eligible line and SERVED afterwards. Two later cleaning cycles rejected the first cycle’s version. Closure replay left the new session intact. HTTP 501 indicates that the REFUNDED check is unavailable. No debt determination was made.

## Execution and preservation

`node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures` exited 0 from backend. **220 grouped and individual checks passed, 0 failed and 0 skipped**, over 730 HTTP requests, 87 routes and 82 routes with a positive response. The remaining five are explained above. This extends the Stage 4 campaign on the same build. Do not add the two totals. The Stage 5 changes were confined to the two test harness files and this report. The 33 database fingerprints matched both after cleanup and on a separate final read. All protected file checks passed.

## Machine-readable evidence

```json
{
  "stage": 5,
  "status": "PASS WITH ISSUES",
  "roleStats": [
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
  "cmd": "node test/phase1/runtime.mjs roms-phase1-build-Ukk1Pc --isolated-fixtures",
  "exit": 0,
  "tag": "p1-f65ade2c-ca5",
  "drift": [],
  "restored": true,
  "requests": 730,
  "routes": [
    {
      "requirement": "Access · 2",
      "method": "GET",
      "url": "health",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "AppController.health",
      "hits": {
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Access · 2",
      "method": "POST",
      "url": "auth/login",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "AuthService.login",
      "hits": {
        "anon": [
          200,
          200,
          200,
          200,
          200,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Access · 2",
      "method": "POST",
      "url": "auth/refresh",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "AuthService.refresh",
      "hits": {
        "anon": [
          200,
          401,
          401,
          401,
          200,
          200,
          200,
          200,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Access · 2",
      "method": "POST",
      "url": "auth/logout",
      "guards": [
        "JwtAuthGuard"
      ],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "AuthService.logout",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          200,
          200
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Access · 2",
      "method": "GET",
      "url": "auth/me",
      "guards": [
        "JwtAuthGuard"
      ],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "AuthService.getProfile",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/dashboard",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getDashboardSummary",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "ADMIN": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CHEF": [
          403
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getRevenueAnalytics",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue-forecast",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getRevenueForecast",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/demand-forecast",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getDemandForecast",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/profitability",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getProfitabilityAnalysis",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/inventory-intelligence",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getInventoryIntelligence",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/anomalies",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getAnomalies",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "POST",
      "url": "analytics/anomalies/scan",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.runAnomalyScan",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          201
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "PATCH",
      "url": "analytics/anomalies/:id",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.updateAnomalyStatus",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/recommendations",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.getRecommendations",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "PATCH",
      "url": "analytics/recommendations/:id",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "MANAGER"
      ],
      "service": "AnalyticsService.updateRecommendationStatus",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue/foundation-check",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "ADMIN",
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "RevenueAnalyticsService.validateDateRange",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue/overview",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "ADMIN",
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "RevenueAnalyticsService.getRevenueOverview",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue/trends",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "ADMIN",
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "RevenueAnalyticsService.getRevenueTrends",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/revenue/sales-breakdown",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "ADMIN",
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "RevenueAnalyticsService.getRevenueSalesBreakdown",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Reporting",
      "method": "GET",
      "url": "analytics/dish-profitability",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard"
      ],
      "required": [
        "ADMIN",
        "MANAGER"
      ],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "DishProfitabilityService.getDishProfitability",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "GET",
      "url": "catalog/categories",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "CatalogService.listPublicCategories",
      "hits": {
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "GET",
      "url": "catalog/menu-items",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "CatalogService.listPublicMenu",
      "hits": {
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "GET",
      "url": "catalog/menu-items/:id",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "CatalogService.getPublicMenuItem",
      "hits": {
        "anon": [
          404
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "GET",
      "url": "catalog/manage/categories",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.listStaffCategories",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "POST",
      "url": "catalog/manage/categories",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.createCategory",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "PATCH",
      "url": "catalog/manage/categories/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.updateCategory",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "GET",
      "url": "catalog/manage/menu-items",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.listStaffMenu",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "POST",
      "url": "catalog/manage/menu-items",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.createMenuItem",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "PATCH",
      "url": "catalog/manage/menu-items/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "CatalogService.updateMenuItem",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Menu · 3",
      "method": "PATCH",
      "url": "catalog/manage/menu-items/:id/availability",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "MENU_AVAILABILITY_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "CatalogService.setAvailability",
      "hits": {
        "anon": [
          401
        ],
        "WAITER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          200,
          200
        ],
        "CHEF": [
          200
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Dining · 4",
      "method": "GET",
      "url": "operations/tables",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "TABLE_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "WAITER"
      ],
      "service": "OperationsService.listTables",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Dining · 4",
      "method": "GET",
      "url": "operations/tables/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "TABLE_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "WAITER"
      ],
      "service": "OperationsService.getTable",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          200,
          200
        ],
        "MANAGER": [
          200,
          200
        ],
        "ADMIN": [
          200,
          200
        ],
        "CASHIER": [
          200
        ]
      }
    },
    {
      "requirement": "Table · 4/9.5",
      "method": "PATCH",
      "url": "operations/tables/:id/status",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "TABLE_STATUS_UPDATE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "WAITER"
      ],
      "service": "OperationsService.updateTableStatus",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          409,
          200,
          409
        ],
        "MANAGER": [
          409,
          200
        ],
        "ADMIN": [
          409,
          200
        ]
      }
    },
    {
      "requirement": "Dining · 4",
      "method": "GET",
      "url": "operations/sessions",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SESSION_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "OperationsService.listSessions",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Dining · 4",
      "method": "GET",
      "url": "operations/sessions/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SESSION_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "OperationsService.getSession",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          200
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Dining · 4",
      "method": "POST",
      "url": "operations/sessions",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SESSION_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "WAITER"
      ],
      "service": "OperationsService.createSession",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          201,
          409,
          201
        ],
        "MANAGER": [
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Assignment · 4",
      "method": "GET",
      "url": "operations/waiter-assignments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "WAITER_ASSIGNMENT_VIEW"
      ],
      "allowed": [],
      "service": "OperationsService.listAssignments",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ]
      }
    },
    {
      "requirement": "Assignment · 4",
      "method": "POST",
      "url": "operations/waiter-assignments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "WAITER_ASSIGNMENT_MANAGE"
      ],
      "allowed": [],
      "service": "OperationsService.createAssignment",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ]
      }
    },
    {
      "requirement": "Assignment · 4",
      "method": "PATCH",
      "url": "operations/waiter-assignments/:id/end",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "WAITER_ASSIGNMENT_MANAGE"
      ],
      "allowed": [],
      "service": "OperationsService.endAssignment",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ]
      }
    },
    {
      "requirement": "Serve · 9.5",
      "method": "POST",
      "url": "orders/:orderId/items/:itemId/serve",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard",
        "RolesGuard"
      ],
      "required": [
        "WAITER"
      ],
      "perm": [
        "ORDER_SERVE"
      ],
      "allowed": [
        "WAITER"
      ],
      "service": "OperationsService.serveOrderItem",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          409,
          400,
          200,
          200,
          200,
          403,
          200,
          200,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Orders · 4",
      "method": "GET",
      "url": "orders",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ORDER_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "OperationsService.listOrders",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          200,
          200
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Orders · 4",
      "method": "GET",
      "url": "orders/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ORDER_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "OperationsService.getOrder",
      "hits": {
        "anon": [
          401
        ],
        "WAITER": [
          404,
          200
        ],
        "CUSTOMER": [
          404,
          200
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Orders · 4",
      "method": "POST",
      "url": "orders",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ORDER_CREATE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "WAITER"
      ],
      "service": "OperationsService.createStaffOrder",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          201
        ],
        "MANAGER": [
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Orders · 4",
      "method": "POST",
      "url": "customer/orders",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ORDER_CREATE_CUSTOMER"
      ],
      "allowed": [
        "CUSTOMER"
      ],
      "service": "OperationsService.createCustomerOrder",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "ADMIN": [
          403
        ],
        "WAITER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          422,
          409,
          201,
          201
        ]
      }
    },
    {
      "requirement": "Orders · 4",
      "method": "POST",
      "url": "customer/orders/:id/cancel",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ORDER_CANCEL_OWN"
      ],
      "allowed": [
        "CUSTOMER"
      ],
      "service": "OperationsService.cancelOwnOrder",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          404,
          201,
          409
        ]
      }
    },
    {
      "requirement": "QR · 9.5",
      "method": "POST",
      "url": "customer/qr/resolve",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard",
        "PermissionGuard",
        "QrRateLimitGuard"
      ],
      "required": [
        "CUSTOMER"
      ],
      "perm": [
        "ORDER_CREATE_CUSTOMER"
      ],
      "allowed": [
        "CUSTOMER"
      ],
      "service": "QrService.resolve",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          409,
          400,
          404,
          200,
          409,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          404,
          429
        ]
      }
    },
    {
      "requirement": "QR · 9.5",
      "method": "POST",
      "url": "admin/tables/:id/qr/rotate",
      "guards": [
        "JwtAuthGuard",
        "RolesGuard",
        "PermissionGuard"
      ],
      "required": [
        "ADMIN"
      ],
      "perm": [
        "ADMIN_USER_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "QrService.rotate",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Kitchen · 5",
      "method": "GET",
      "url": "kitchen/queue",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "KITCHEN_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "WorkflowsService.getKitchenQueue",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Kitchen · 5",
      "method": "PATCH",
      "url": "kitchen/order-items/:id/status",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "KITCHEN_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "WorkflowsService.updateKitchenItem",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CHEF": [
          409,
          200,
          200,
          200,
          200
        ],
        "MANAGER": [
          200,
          200,
          200,
          200
        ],
        "ADMIN": [
          200,
          200,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Reservations · 5",
      "method": "GET",
      "url": "reservations/availability",
      "guards": [],
      "required": [],
      "perm": [],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "WorkflowsService.getReservationAvailability",
      "hits": {
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ],
        "CUSTOMER": [
          200
        ]
      }
    },
    {
      "requirement": "Reservations · 5",
      "method": "GET",
      "url": "reservations/mine",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "RESERVATION_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "WAITER",
        "CUSTOMER"
      ],
      "service": "WorkflowsService.listReservations",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          200,
          200
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Reservations · 5",
      "method": "POST",
      "url": "reservations",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "RESERVATION_CREATE"
      ],
      "allowed": [
        "CUSTOMER"
      ],
      "service": "WorkflowsService.createReservation",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          201,
          201
        ]
      }
    },
    {
      "requirement": "Reservations · 5",
      "method": "PATCH",
      "url": "reservations/:id/confirm",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "RESERVATION_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "WorkflowsService.confirmReservation",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200,
          409
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "GET",
      "url": "inventory/items",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "InventoryService.listItems",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "GET",
      "url": "inventory/items/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "InventoryService.getItem",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "GET",
      "url": "inventory/low-stock",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CHEF"
      ],
      "service": "InventoryService.lowStockItems",
      "hits": {
        "anon": [
          401
        ],
        "WAITER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CHEF": [
          200
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "GET",
      "url": "inventory/items/:id/movements",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "InventoryService.listMovements",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          200,
          200
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "POST",
      "url": "inventory/receipts",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "InventoryService.createReceipt",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          400,
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Inventory · 6",
      "method": "POST",
      "url": "inventory/items/:id/adjustments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "INVENTORY_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "InventoryService.adjustStock",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          409,
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "POST",
      "url": "bills",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "BILL_CREATE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER"
      ],
      "service": "FinanceService.createBill",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CASHIER": [
          409,
          201,
          409
        ],
        "MANAGER": [
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "GET",
      "url": "bills",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "BILL_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER"
      ],
      "service": "FinanceService.listBills",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "GET",
      "url": "bills/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "BILL_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER"
      ],
      "service": "FinanceService.getBill",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "POST",
      "url": "bills/:id/payments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "PAYMENT_PROCESS"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER"
      ],
      "service": "FinanceService.recordPayment",
      "hits": {
        "anon": [
          401
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CASHIER": [
          201,
          201,
          409
        ],
        "MANAGER": [
          201
        ],
        "ADMIN": [
          201
        ]
      }
    },
    {
      "requirement": "Close · 9.5",
      "method": "POST",
      "url": "bills/:id/close",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard",
        "RolesGuard"
      ],
      "required": [
        "CASHIER"
      ],
      "perm": [
        "BILL_CLOSE"
      ],
      "allowed": [
        "CASHIER"
      ],
      "service": "FinanceService.closeBill",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CHEF": [
          403
        ],
        "MANAGER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CASHIER": [
          409,
          409,
          409,
          501,
          200,
          200,
          200,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "PATCH",
      "url": "payments/:id/transfer-verification",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "PAYMENT_VERIFY_TRANSFER"
      ],
      "allowed": [],
      "service": "FinanceService.verifyBankTransfer",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CASHIER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "POST",
      "url": "refund-requests",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "REFUND_REQUEST"
      ],
      "allowed": [
        "CASHIER"
      ],
      "service": "FinanceService.requestRefund",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CASHIER": [
          201,
          201
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "GET",
      "url": "refund-requests/mine",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "REFUND_REQUEST"
      ],
      "allowed": [
        "CASHIER"
      ],
      "service": "FinanceService.listMyRefundRequests",
      "hits": {
        "anon": [
          401
        ],
        "ADMIN": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "CASHIER": [
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "GET",
      "url": "admin/refund-requests",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "REFUND_APPROVE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "FinanceService.listAllRefundRequests",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "PATCH",
      "url": "admin/refund-requests/:id/decision",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "REFUND_APPROVE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "FinanceService.decideRefund",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200,
          200
        ]
      }
    },
    {
      "requirement": "Finance · 7",
      "method": "POST",
      "url": "admin/refund-requests/:id/execute",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "REFUND_EXECUTE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "FinanceService.executeRefund",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          201,
          409
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "GET",
      "url": "shifts",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SHIFT_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.listShifts",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "GET",
      "url": "shift-assignments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SHIFT_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.listAssignments",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ],
        "CASHIER": [
          200
        ],
        "CHEF": [
          200
        ],
        "WAITER": [
          200
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "POST",
      "url": "shift-assignments",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "SHIFT_MANAGE"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "AttendanceService.assign",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403
        ],
        "MANAGER": [
          201,
          409
        ],
        "ADMIN": [
          201,
          201,
          201,
          201
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "POST",
      "url": "shift-assignments/:id/check-in",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_SELF"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.checkIn",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          201
        ],
        "CHEF": [
          201,
          409
        ],
        "ADMIN": [
          201
        ],
        "MANAGER": [
          201
        ],
        "CASHIER": [
          201
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "POST",
      "url": "shift-assignments/:id/check-out",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_SELF"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.checkOut",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "CHEF": [
          409,
          201
        ],
        "ADMIN": [
          201
        ],
        "MANAGER": [
          201
        ],
        "CASHIER": [
          201
        ],
        "WAITER": [
          201
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "GET",
      "url": "attendance",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_VIEW"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "AttendanceService.listAttendance",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ],
        "MANAGER": [
          200
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "POST",
      "url": "attendance/check-in",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_SELF"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.checkInWithoutAssignment",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          403,
          201
        ],
        "ADMIN": [
          201
        ],
        "MANAGER": [
          201
        ],
        "CASHIER": [
          201
        ],
        "CHEF": [
          201
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "POST",
      "url": "attendance/:id/check-out",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_SELF"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER",
        "CASHIER",
        "CHEF",
        "WAITER"
      ],
      "service": "AttendanceService.checkOutAttendance",
      "hits": {
        "anon": [
          401
        ],
        "CUSTOMER": [
          403
        ],
        "WAITER": [
          201
        ],
        "ADMIN": [
          201
        ],
        "MANAGER": [
          201
        ],
        "CASHIER": [
          201
        ],
        "CHEF": [
          201
        ]
      }
    },
    {
      "requirement": "Shifts · 8",
      "method": "PATCH",
      "url": "attendance/:id/correction",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ATTENDANCE_CORRECT"
      ],
      "allowed": [
        "ADMIN",
        "MANAGER"
      ],
      "service": "AttendanceService.correctAttendance",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "MANAGER": [
          422,
          200
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "GET",
      "url": "admin/users",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ADMIN_USER_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.listUsers",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200,
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "GET",
      "url": "admin/users/:id",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ADMIN_USER_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.getUser",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "PATCH",
      "url": "admin/users/:id/active",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ADMIN_USER_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.setActive",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          400,
          200,
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "PATCH",
      "url": "admin/users/:id/role",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ROLE_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.setRole",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "WAITER": [
          403
        ],
        "CHEF": [
          403
        ],
        "CUSTOMER": [
          403,
          403
        ],
        "ADMIN": [
          200,
          404
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "GET",
      "url": "admin/roles",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "ROLE_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.listRoles",
      "hits": {
        "anon": [
          401
        ],
        "MANAGER": [
          403
        ],
        "CASHIER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "GET",
      "url": "admin/permissions",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "PERMISSION_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.listPermissions",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          200
        ]
      }
    },
    {
      "requirement": "Administration · 9",
      "method": "PATCH",
      "url": "admin/roles/:id/permissions",
      "guards": [
        "JwtAuthGuard",
        "PermissionGuard"
      ],
      "required": [],
      "perm": [
        "PERMISSION_MANAGE"
      ],
      "allowed": [
        "ADMIN"
      ],
      "service": "AdminService.setRolePermissions",
      "hits": {
        "anon": [
          401
        ],
        "CASHIER": [
          403
        ],
        "MANAGER": [
          403
        ],
        "CHEF": [
          403
        ],
        "WAITER": [
          403
        ],
        "CUSTOMER": [
          403
        ],
        "ADMIN": [
          400,
          404
        ]
      }
    }
  ],
  "positiveRoutes": 82,
  "passed": 220,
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
      "Admin category",
      true,
      201
    ],
    [
      "Manager category order",
      true,
      200
    ],
    [
      "Admin dish",
      true,
      201
    ],
    [
      "Admin dish details",
      true,
      200
    ],
    [
      "Chef availability",
      true,
      200
    ],
    [
      "Admin availability",
      true,
      200
    ],
    [
      "Admin receipt",
      true,
      201
    ],
    [
      "Admin adjustment",
      true,
      201
    ],
    [
      "another reservation",
      true,
      201
    ],
    [
      "Admin confirms",
      true,
      200
    ],
    [
      "WAITER staff order",
      true,
      201
    ],
    [
      "MANAGER two distinct lines",
      true,
      null
    ],
    [
      "MANAGER COOKING",
      true,
      200
    ],
    [
      "MANAGER READY",
      true,
      200
    ],
    [
      "MANAGER order served by waiter",
      true,
      200
    ],
    [
      "only last line advances parent",
      true,
      null
    ],
    [
      "MANAGER COOKING",
      true,
      200
    ],
    [
      "MANAGER READY",
      true,
      200
    ],
    [
      "MANAGER order served by waiter",
      true,
      200
    ],
    [
      "only last line advances parent",
      true,
      null
    ],
    [
      "MANAGER billing",
      true,
      201
    ],
    [
      "MANAGER payment",
      true,
      201
    ],
    [
      "cashier closes MANAGER bill",
      true,
      200
    ],
    [
      "MANAGER reads cleaning table",
      true,
      200
    ],
    [
      "prior cleaning cycle rejected",
      true,
      409
    ],
    [
      "MANAGER completes cleaning",
      true,
      200
    ],
    [
      "Admin opens new session",
      true,
      201
    ],
    [
      "ADMIN staff order",
      true,
      201
    ],
    [
      "ADMIN two distinct lines",
      true,
      null
    ],
    [
      "ADMIN COOKING",
      true,
      200
    ],
    [
      "ADMIN READY",
      true,
      200
    ],
    [
      "ADMIN order served by waiter",
      true,
      200
    ],
    [
      "only last line advances parent",
      true,
      null
    ],
    [
      "ADMIN COOKING",
      true,
      200
    ],
    [
      "ADMIN READY",
      true,
      200
    ],
    [
      "ADMIN order served by waiter",
      true,
      200
    ],
    [
      "only last line advances parent",
      true,
      null
    ],
    [
      "ADMIN billing",
      true,
      201
    ],
    [
      "ADMIN payment",
      true,
      201
    ],
    [
      "cashier closes ADMIN bill",
      true,
      200
    ],
    [
      "ADMIN reads cleaning table",
      true,
      200
    ],
    [
      "prior cleaning cycle rejected",
      true,
      409
    ],
    [
      "ADMIN completes cleaning",
      true,
      200
    ],
    [
      "Admin schedules ADMIN",
      true,
      201
    ],
    [
      "assigned in ADMIN",
      true,
      201
    ],
    [
      "assigned out ADMIN",
      true,
      201
    ],
    [
      "Admin schedules MANAGER",
      true,
      201
    ],
    [
      "assigned in MANAGER",
      true,
      201
    ],
    [
      "assigned out MANAGER",
      true,
      201
    ],
    [
      "Admin schedules CASHIER",
      true,
      201
    ],
    [
      "assigned in CASHIER",
      true,
      201
    ],
    [
      "assigned out CASHIER",
      true,
      201
    ],
    [
      "Admin schedules WAITER",
      true,
      201
    ],
    [
      "assigned in WAITER",
      true,
      201
    ],
    [
      "assigned out WAITER",
      true,
      201
    ],
    [
      "Admin correction",
      true,
      200
    ],
    [
      "unassigned in ADMIN",
      true,
      201
    ],
    [
      "unassigned out ADMIN",
      true,
      201
    ],
    [
      "unassigned in MANAGER",
      true,
      201
    ],
    [
      "unassigned out MANAGER",
      true,
      201
    ],
    [
      "unassigned in CASHIER",
      true,
      201
    ],
    [
      "unassigned out CASHIER",
      true,
      201
    ],
    [
      "unassigned in CHEF",
      true,
      201
    ],
    [
      "unassigned out CHEF",
      true,
      201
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
    ],
    [
      "rotate session for ADMIN",
      true,
      200
    ],
    [
      "logout ADMIN",
      true,
      200
    ],
    [
      "rotate session for MANAGER",
      true,
      200
    ],
    [
      "logout MANAGER",
      true,
      200
    ],
    [
      "rotate session for CASHIER",
      true,
      200
    ],
    [
      "logout CASHIER",
      true,
      200
    ],
    [
      "rotate session for CHEF",
      true,
      200
    ],
    [
      "logout CHEF",
      true,
      200
    ],
    [
      "rotate session for WAITER",
      true,
      200
    ],
    [
      "logout WAITER",
      true,
      200
    ],
    [
      "rotate session for CUSTOMER",
      true,
      200
    ],
    [
      "logout CUSTOMER",
      true,
      200
    ]
  ]
}
```
