# ROMS Read-Only Audit — Stage 4: Live API Verification

**Audit Date**: 2026-12-05 (~16:02 UTC+7 / `2026-12-05T09:02:37Z`)  
**Scope**: Stage 4 only — Live HTTP runtime verification against `http://localhost:3001` (backend) and `http://localhost:3000` (frontend), authentication guard checks, GET endpoint verification, and cross-check against reference screenshot metrics.  
**Execution Mode**: Strictly read-only HTTP `GET` probing. No `POST`/`PUT`/`PATCH`/`DELETE` requests, no login/refresh/logout calls, no token generation or bypass attempts, no database writes, and no browser/UI modifications.

---

## 1. Executive Summary

- **Runtime Availability (`VERIFIED`)**: Both the NestJS backend (`http://localhost:3001/api/v1/health` → **HTTP 200**) and Next.js frontend (`http://localhost:3000` → **HTTP 200**) are live and reachable. Swagger OpenAPI metadata (`GET /api/docs-json` → **HTTP 200**) confirms all expected Revenue Analytics, Dish Profitability, Auth, and Health routes are registered.
- **Unauthenticated Guard Enforcement (`VERIFIED`)**: Unauthenticated `GET` requests to all protected Revenue Analytics, Dish Profitability, and `/api/v1/auth/me` endpoints return **HTTP 401 Unauthorized** (`{"message":"Unauthorized","statusCode":401}`), confirming `JwtAuthGuard` runs prior to controller/DTO validation.
- **Authenticated Endpoint Verification (`NOT EXECUTED` — `AUTHENTICATED TEST NOT EXECUTED`)**: Per Stage 4 strict safety rules (*"Do NOT call login, refresh, logout... Do NOT attempt to bypass authentication... If an authenticated session is unavailable, report AUTHENTICATED TEST NOT EXECUTED"*), no browser DevTools session or pre-existing Bearer token was accessible in this environment, so authenticated `GET` calls (`200 OK` DTO payloads, `403` role checks, and `400` DTO validation checks) were **not executed**.
- **Browser Runtime Inspection (`NOT VERIFIED`)**: Browser network/console inspection on `http://localhost:3000` was unavailable in this environment (`NOT VERIFIED`).

---

## 2. Runtime Health Verification

| Target URL | Method | HTTP Status | Content-Type | Sanitized Response Summary | Timestamp (UTC) | Status |
|---|---|---|---|---|---|---|
| `http://localhost:3001/api/v1/health` | `GET` | `200` | `application/json; charset=utf-8` | `{"status":"ok","service":"roms-backend","timestamp":"2026-12-05T09:02:37.369Z"}` | `2026-12-05T09:02:37Z` | `VERIFIED` |
| `http://localhost:3001/api/docs-json` | `GET` | `200` | `application/json` | OpenAPI JSON listing `/api/v1/health`, `/api/v1/auth/{login,refresh,logout,me}`, `/api/v1/analytics/revenue/{foundation-check,overview,trends,sales-breakdown}`, `/api/v1/analytics/dish-profitability`, and legacy `/api/v1/analytics/*` routes | `2026-12-05T09:03:05Z` | `VERIFIED` |
| `http://localhost:3000` | `GET` | `200` | `text/html; charset=utf-8` | Next.js HTML document (`74,811` bytes) | `2026-12-05T09:02:37Z` | `VERIFIED` |

*(Note: Initial probes inside the restricted sandbox returned `ETIMEDOUT` on loopback `localhost`; retrying outside the sandbox confirmed both services are running.)*

---

## 3. Authentication and Authorization Results

### 3.1 Unauthenticated Requests (No `Authorization` Header)

| Endpoint | Method | HTTP Status | Response Body | Status |
|---|---|---|---|---|
| `/api/v1/analytics/revenue/foundation-check?startDate=2026-10-01&endDate=2026-10-31&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/analytics/revenue/overview?startDate=2026-10-01&endDate=2026-10-31&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/analytics/revenue/trends?startDate=2026-10-01&endDate=2026-10-31&interval=day&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/analytics/revenue/sales-breakdown?startDate=2026-10-01&endDate=2026-10-31&limit=100&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/analytics/dish-profitability?startDate=2026-10-01&endDate=2026-10-31&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/analytics/dish-profitability?startDate=2026-12-05&endDate=2026-12-05&timezone=Asia/Ho_Chi_Minh` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |
| `/api/v1/auth/me` | `GET` | `401` | `{"message":"Unauthorized","statusCode":401}` | `VERIFIED` |

### 3.2 Authenticated ADMIN Session & Role Checks

- **Status**: **`NOT EXECUTED`** (`AUTHENTICATED TEST NOT EXECUTED`)
- **Reason**: This agent environment does not have access to the user's authenticated browser session (`localStorage` key `roms_access_token` in [client.ts:L5-L44](file:///e:/DACN2/frontend/src/api/client.ts#L5-L44)), and Stage 4 rules prohibit calling `POST /api/v1/auth/login`, reading/forging JWT secrets, inspecting browser storage/profiles, or bypassing authentication.

---

## 4. Revenue Analytics Endpoint Results (`2026-10-01` to `2026-10-31`, `Asia/Ho_Chi_Minh`)

| Endpoint | Unauthenticated Probe | Authenticated Probe | Status |
|---|---|---|---|
| `GET /api/v1/analytics/revenue/overview` | `401 Unauthorized` | `AUTHENTICATED TEST NOT EXECUTED` | `NOT EXECUTED` (auth required) |
| `GET /api/v1/analytics/revenue/trends` | `401 Unauthorized` | `AUTHENTICATED TEST NOT EXECUTED` | `NOT EXECUTED` (auth required) |
| `GET /api/v1/analytics/revenue/sales-breakdown` | `401 Unauthorized` | `AUTHENTICATED TEST NOT EXECUTED` | `NOT EXECUTED` (auth required) |

- Live JSON DTO structures, October 2026 totals (`invoiced`, `collected`, `operations`, `comparison`), daily/weekly buckets, and `paymentMethods` breakdowns could **not** be verified over HTTP without an authorized session.

---

## 5. Dish Profitability Endpoint Results

| Query Window | Endpoint | Unauthenticated Probe | Authenticated Probe | Status |
|---|---|---|---|---|
| **A. Historical**: `2026-10-01` to `2026-10-31` (`Asia/Ho_Chi_Minh`) | `GET /api/v1/analytics/dish-profitability` | `401 Unauthorized` | `AUTHENTICATED TEST NOT EXECUTED` | `NOT EXECUTED` (auth required) |
| **B. Screenshot**: `2026-12-05` to `2026-12-05` (`Asia/Ho_Chi_Minh`) | `GET /api/v1/analytics/dish-profitability` | `401 Unauthorized` | `AUTHENTICATED TEST NOT EXECUTED` | `NOT EXECUTED` (auth required) |

---

## 6. Date, Timezone, and Validation Results

| Test Case | Endpoint & Params | Observed HTTP Status | Finding | Status |
|---|---|---|---|---|
| Missing date parameters (`startDate`, `endDate` omitted) | `GET /api/v1/analytics/revenue/overview` (unauthenticated) | `401` (`{"message":"Unauthorized","statusCode":401}`) | `JwtAuthGuard` executes before `ValidationPipe`, so missing query params return `401` rather than `400` when unauthenticated. | `VERIFIED` |
| Invalid date format (authenticated) | — | — | Requires valid Bearer JWT to reach `ValidationPipe` / `parseDateRange()`. | `NOT EXECUTED` |
| Unsupported timezone (authenticated) | — | — | Requires valid Bearer JWT to reach `ValidationPipe` / `parseDateRange()`. | `NOT EXECUTED` |
| Inverted date range (authenticated) | — | — | Requires valid Bearer JWT to reach `ValidationPipe` / `parseDateRange()`. | `NOT EXECUTED` |
| Span > 366 days (authenticated) | — | — | Requires valid Bearer JWT to reach `parseDateRange()`. | `NOT EXECUTED` |

---

## 7. Frontend Runtime Integration Results

- **HTTP Serving (`VERIFIED`)**: `GET http://localhost:3000` returns HTTP `200` (`text/html; charset=utf-8`).
- **Live Browser Session Inspection (`NOT VERIFIED`)**: No browser automation, DOM inspector, or Chrome DevTools network/console capture tool is available in this environment, and modifying browser state is prohibited. Consequently, live XHR/fetch requests from `RevenueAnalyticsScreen` and `ProfitabilityAnalysisScreen`, rendered UI DOM values, and browser console errors could **not** be inspected at runtime.

---

## 8. Screenshot Cross-Check (Prompt Reference Figures vs. Observed Evidence)

*(Note: No image attachments were included in the Stage 4 prompt; cross-check is against the textual reference values stated in Stage 4 Section 7 and prior Stages 1–3 findings. Per Stage 4 rules, screenshot reference figures are **not** reported as live HTTP values.)*

| Feature & Reference Figure (Prompt Section 7) | Live HTTP Verification | Consistency Assessment with Stages 1–3 | Classification |
|---|---|---|---|
| **Revenue Analytics (Oct 1–31, 2026)**: Total Revenue `~₫44.6M` | `NOT EXECUTED` | Consistent with Stage 1 finding that `RevenueAnalyticsScreen.tsx` renders `overview.collected.netCollectedRevenue` ([L168](file:///e:/DACN2/frontend/src/screens/ai/RevenueAnalyticsScreen.tsx#L168)) formatted as `₫(amount/1e6).toFixed(1)M` ([L35](file:///e:/DACN2/frontend/src/screens/ai/RevenueAnalyticsScreen.tsx#L35)): `44,587,000 / 1e6 = 44.587` → `₫44.6M` (matches after rounding if live API returns `44,587,000`). Note expected definition difference vs. `invoicedNetSales` (`45.7M`) and `realizedGrossSales` (`47.1M`). | `NOT VERIFIED` via live HTTP (Definition/Rounding consistent with Stages 1–3) |
| **Revenue Analytics (Oct 1–31, 2026)**: Highest Revenue Dish `~₫12.7M`, Lowest Revenue Dish `~₫0.4M` | `NOT EXECUTED` | `RevenueAnalyticsScreen.tsx` sorts `breakdown.dishSales.topSellers` by `grossRevenue` descending ([L134-L167](file:///e:/DACN2/frontend/src/screens/ai/RevenueAnalyticsScreen.tsx#L134-L167)). Exact dish totals were not queried from live HTTP in Stage 4. | `NOT VERIFIED` |
| **Profitability Analysis (Dec 5, 2026)**: `11` costed dishes, `0` revenue / COGS / gross profit, theoretical margins displayed | `NOT EXECUTED` | Consistent with Stage 2 (`horizon=0` queries `2026-12-05..2026-12-05`; unsold `COMPLETE` dishes compute theoretical unit margin at [dish-profitability.service.ts:L184-L193](file:///e:/DACN2/backend/src/modules/analytics/dish-profitability.service.ts#L184-L193)) and Stage 3 (`11/11` `menu_items` fully BOM/LPP-costed; `0` orders after `2026-11-24`). | `NOT VERIFIED` via live HTTP (Consistent with Stages 2–3) |

---

## 9. API Errors and Discrepancies

- **No runtime `5xx` or unexpected `4xx` errors observed** on the reachable public (`/api/v1/health`, `/api/docs-json`) or unauthenticated endpoints (all guarded routes cleanly returned `401 Unauthorized`).
- **Limitation / Gap**: Authenticated behavior (`200`, `400`, `403`) and browser network/console state remain unverified in Stage 4 due to the read-only prohibition against obtaining/creating a session token and lack of browser DevTools access.

---

## 10. Verified vs. Unverified Findings

### Confirmed from Live Runtime HTTP Probes (`VERIFIED`)
1. Backend (`http://localhost:3001/api/v1/health`) and Swagger (`/api/docs-json`) are live and return `200 OK`.
2. Frontend (`http://localhost:3000`) is live and returns `200 OK` HTML.
3. All Revenue Analytics routes (`/foundation-check`, `/overview`, `/trends`, `/sales-breakdown`), Dish Profitability (`/dish-profitability`), and `/auth/me` enforce authentication and return `401 Unauthorized` when called without a Bearer token, before `ValidationPipe` runs.

### Not Executed / Not Verified in Stage 4
1. **`NOT EXECUTED`** (`AUTHENTICATED TEST NOT EXECUTED`): All authenticated `GET` tests for `/api/v1/analytics/revenue/{overview,trends,sales-breakdown}` (`2026-10-01..2026-10-31`), `/api/v1/analytics/dish-profitability` (`2026-10-01..2026-10-31` and `2026-12-05..2026-12-05`), and `400` DTO validation cases.
2. **`NOT VERIFIED`**: Live browser session network trace, UI rendering values, and console output on `http://localhost:3000`.

---

## 11. Explicit Final Safety Confirmation

- **Files modified**: Only created this Stage 4 report at [roms-stage-4-live-api-audit.md](file:///e:/DACN2/backend/docs/roms-stage-4-live-api-audit.md); no application source, schema, migration, `.env`, or configuration files were modified.
- **HTTP requests**: Only read-only `GET` requests were executed; zero `POST`, `PUT`, `PATCH`, `DELETE`, login, refresh, or logout requests were sent.
- **Database**: Zero writes, seeds, migrations, or resets executed.
- **Dependencies & Git**: Zero dependencies installed/upgraded/removed and zero Git operations executed.
- **Secrets**: Zero credentials, tokens, password hashes, or `.env` values printed or included.
