# ROMS Read-Only Audit — Stage 3: Database and Seed

**Audit Date**: 2026-12-05  
**Scope**: Stage 3 only — Prisma configuration, migration history, seed script safety, live read-only inspection of PostgreSQL `roms_proj_db` (`localhost:5433`), Dish Profitability data readiness, and Revenue Analytics data readiness.  
**Execution Mode**: Strictly read-only database inspection (`BEGIN READ ONLY ... COMMIT`). No migrations, seeds, resets, or data writes were executed.

---

## 1. Executive Summary

- **Database Connection (`VERIFIED`)**: `backend/prisma7.config.ts` and `backend/.env` (`DATABASE_URL`) resolve to PostgreSQL database **`roms_proj_db`** on **`localhost:5433`** (`schema=public`), running **PostgreSQL 16.15** (Alpine x86_64) with **`33` public base tables** (32 application tables + `_prisma_migrations`).
- **Migration History (`VERIFIED`)**: All **3** migration directories in `backend/prisma/migrations/` match the **3** applied rows in `_prisma_migrations` (`finished_at` populated, `rolled_back_at IS NULL`, `applied_steps_count = 1`, no errors).
- **Schema vs. Migration Drift (`ISSUE FOUND`)**: Migration `20261118131352_add_restaurants_and_branches` created tables `restaurants` and `branches` (and `branch_id` columns on `tables` and `reservations`), which exist in `roms_proj_db` (0 rows each), **but** `backend/prisma/schema.prisma` omits those models and columns.
- **Database Provenance (`VERIFIED`)**: `roms_proj_db` contains **restored OPERLY seed/operational data** (`seed.ts` executed on `2026-11-24` and `2026-11-26`, plus 60-day `analytics-seed.ts` data spanning `2026-09-26` to `2026-11-24`), along with **51** `refresh_tokens` rows (latest `2026-12-05 08:28:48.73` UTC) from recent runtime authentication. **Zero** operational/shift/forecast records exist for `2026-12-05`, confirming the ROMS seed scripts have **not** been executed against `roms_proj_db`.
- **Dish Profitability Readiness (`VERIFIED`)**: All **11/11** `menu_items` are available, have recipe BOMs (`31` total `recipes` rows), and have **100% price coverage** across all **13** distinct recipe ingredients (`stock_receipt_details` + `stock_receipts`). Unit conversion consistency (`VERIFIED WITH LIMITATIONS`) cannot be algorithmically verified because `recipes` and `stock_receipt_details` do not store unit columns.
- **Revenue Analytics Readiness (`VERIFIED`)**: `orders` (`162`), `order_items` (`799`), `bills` (`157`), `payments` (`151`), and `refunds` (`5`) contain rich historical data spanning `2026-09-26` through `2026-11-24`, including **146** orders, **141** bills, **136** payments, and **5** refunds in **October–November 2026**. **No transactions exist after `2026-11-24`**, which affects relative "today" lookbacks (`ProfitabilityAnalysisScreen.tsx` horizon `0` and `1`).

---

## 2. Sanitized Database Connection Confirmation

| Item | Evidence | Value / Status |
|---|---|---|
| Prisma Config | `backend/prisma7.config.ts` ([L5-L13](file:///e:/DACN2/backend/prisma7.config.ts#L5-L13)) | `schema: "prisma/schema.prisma"`, `migrations.path: "prisma/migrations"`, `datasource.url: env("DATABASE_URL")` |
| Prisma Schema | `backend/prisma/schema.prisma` ([L1-L8](file:///e:/DACN2/backend/prisma/schema.prisma#L1-L8)) | `generator client` (`prisma-client`, output `../src/generated/prisma`), `datasource db` (`provider = "postgresql"`) |
| Env Variable Name | `backend/prisma7.config.ts` ([L12](file:///e:/DACN2/backend/prisma7.config.ts#L12)), `backend/src/prisma/prisma.service.ts` ([L16](file:///e:/DACN2/backend/src/prisma/prisma.service.ts#L16)) | `DATABASE_URL` |
| Sanitized Target | Parsed `URL(process.env.DATABASE_URL)` from `backend/.env` | Protocol: `postgresql:`, Host: `localhost`, Port: `5433`, Database: `roms_proj_db`, Schema: `public`, Credentials present: `true` (redacted) |
| Live DB Identity | `SELECT current_database(), version(), current_setting('TimeZone')` | Database: `roms_proj_db`; Engine: `PostgreSQL 16.15 on x86_64-pc-linux-musl, compiled by gcc (Alpine 15.2.0) 15.2.0, 64-bit`; Session TZ: `UTC` |

**Status**: `VERIFIED`

---

## 3. Migration Status

### 3.1 Migration Directories (`backend/prisma/migrations/`)
1. `20261117000000_init_operly_v2`
2. `20261118131352_add_restaurants_and_branches`
3. `20261124000000_phase4_operations_and_leave_requests`
- Lockfile (`migration_lock.toml` [L3](file:///e:/DACN2/backend/prisma/migrations/migration_lock.toml#L3)): `provider = "postgresql"`

### 3.2 Database `_prisma_migrations` Records

| `migration_name` | `started_at` | `finished_at` | `rolled_back_at` | `applied_steps_count` | `logs` | Status |
|---|---|---|---|---|---|---|
| `20261117000000_init_operly_v2` | `2026-11-18T12:38:31.375Z` | `2026-11-18T12:38:31.929Z` | `null` | `1` | `null` | `VERIFIED` |
| `20261118131352_add_restaurants_and_branches` | `2026-11-18T13:13:52.104Z` | `2026-11-18T13:13:52.159Z` | `null` | `1` | `null` | `VERIFIED` |
| `20261124000000_phase4_operations_and_leave_requests` | `2026-11-24T10:09:50.240Z` | `2026-11-24T10:09:50.340Z` | `null` | `1` | `null` | `VERIFIED` |

- All 3 migrations are applied cleanly with 0 failed, rolled-back, or pending migrations.
- **Schema Drift (`ISSUE FOUND`)**: `20261118131352_add_restaurants_and_branches/migration.sql` ([L1-L44](file:///e:/DACN2/backend/prisma/migrations/20261118131352_add_restaurants_and_branches/migration.sql#L1-L44)) created `"restaurants"`, `"branches"`, `"tables"."branch_id"`, and `"reservations"."branch_id"`, which exist in `roms_proj_db`, but `backend/prisma/schema.prisma` ([L249-L323](file:///e:/DACN2/backend/prisma/schema.prisma#L249-L323)) does not declare `Restaurant`, `Branch`, or `branchId`. Running `prisma migrate dev` or `prisma db push` in the future would detect schema drift.

---

## 4. Seed Script Safety Assessment

### 4.1 Configured Seed Commands & Entry Points
| Command / Config | Source | Target Script | Execution Mode |
|---|---|---|---|
| `prisma7.config.ts` `migrations.seed` | [prisma7.config.ts:L9](file:///e:/DACN2/backend/prisma7.config.ts#L9) | `node --env-file=.env dist/prisma/seed.js` | Compiled JS (`dist/prisma/seed.js` verified present) |
| `npm/pnpm run seed` | [package.json:L16](file:///e:/DACN2/backend/package.json#L16) → [prisma/seed.js:L5](file:///e:/DACN2/backend/prisma/seed.js#L5) | `prisma/seed.js` → `../dist/prisma/seed.js` | Compiled JS |
| `npm/pnpm run seed:analytics` | [package.json:L17](file:///e:/DACN2/backend/package.json#L17) | `node --env-file=.env dist/prisma/analytics-seed.js` | Compiled JS (`dist/prisma/analytics-seed.js` verified present) |
| `npm/pnpm run seed:admin` | [package.json:L18](file:///e:/DACN2/backend/package.json#L18) | `tsx --env-file=.env prisma/seed-admin.ts` | Direct TypeScript via `tsx` |

### 4.2 Behavior & Safety Analysis (Confirmed from Source Code)
1. **`backend/src/prisma/seed.ts`** ([L44-L1233](file:///e:/DACN2/backend/src/prisma/seed.ts#L44-L1233)):
   - **Destructive operations**: **None** (`0` `delete`, `deleteMany`, or `TRUNCATE` calls).
   - **Tables populated**: `roles`, `permissions`, `role_permissions`, `users`, `tables`, `categories`, `menu_items`, `inventory_items`, `recipes`, `stock_receipts`, `stock_receipt_details`, `stock_movements`, `promotions`, `shifts`, `shift_assignments`, `attendances`, `leave_requests`, `reservations`, `dining_sessions`, `orders`, `order_items`, `bills`, `payments`, `dish_profitability`, `ai_forecasts`, `ai_recommendations`, `ai_anomalies`.
   - **Password preservation**: `prisma.user.upsert({ where: { phone }, update: { email, fullName, roleId, isActive }, create: { ..., passwordHash } })` ([L206-L222](file:///e:/DACN2/backend/src/prisma/seed.ts#L206-L222)). Does **not** overwrite `passwordHash` on existing users matched by `phone`, **but** overwrites `email`, `fullName`, `roleId`, and `isActive` (and would fail on unique `email` if another phone owns that email).
   - **Overwrites on existing catalog/setup rows**: Uses `update` on matched `categories`, `menu_items` (resets `price`, `costPrice`, `isAvailable`), `inventory_items` (updates `unit`, `minAlertThreshold`; preserves `currentStock`), `recipes`, `promotions`, `shifts`, `tables`.
   - **Duplicate creation risks on re-run (`ISSUE FOUND`)**:
     - `shiftAssignment` & `attendance` ([L851-L896](file:///e:/DACN2/backend/src/prisma/seed.ts#L851-L896)) use `todayDateOnly` (`new Date()`), creating **3 new shift assignments and attendance rows** for every new calendar date on which `seed.ts` is executed.
     - `aiForecast` ([L1171-L1184](file:///e:/DACN2/backend/src/prisma/seed.ts#L1171-L1184)) uses `tomorrow` (`Date.now() + 86400 * 1000`), creating **1 new forecast row** on each new day `seed.ts` runs.
     - `REC-202611-002` validation ([L680-L741](file:///e:/DACN2/backend/src/prisma/seed.ts#L680-L741)) throws an Error and aborts if that benchmark receipt was modified.
2. **`backend/src/prisma/analytics-seed.ts`** ([L573-L1182](file:///e:/DACN2/backend/src/prisma/analytics-seed.ts#L573-L1182)):
   - **Destructive operations**: **None** (`0` `delete`, `deleteMany`, `update`, or `TRUNCATE`).
   - **Idempotency**: Deterministic RFC 4122 UUIDv5 keys (`SESS-ANL-*`, `ORD-ANL-*`, `BILL-ANL-*`, `TXN-ANL-*`, `REF-ANL-*`) inside per-day `$transaction()`, verifying exact attribute parity on existing records and aborting on any mismatch. Safe to re-run against matching data; does not alter non-`-ANL-` operational records.
3. **`backend/prisma/seed-admin.ts`** ([L15-L118](file:///e:/DACN2/backend/prisma/seed-admin.ts#L15-L118)):
   - Requires `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_FULL_NAME` env vars; skips completely if `email` already exists ([L39-L49](file:///e:/DACN2/backend/prisma/seed-admin.ts#L39-L49)). Safe.

### 4.3 Database Provenance & Seed Execution Evidence (`VERIFIED`)
| Evidence Query | Observed Database State | Conclusion |
|---|---|---|
| `users` (`email`, `role`, `created_at`) | 7 users (`admin@operly.com`, `manager@operly.com`, `cashier@operly.com`, `chef@operly.com`, `waiter@operly.com`, `customer@example.com`, `customer2@operly.com`), all `created_at` on `2026-11-24T03:47:11Z` (UTC) | Restored from OPERLY `seed.ts` execution on `2026-11-24` |
| `shift_assignments` (`assigned_date`) | `2026-11-24` (3 rows), `2026-11-26` (3 rows); **0 rows** for `2026-12-05` | `seed.ts` ran twice in OPERLY (`2026-11-24` and `2026-11-26`) prior to backup; **never** run on `2026-12-05` |
| `ai_forecasts` (`target_date`, `generated_at`) | `2026-11-25` (`generated_at: 2026-11-24 10:47:11.726`), `2026-11-27` (`generated_at: 2026-11-26 15:08:01.856`) | Confirms OPERLY `seed.ts` runs on `2026-11-24` & `2026-11-26`; **no** ROMS seed run |
| `dining_sessions` / `orders` / `bills` / `payments` code prefixes | `160` `*-ANL-*` sessions/orders (`156` bills, `150` payments) + `2` `*-20261124-*` sessions/orders (`1` bill, `1` payment); `0` `OTHER` rows | Exact output of OPERLY `analytics-seed.ts` (160) + `seed.ts` (2) |
| `refresh_tokens` | `51` rows; latest `created_at = 2026-12-05 08:28:48.73` | Post-restore runtime logins against `roms_proj_db` (Stage 4 context) |

- **Can provenance distinguish seed vs. restored vs. manual records?** `VERIFIED`: In `roms_proj_db`, **100%** of domain/analytics records match the deterministic OPERLY `seed.ts` + `analytics-seed.ts` fingerprints (`*-ANL-*`, `*-20261124-*`, `REC-202611-001/002`, `@operly.com` emails, `2026-11-24`/`2026-11-26` timestamps), with **0** manually created operational records and **0** ROMS-executed seed records. The only post-restore rows are `51` `refresh_tokens`.

---

## 5. Actual Database Table Counts (`roms_proj_db`)

Total public base tables in `information_schema.tables`: **`33`** (`VERIFIED`).

| Table | Row Count | Status |
|---|---|---|
| `users` | `7` | `VERIFIED` |
| `roles` | `6` | `VERIFIED` |
| `permissions` | `31` | `VERIFIED` |
| `role_permissions` | `87` | `VERIFIED` |
| `restaurants` | `0` | `VERIFIED` |
| `branches` | `0` | `VERIFIED` |
| `tables` | `10` | `VERIFIED` |
| `categories` | `6` | `VERIFIED` |
| `menu_items` | `11` | `VERIFIED` |
| `inventory_items` | `14` | `VERIFIED` |
| `recipes` | `31` | `VERIFIED` |
| `stock_receipts` | `2` | `VERIFIED` |
| `stock_receipt_details` | `14` | `VERIFIED` |
| `orders` | `162` | `VERIFIED` |
| `order_items` | `799` | `VERIFIED` |
| `bills` | `157` | `VERIFIED` |
| `payments` | `151` | `VERIFIED` |
| `refunds` | `5` | `VERIFIED` |
| `dish_profitability` | `1` | `VERIFIED` |

*(Additional tables present in `public`: `dining_sessions` = 162, `promotions` = 3, `stock_movements` = 2, `ai_forecasts` = 2, `ai_recommendations` = 1, `ai_anomalies` = 1, `_prisma_migrations` = 3, plus `refresh_tokens` = 51, `audit_logs` = 0, `shifts`, `shift_assignments`, `attendances`, `leave_requests`, `reservations`.)*

---

## 6. Dish Profitability Data Readiness

Read-only SQL verification mirroring `DishProfitabilityService`'s LPP (`DISTINCT ON (inventory_item_id) ... ORDER BY sr.created_at DESC, srd.id DESC`) and BOM joins:

| Metric | Observed Value | Status |
|---|---|---|
| Total `menu_items` | `11` | `VERIFIED` |
| Available (`is_available = true`) / Unavailable (`false`) | `11` available / `0` unavailable | `VERIFIED` |
| Menu items with $\ge 1$ `recipes` row | `11` | `VERIFIED` |
| Menu items without `recipes` (`MISSING_BOM`) | `0` | `VERIFIED` |
| Total `recipes` rows | `31` | `VERIFIED` |
| Distinct `inventory_item_id` referenced by `recipes` | `13` (14th item `Truffle Finishing Oil` is unlinked to recipes, has receipt price) | `VERIFIED` |
| Recipe ingredients with $\ge 1$ `stock_receipt_details` row | `13` | `VERIFIED` |
| Recipe ingredients without any purchase-price record | `0` | `VERIFIED` |
| Menu items with full price coverage (`COMPLETE`) | `11` | `VERIFIED` |
| Menu items with partial price coverage (`PARTIAL_PRICING`) | `0` | `VERIFIED` |
| Menu items with no price coverage (`MISSING_LPP`) | `0` | `VERIFIED` |
| `inventory_items.unit` distribution | `kg` (9), `liter` (2), `bottle` (1), `can` (1), `piece` (1) | `VERIFIED WITH LIMITATIONS` |

- **Limitation**: `recipes` and `stock_receipt_details` contain no unit columns; unit compatibility between `recipes.quantity_required` and `stock_receipt_details.unit_price` relies entirely on operational consistency with `inventory_items.unit` and cannot be formally proven by schema constraints.

---

## 7. Revenue Analytics Data Readiness

### 7.1 Timestamp Ranges & Oct–Nov 2026 Volume (Raw PostgreSQL `TIMESTAMP WITHOUT TIME ZONE` Text)
| Table | Total | Earliest `created_at` | Latest `created_at` | Oct 2026 | Nov 2026 | Oct–Nov 2026 Total |
|---|---|---|---|---|---|---|
| `orders` | `162` | `2026-09-26 12:10:00` | `2026-11-24 12:45:00` | `90` | `56` | `146` |
| `order_items` | `799` | `2026-09-26 12:10:00` | `2026-11-24 12:45:00` | `439` | `284` | `723` |
| `bills` | `157` | `2026-09-26 13:40:00` | `2026-11-24 14:15:00` | `88` | `53` | `141` |
| `payments` | `151` | `2026-09-26 13:40:00` | `2026-11-24 10:47:11.688` | `87` | `49` | `136` |
| `refunds` | `5` | `2026-10-07 13:55:00` | `2026-11-16 14:40:00` | `3` | `2` | `5` |

### 7.2 Status & Payment Method Breakdowns (`VERIFIED`)
- **`orders.status`**: `COMPLETED` (`154`), `SERVED` (`3`), `CANCELLED` (`4`), `IN_PROGRESS` (`1`).
- **`order_items.item_status`**: `SERVED` (`791`), `REJECTED` (`6`), `PENDING` (`1`), `COOKING` (`1`).
- **`bills.status`**: `PAID` (`146`), `PARTIALLY_PAID` (`5`), `UNPAID` (`3`), `VOIDED` (`3`).
- **`payments.status`**: `SUCCESS` (`149`), `REFUNDED` (`2`).
- **`payments.payment_method × status`**:
  - `CASH`: `SUCCESS` (`52`), `REFUNDED` (`1`)
  - `BANK_TRANSFER`: `SUCCESS` (`51`), `REFUNDED` (`1`)
  - `VNPAY`: `SUCCESS` (`27`)
  - `MOMO`: `SUCCESS` (`19`)

### 7.3 Timezone Distribution Analysis (`VERIFIED` + `ISSUE FOUND`)
- **Column types**: `orders.created_at`, `order_items.created_at`, `bills.created_at`, `payments.created_at`, `refunds.created_at`, and `stock_receipts.created_at` are all `timestamp without time zone` (`TIMESTAMP(3)`).
- **Observed hour distribution**:
  - `orders`: hours `10` (2), `11` (1), `12` (59), `13` (3), `18` (7), `19` (76), `20` (14).
  - `bills`: hours `10` (1), `13` (39), `14` (22), `20` (66), `21` (17), `22` (12).
- **Interpretation**: The 160 `*-ANL-*` records store **Asia/Ho_Chi_Minh local lunch/dinner hours** (`12:00–22:15`) literally into `timestamp without time zone`, matching `date-range.util.ts` ([L48-L51](file:///e:/DACN2/backend/src/modules/analytics/utils/date-range.util.ts#L48-L51)). **However**, runtime records inserted with PostgreSQL `DEFAULT CURRENT_TIMESTAMP` / `new Date()` in a `TimeZone = 'UTC'` container (verified by `refresh_tokens.created_at = 2026-12-05 08:28:48.73` when local time was `15:28` UTC+7) store **UTC** rather than UTC+7 local time!

---

## 8. Data Quality Issues and Risks

1. **`ISSUE FOUND` — Mixed Timestamp Convention (`UTC` vs. Local `UTC+7` in `timestamp without time zone`)**:
   - Restored `*-ANL-*` rows encode Vietnam local time in `timestamp without time zone`, whereas PostgreSQL `TimeZone = 'UTC'` + Prisma `DEFAULT CURRENT_TIMESTAMP` writes UTC for live rows (proven by `refresh_tokens` `08:28` at `15:28` local time, and `ORD-20261124-001` at `10:47:11`). Any future live transaction created between `00:00` and `06:59` UTC+7 will be stored with the *previous* UTC date and misbucketed by `date-range.util.ts`.
2. **`ISSUE FOUND` — Historical Window Ends `2026-11-24`**:
   - All orders/bills/payments end on `2026-11-24`. On `2026-12-05`, `RevenueAnalyticsScreen.tsx` (default `2026-10-01..2026-10-31`) sees rich data, whereas `ProfitabilityAnalysisScreen.tsx` with `horizon=0` (`2026-12-05`) or `horizon=1` (`2026-11-29..2026-12-05`) will see **0 served orders** (`horizon=2` overlaps `2026-11-06..2026-11-24`).
3. **`ISSUE FOUND` — `schema.prisma` Drift vs. Migration `20261118131352`**:
   - `restaurants` and `branches` tables exist in `roms_proj_db` (0 rows) but are absent from `backend/prisma/schema.prisma`.
4. **`ISSUE FOUND` — Re-running `seed.ts` Mutates Non-Idempotent Dates**:
   - Executing `seed.ts` against `roms_proj_db` would add `shift_assignments`, `attendances`, and `ai_forecasts` for the current execution date and overwrite existing `menu_items` prices/availability and `inventory_items` thresholds.
5. **`VERIFIED WITH LIMITATIONS` — `node-postgres` Display Conversion Note**:
   - Because the Node host runs in `UTC+7` while `roms_proj_db` columns are `timestamp without time zone`, raw `pg` JS `Date` conversion shifts stored timestamps by `-7h` when serialized with `.toISOString()`. Always compare raw `::text` or Prisma UTC boundaries when auditing timestamps.

---

## 9. Verified vs. Unverified Findings

- **Verified**: Connection target (`localhost:5433/roms_proj_db`), PostgreSQL `16.15`, 33 base tables, 3/3 migrations applied, seed scripts' non-destructive write behavior & execution provenance (`2026-11-24` & `2026-11-26`), all 19 table row counts, 11/11 dish BOM + LPP readiness, and Oct–Nov 2026 transaction distributions.
- **Verified with Limitations**: Unit consistency between `recipes` and `stock_receipt_details` (implicit via `inventory_items.unit`; no unit conversion metadata exists).
- **Not Verified in Stage 3** (reserved for Stages 4 & 5): Live HTTP responses from `localhost:3001` (`/api/v1/health`, `/api/v1/analytics/revenue/*`, `/api/v1/analytics/dish-profitability`) and live UI verification on `localhost:3000`.

---

## 10. Explicit Final Safety Confirmation

- **Database writes**: **None** — all PostgreSQL inspection queries ran inside `BEGIN READ ONLY ... COMMIT` with `SELECT` statements only (`0` `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, migration, restore, or seed commands executed).
- **Files modified**: Only created this Stage 3 report at [roms-stage-3-database-seed-audit.md](file:///e:/DACN2/backend/docs/roms-stage-3-database-seed-audit.md) as explicitly instructed; no source, schema, migration, `.env`, or configuration files were modified.
- **Dependencies**: **None** installed, upgraded, or removed.
- **Git operations**: **None** executed.
