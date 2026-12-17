# ROMS · Phase 2 web integration handoff

## J. Integration inventory and sequence

**Planning only.** No web integration started. See the [Phase 1 completion report](roms-phase1-completion-report.md) for the exit blockers. Current endpoints and effective permissions below refer to the Phase 1 source with the isolated post-Issue-A grants. An endpoint in this inventory does not imply its use by the page.

### Manager shell and preservation baseline

The only application page is `frontend/app/page.tsx` at `/`. Next also builds its framework not-found page. `frontend/App.tsx` selects screens by localized label in component state, initially Overview. The 17 navigation keys below are internal destinations, including a logout modal. They are not separate URLs. `src/components/Sidebar.tsx` supplies the groups, drawer, close and backdrop, branch chooser and help affordance. The branch selector is local display state. No second restaurant or branch ID exists in the API. `Header.tsx` supplies the title, menu, notifications affordance, English/Vietnamese toggle and context-dependent Tomorrow, Next week and Next month controls. Preserve the active destination on language changes, the 252px desktop offset and the 1100, 760 and 620px responsive thresholds. Keep translations, theme, native adapter, SVG charts, icons, assets, cards, hover feedback, drawers, keyboard controls and modals.

Pre/post comparison covered **58 of 58** frontend paths byte for byte outside dependency and Next build caches, including the moved screens and supporting files. All 17 entries, seven operations screens, eight intelligence screens and two account actions remain. This is a source and production-build comparison. No browser interaction or visual fidelity test was run. Do not recreate the deleted pre-move paths in Git. Component names below resolve under `frontend/src/screens/manager/` with the `.tsx` extension.

### Operations and account inventory

The operations screens currently use local data and state. Preserve behavior while connecting one feature at a time. Data sources include `src/data/operations.ts`, `promotions.ts`, `menuForecast.ts` and screen constants.

| Key and component | Preserved behavior | Integration target and gap |
|---|---|---|
| orders · operations/OrderManagementScreen | Active orders, in-progress and sales cards, status filters, order details, source, session, notes, rejected lines, totals, quick transitions and close | Orders and kitchen routes. Map actual line transitions. Arbitrary parent changes and MANAGER serving are unavailable. |
| reservations · operations/ReservationManagementScreen | Tonight, guests and pending-deposit cards, filters, requests, deposits and confirmation | Availability, scoped mine list and MANAGER confirm. Confirm only pending bookings. CUSTOMER self-cancel requires a pending unallocated, unlinked booking and at least five hours. Pre-order deposits are priced server-side. Deposit collection has no endpoint. |
| tables · operations/TableManagementScreen | Floor filters, status counts and cycling, QR label, occupied-table details and mark for cleaning | Tables, sessions and waiter assignments. Cleaning follows paid closure. Submit the observed table version for completion. Never expose a persistent token through a list. |
| menu · operations/MenuManagementScreen | Counts, availability and margin, search, categories, dish price/cost, featured state, availability toggle, BOM dialog and add-dish form | Catalog manage routes. Check recipe, cost, featured and SKU contracts separately. No general recipe editor route. |
| inventory · operations/InventoryManagementScreen | Item, threshold and receipt cards, stock and ledger tabs, movement history, receipt dialog, item and quantity entry, reference and save | Items, low stock, movements, receipts and adjustments. Receipt details need real IDs, unit prices and supplier data. No purchase-order dispatch API. |
| staff · operations/StaffManagementScreen | Headcount and attendance cards, member roles, phones, shift, GPS/check-in display and local confirmation | Staff, shifts, assignments, leave review and attendance. Roster omits contact secrets. Check-in belongs to the worker. Manager corrections require a reason. GPS validation and leave submission are separate gaps. |
| finance · operations/FinanceManagementScreen | Subtotal, discount and final cards, bills, split tag, promotions, payment statuses, pending refunds and local Approve | Manager reads, promotion management, discount decisions and refund review. Split tag is display only. Use cashier endpoints only as CASHIER. Refund approval needs the pending grant. Approval cannot imply execution. VNPAY/MOMO display does not authorize collection. |
| profile · account/AccountViews · MyProfileScreen | Profile, location, current/new/confirm password and local validation/message | GET auth/me exists. No password-change endpoint. |
| logout · account/AccountViews · LogoutModal | Backdrop, close, stay signed in, confirm logout and return to shell | Existing logoutSession calls auth/logout and clears client session. No global protected-page boundary. |

### Intelligence screens and controls

| Key and component under ai/ | Cards, controls and interactions retained | Actual data path and remaining work |
|---|---|---|
| overview · OverviewScreen | Total revenue, AI forecast, dish margin and anomaly cards. Actual and forecast chart with Yesterday, Last Week, Last Month and point details. Busy Friday prep, supplier pricing and best-margin recommendations with priorities, hover, See all, Take action, detail modal, cancel/close, Apply Now and feedback. | Local. Dashboard, revenue, forecast and recommendations endpoints are candidates. No guaranteed match for the three actions or side effects. |
| revenueAnalytics · RevenueAnalyticsScreen | Start/end dates, Daily/Weekly, authentication, loading, error, retry, total revenue and highest/lowest dishes, comparison baseline and growth, trend chart and hover, best/worst rankings, category filter and menu contribution table. | **API-connected** through src/api/revenueAnalytics.ts to revenue/overview, revenue/trends and revenue/sales-breakdown. Keep existing fallback, empty and prior-period handling. |
| revenueForecast · RevenueForecastingScreen | Revenue, portions and coverage, future projection, confidence range, accuracy, historic actual vs predicted, time windows and chart hover. | Local projections. GET revenue-forecast uses 7d, 4w or 3m. The UI horizons, historical series, confidence and accuracy require contract mapping. |
| demandForecast · DemandForecastingScreen | Forecast portions, expected revenue, eight-dish coverage, dish/SKU table, quantity, basis and revenue, selection drawer, prior-week comparison, rationale, kitchen prep guidance and close. | Local menu forecast. GET demand-forecast takes positive days. No verified correspondence for every explanation or prep instruction. |
| profitability · ProfitabilityAnalysisScreen | Today, 7/30 days or custom Vietnam dates, login, retry, revenue, estimated BOM cost, profit and margin, missing BOM/price, partial costing and no-sales states, category filters, exclusions and previous/next. | **API-connected** through src/api/dishProfitability.ts to dish-profitability. Preserve period, pagination and costing semantics. The separate profitability endpoint has a different contract. |
| inventoryOptimize · InventoryOptimizationScreen | Forecast portions, ingredient lines, restock alerts, detail modal, all-dishes or dish SKU, recipe conversion, stock, reorder point, shortage quantities, PO ordered state, create action, confirmation and close. | Local calculation and PO confirmation. GET inventory-intelligence and inventory items provide partial inputs. No matching supplier order submission or complete dish/BOM conversion API. |
| anomalies · AnomalyDetectionScreen | Top-alert severity score, observed vs expected daily revenue, ingredient usage, stock variance and waste, hover cards, Inspect Raw Logs, POS, warehouse and recipe comparison, review state and close. | Local. List, scan and status endpoints exist. No verified raw-log drilldown, feature-vector or matching score API. |
| recommendations · RecommendationEngineScreen | All/source filters, five rules for Demand, Inventory, Revenue, Profitability and Anomaly, impacts, hover, Approve action, Dismiss and local decisions. | Local. List and PATCH exist. Validate rule IDs and pending/accepted/rejected/completed mapping. GET can create recommendations. A decision is not proof that an operational action ran. |

Supporting modules include `ai/shared.tsx` and `ai/profitabilityDateRange.ts`. Only the two marked screens import the existing analytics clients. Backend HTTP checks verify API behavior independently of the browser. Missing inputs or APIs must remain explicit. Do not substitute new estimates for unavailable AI evidence.

### Authentication and contracts

- `src/api/client.ts` uses NEXT_PUBLIC_API_URL with a localhost:3001 fallback, fetch, bearer authorization, a shared refresh promise and one retry on a non-auth 401. Browser persistence includes access, refresh and user data in localStorage. Review token storage and XSS exposure before deployment. Treat 403 as a permission decision.
- `AuthPromptPanel.tsx` accepts email or phone plus password on the two connected screens. Existing copy still offers ADMIN or MANAGER. Final restaurant analytics require MANAGER and the named grant. Resolve copy and bootstrapping during authorized integration. Use auth/me for current effective roles and permissions. Browser state cannot grant access.
- The root manager shell has no global login barrier or other role shells. No public registration, customer recommendation, reservation deposit, order-priority, waiter call-payment or printer transport endpoint appears in the registered routes. Keep these visible as gaps. Do not infer them from display controls.
- Preserve form errors, loading states and localization. Map local snake_case keys to camelCase DTOs, UUIDs, explicit date/time fields and decimal strings. Send monetary values using each endpoint's validated format. Never parse an unknown balance as zero. Treat 409 as a reason to refresh current state and check prior results before retrying.
- Bill detail includes reconciliation, receipt lines, permitted history and discounts. Split child receipts contain allocated amounts and a parent link, with no fabricated item allocation. Split parts carry **net** amount plus any allocated discount. Send no amount on approval application. Refund decisions use decision and note. Discount decisions use decision and reason. The old admin/refund-requests paths are retired. For bank transfers include receivingAccount and transactionCode. A pending transfer reserves capacity. Only a separate MANAGER review of official history or a statement can confirm a credit or definitive failure.
- Dashboard reporting and refund histories are distinct. Existing revenue aggregates use their original accounting sources. Never combine legacy refunds and executed requests into a new net obligation without evidence. Use the bill reconciliation result. Distinguish 409 BILL_OUTSTANDING_BALANCE from BILL_PAYMENT_HISTORY_INCONSISTENT. Never display null evidence as a zero balance.

### Contracts approved after the initial review

- CASHIER submits refunds. MANAGER decisions require REFUND_APPROVE. A separate CASHIER execution requires REFUND_EXECUTE, the executionReference and a recorded Manager approval. Existing stored permissions do not enable these last two operations.
- MANAGER transfer review requires PAYMENT_VERIFY_TRANSFER. Use source BANK_HISTORY or BANK_STATEMENT, bankStatus, receivingAccount, transactionCode, evidenceReference, amount and currency VND. A CREDITED match becomes SUCCESS. Definitive FAILED, REJECTED or REVERSED evidence becomes FAILED. Unknown outcomes remain PENDING. There is no authenticated bank integration. Keep identifiers out of logs.
- Create reservations with an ISO date-time and optional preOrderItems containing menuItemId and quantity. The server calculates a 50% requirement only above VND 300,000. Do not present this as money received. CUSTOMER PATCH reservations/:id/cancel takes no fields, requires RESERVATION_CANCEL_OWN and preserves deposit history. The inclusive cutoff is five hours before the start in Asia/Ho_Chi_Minh. Neither cancellation nor the existing deposit fields prove a return or forfeiture.

### Recommended integration sequence

1. Resolve Phase 1 exit conditions. Verify the reviewed grants for MANAGER decisions and bank verification, CASHIER execution and CUSTOMER cancellation before positive acceptance. Recheck effective grants and sensitive writes before enabling controls.
2. Preserve the shell and two connected screens. Establish session restoration, current-user verification, forbidden states, logout and role-specific visibility. Add browser regression captures for both languages and all responsive thresholds.
3. Connect read-only Manager overview, menu, table, order, reservation, inventory, staff and finance lists. Validate real IDs, date boundaries, decimal formatting and partial or empty data.
4. Integrate approved Manager actions with stale-version handling and audit outcomes. Keep cashier, waiter, chef and customer writes in their own authorized flows.
5. Connect intelligence APIs incrementally. Review side effects before enabling refresh, preserve unsupported features and record missing contracts. Verify the full interaction inventory and accessibility before acceptance.

### Runtime route inventory

The isolated Nest application registered 102 controller routes. Prefix each path with `/api/v1/`. This table shows current route-level eligibility before ownership, input and lifecycle checks. A positive response means that at least one request returned 2xx in run `p1-7371f5b9-6a8`. It does not establish every state or actor combination. Production bootstrap also mounts Swagger at `/api/docs`. The live harness starts the app module without Swagger.

| Method | Path | Effective roles | Required grants | 2xx observed |
|---|---|---|---|---|
| GET | `health` | Public | — | Yes |
| POST | `auth/login` | Public | — | Yes |
| POST | `auth/refresh` | Public | — | Yes |
| POST | `auth/logout` | All signed-in | — | Yes |
| GET | `auth/me` | All signed-in | — | Yes |
| GET | `analytics/dashboard` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/revenue` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/revenue-forecast` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/demand-forecast` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/profitability` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/inventory-intelligence` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/anomalies` | MANAGER | ANALYTICS_VIEW | Yes |
| POST | `analytics/anomalies/scan` | MANAGER | ANALYTICS_VIEW | Yes |
| PATCH | `analytics/anomalies/:id` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/recommendations` | MANAGER | ANALYTICS_VIEW | Yes |
| PATCH | `analytics/recommendations/:id` | MANAGER | ANALYTICS_VIEW | Yes |
| GET | `analytics/revenue/foundation-check` | MANAGER | REPORT_VIEW | Yes |
| GET | `analytics/revenue/overview` | MANAGER | REPORT_VIEW | Yes |
| GET | `analytics/revenue/trends` | MANAGER | REPORT_VIEW | Yes |
| GET | `analytics/revenue/sales-breakdown` | MANAGER | REPORT_VIEW | Yes |
| GET | `analytics/dish-profitability` | MANAGER | REPORT_VIEW | Yes |
| GET | `catalog/categories` | Public | — | Yes |
| GET | `catalog/menu-items` | Public | — | Yes |
| GET | `catalog/menu-items/:id` | Public | — | Yes |
| GET | `catalog/manage/categories` | MANAGER | MENU_MANAGE | Yes |
| POST | `catalog/manage/categories` | MANAGER | MENU_MANAGE | Yes |
| PATCH | `catalog/manage/categories/:id` | MANAGER | MENU_MANAGE | Yes |
| GET | `catalog/manage/menu-items` | MANAGER | MENU_MANAGE | Yes |
| POST | `catalog/manage/menu-items` | MANAGER | MENU_MANAGE | Yes |
| PATCH | `catalog/manage/menu-items/:id` | MANAGER | MENU_MANAGE | Yes |
| PATCH | `catalog/manage/menu-items/:id/availability` | MANAGER, CHEF | MENU_AVAILABILITY_MANAGE | Yes |
| GET | `operations/tables` | MANAGER, CASHIER, WAITER | TABLE_VIEW | Yes |
| GET | `operations/tables/:id` | MANAGER, CASHIER, WAITER | TABLE_VIEW | Yes |
| PATCH | `operations/tables/:id/status` | MANAGER, WAITER | TABLE_STATUS_UPDATE | Yes |
| GET | `operations/sessions` | MANAGER, CASHIER, CHEF, WAITER | SESSION_VIEW | Yes |
| GET | `operations/sessions/:id` | MANAGER, CASHIER, CHEF, WAITER | SESSION_VIEW | Yes |
| POST | `operations/sessions` | MANAGER, WAITER | SESSION_MANAGE | Yes |
| GET | `operations/waiter-assignments` | MANAGER | WAITER_ASSIGNMENT_VIEW | Yes |
| POST | `operations/waiter-assignments` | MANAGER | WAITER_ASSIGNMENT_MANAGE | Yes |
| POST | `operations/waiter-assignments/:id/reassign` | MANAGER | WAITER_ASSIGNMENT_MANAGE | Yes |
| PATCH | `operations/waiter-assignments/:id/end` | MANAGER | WAITER_ASSIGNMENT_MANAGE | Yes |
| POST | `orders/:orderId/items/:itemId/serve` | WAITER | ORDER_SERVE | Yes |
| GET | `orders` | MANAGER, CASHIER, CHEF, WAITER, CUSTOMER | ORDER_VIEW | Yes |
| GET | `orders/:id` | MANAGER, CASHIER, CHEF, WAITER, CUSTOMER | ORDER_VIEW | Yes |
| POST | `orders` | MANAGER, WAITER | ORDER_CREATE | Yes |
| POST | `customer/orders` | CUSTOMER | ORDER_CREATE_CUSTOMER | Yes |
| POST | `customer/orders/:id/cancel` | CUSTOMER | ORDER_CANCEL_OWN | Yes |
| POST | `customer/qr/resolve` | CUSTOMER | ORDER_CREATE_CUSTOMER | Yes |
| POST | `admin/tables/:id/qr/rotate` | ADMIN | ADMIN_USER_MANAGE | Yes |
| GET | `kitchen/queue` | MANAGER, CHEF | KITCHEN_VIEW | Yes |
| PATCH | `kitchen/order-items/:id/status` | MANAGER, CHEF | KITCHEN_MANAGE | Yes |
| GET | `reservations/availability` | Public | — | Yes |
| GET | `reservations/mine` | MANAGER, WAITER, CUSTOMER | RESERVATION_VIEW | Yes |
| POST | `reservations` | CUSTOMER | RESERVATION_CREATE | Yes |
| PATCH | `reservations/:id/cancel` | None | RESERVATION_CANCEL_OWN | No |
| PATCH | `reservations/:id/confirm` | MANAGER | RESERVATION_MANAGE | Yes |
| GET | `staff` | MANAGER | STAFF_VIEW | Yes |
| GET | `leave-requests` | MANAGER | LEAVE_APPROVE | Yes |
| PATCH | `leave-requests/:id/decision` | MANAGER | LEAVE_APPROVE | Yes |
| GET | `promotions` | MANAGER | PROMOTION_MANAGE | Yes |
| POST | `promotions` | MANAGER | PROMOTION_MANAGE | Yes |
| PATCH | `promotions/:id/active` | MANAGER | PROMOTION_MANAGE | Yes |
| GET | `inventory/items` | MANAGER, CHEF | INVENTORY_VIEW | Yes |
| GET | `inventory/items/:id` | MANAGER, CHEF | INVENTORY_VIEW | Yes |
| GET | `inventory/low-stock` | MANAGER, CHEF | INVENTORY_VIEW | Yes |
| GET | `inventory/items/:id/movements` | MANAGER | INVENTORY_MANAGE | Yes |
| POST | `inventory/receipts` | MANAGER | INVENTORY_MANAGE | Yes |
| POST | `inventory/items/:id/adjustments` | MANAGER | INVENTORY_MANAGE | Yes |
| POST | `bills` | CASHIER | BILL_CREATE | Yes |
| GET | `bills` | MANAGER, CASHIER | BILL_VIEW | Yes |
| GET | `bills/:id` | MANAGER, CASHIER | BILL_VIEW | Yes |
| POST | `bills/:id/payments` | CASHIER | PAYMENT_PROCESS | Yes |
| POST | `bills/:id/close` | CASHIER | BILL_CLOSE | Yes |
| PATCH | `payments/:id/transfer-verification` | None | PAYMENT_VERIFY_TRANSFER | No |
| POST | `refund-requests` | CASHIER | REFUND_REQUEST | Yes |
| GET | `refund-requests/mine` | CASHIER | REFUND_REQUEST | Yes |
| GET | `refund-requests` | MANAGER | REFUND_PROCESS + BILL_VIEW | Yes |
| PATCH | `refund-requests/:id/decision` | None | REFUND_APPROVE | No |
| POST | `refund-requests/:id/execute` | None | REFUND_EXECUTE | No |
| POST | `bills/:id/split` | CASHIER | BILL_CREATE | Yes |
| POST | `bills/:id/promotion` | CASHIER | BILL_CREATE | Yes |
| POST | `bills/:id/discount-requests` | CASHIER | BILL_CREATE | Yes |
| GET | `discount-requests` | MANAGER | BILL_VIEW + PROMOTION_MANAGE | Yes |
| PATCH | `bills/:id/discount-requests/:requestId/decision` | MANAGER | BILL_VIEW + PROMOTION_MANAGE | Yes |
| POST | `bills/:id/discount-requests/:requestId/apply` | CASHIER | BILL_CREATE | Yes |
| GET | `shifts` | MANAGER, CASHIER, CHEF, WAITER | SHIFT_VIEW | Yes |
| GET | `shift-assignments` | MANAGER, CASHIER, CHEF, WAITER | SHIFT_VIEW | Yes |
| POST | `shift-assignments` | MANAGER | SHIFT_MANAGE | Yes |
| POST | `shift-assignments/:id/check-in` | MANAGER, CASHIER, CHEF, WAITER | ATTENDANCE_SELF | Yes |
| POST | `shift-assignments/:id/check-out` | MANAGER, CASHIER, CHEF, WAITER | ATTENDANCE_SELF | Yes |
| GET | `attendance` | MANAGER | ATTENDANCE_VIEW | Yes |
| POST | `attendance/check-in` | MANAGER, CASHIER, CHEF, WAITER | ATTENDANCE_SELF | Yes |
| POST | `attendance/:id/check-out` | MANAGER, CASHIER, CHEF, WAITER | ATTENDANCE_SELF | Yes |
| PATCH | `attendance/:id/correction` | MANAGER | ATTENDANCE_CORRECT | Yes |
| GET | `admin/audit-logs` | ADMIN | ADMIN_USER_MANAGE | Yes |
| GET | `admin/users` | ADMIN | ADMIN_USER_MANAGE | Yes |
| GET | `admin/users/:id` | ADMIN | ADMIN_USER_MANAGE | Yes |
| PATCH | `admin/users/:id/active` | ADMIN | ADMIN_USER_MANAGE | Yes |
| PATCH | `admin/users/:id/role` | ADMIN | ROLE_MANAGE | Yes |
| GET | `admin/roles` | ADMIN | ROLE_MANAGE | Yes |
| GET | `admin/permissions` | ADMIN | PERMISSION_MANAGE | Yes |
| PATCH | `admin/roles/:id/permissions` | ADMIN | PERMISSION_MANAGE | No |

The five routes without a success comprise three unavailable financial mutations, customer cancellation and the system role editor. The editor was intentionally exercised with invalid input and unknown IDs only. Never use role edits to make acceptance tests pass.
