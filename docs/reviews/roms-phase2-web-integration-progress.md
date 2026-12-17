# Phase 2 web integration progress

[Read-only baseline](roms-phase2-web-integration-baseline.md) · [Phase 1 record](roms-phase1-final-execution-report.md)

Phase 1 remains incomplete. Five batches passed and four remain blocked.

- Batch 2 requires owner approval and deployment of the permission proposal. The stored 119 mappings remain unchanged. Eligibility alone cannot activate an absent grant.
- Batch 5 requires CUSTOMER RESERVATION_CANCEL_OWN and trusted deposit ownership. Payments still require a dining bill. A quoted deposit or reservation status cannot prove collection.
- Batch 7 requires MANAGER REFUND_APPROVE and PAYMENT_VERIFY_TRANSFER, CASHIER REFUND_EXECUTE, real bank evidence and a trustworthy reservation payment link. Approval cannot substitute for execution. No simulated status changes.
- Batch 9 requires separate authorization to replace persistent permissions. Permission lists remain read-only. No writes to role-permission mappings.

The owner confirmed use of the reference web UI and written scope where screens and diagrams are missing. An additional authorization covers isolated Phase 2 tagged fixtures and exact-ID cleanup only. The database runs on 127.0.0.1 port 55432. The browser visits the isolated Next workspace on loopback port 3000. Nest binds to loopback port 3001. Process-level URL settings keep the browser away from protected databases. Real Manager login and API actions are excluded.

The standard verification for each checkpoint runs the two TypeScript checks with `node node_modules/typescript/bin/tsc --noEmit --incremental false` from frontend and backend. Browser tests use a fresh Edge profile and the checked backend build, real JWTs, Prisma, pre-write verification and 33-table fingerprint comparison. Narrow viewport checks run at 390 px. Reference, Manager sources and existing client are read-only. Phase 1 evidence is historical.

## CUSTOMER — PARTIAL

Registration and login, menu and dish detail, customer recommendations, QR verification, cart, owner order and item tracking, provisional availability, bookings with optional cart pre-orders and server deposit status. Browser verified registration, reload, menu, QR entry, order ownership and reservation pricing against PostgreSQL. Routes include auth, catalog, customer/recommendations, customer/qr/resolve, customer/orders, orders and reservations. The reference shell, home, login and menu are adapted for Next.

Files in this checkpoint

- `frontend/app/role-api/[...path]/route.ts`
- `frontend/src/web/api.ts`
- `frontend/app/web/page.tsx`
- `frontend/app/web/roles.css`
- `frontend/src/web/Common.tsx`
- `frontend/src/web/LoginPage.tsx`
- `frontend/src/web/customer/HomePage.tsx`
- `frontend/src/web/customer/MenuPage.tsx`
- `frontend/src/web/customer/ClientLocaleContext.tsx`
- `frontend/src/web/Workspace.tsx`
- `frontend/src/web/customer/Customer.tsx`
- `frontend/src/web/customer/Reservations.tsx`
- `backend/test/phase2/browser.mjs`
- `backend/test/phase2/accept.mjs`
- `backend/test/phase2/scenarios.mjs`
- `backend/src/modules/catalog/catalog.controller.ts`
- `backend/src/modules/catalog/tests/public-menu-query.spec.ts`
- `frontend/public/web-images/default-dish.jpg`
- `frontend/public/web-images/header0.jfif`
- `frontend/public/web-images/header1.jpg`
- `frontend/public/web-images/header2.jpg`
- `frontend/public/web-images/header3.jpg`
- `frontend/public/web-images/header4.jpg`
- `frontend/public/web-images/header5.jpg`
- `frontend/public/web-images/header7.jpg`
- `frontend/public/web-images/img7.jpg`

Verification

- `pnpm exec vitest run --no-cache --configLoader runner src/auth src/modules/catalog src/modules/operations/tests/qr src/modules/workflows` exited 0. 8 passed (8) files. 121 passed (121) tests. Both frontend and backend TypeScript exited 0.
- `node test/phase2/accept.mjs roms-phase1-build-7c2Aks --web-fixtures c` exited 0. 41 checks, tag `p2-6eaaa48a-74b`, 29 fixture rows removed. Fingerprints restored true. Browser errors 0.
- Hash check against 240 existing files, 0 differences. Staff controller body unchanged. No Manager login or data mutations.
- First browser run caught public query validation failure (exit 1, 24 disposable rows cleaned). PublicMenuQueryDto fixes only the public endpoint. A second attempt matched the cart before the order response (exit 1, 27 cleaned). The test now waits for the order screen and verifies ownership in PostgreSQL. Initial frontend typecheck found two relative imports, corrected before the pass. Earlier 116 tests overlap the rerun.

Remaining limits. Batch 5 prevents own cancellation. Batches 5 and 7 prevent actual linked deposit payment and refund. No synthetic collection or takeaway.

## CHEF — PASS

Adapted the Chef sidebar and queue. Kitchen queue, priority and line status use `kitchen/queue` and `kitchen/order-items/:id/{priority,status}`. Service Menu uses the public list and the existing availability update. Inventory reports use `inventory/items/:id/unavailable`. Verified rejection with reason, priority, cooking, one stock movement, readiness, ingredient reporting and dish disable/restore.

Files in this checkpoint

- `frontend/src/web/chef/ChefSidebar.tsx`
- `frontend/src/web/chef/Chef.tsx`
- `frontend/src/web/Workspace.tsx`
- `backend/test/phase2/scenarios.mjs`

Verification

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/workflows src/modules/inventory src/modules/operations/tests/order-preparation` exited 0. 3 passed (3) files. 47 passed (47) tests. Both frontend and backend TypeScript exited 0.
- `node test/phase2/accept.mjs roms-phase1-build-7c2Aks --web-fixtures k` exited 0. 45 checks, tag `p2-3f2d79be-6fb`, 32 fixture rows removed. Fingerprints restored true. Browser errors 0.
- Hash check against 240 existing files, 0 differences. Staff controller body unchanged. No Manager login or data mutations.
- The initial frontend check found a potentially absent queue inside a callback. Added optional chaining and verified exit 0.

Remaining limits. The public catalog omits previously disabled dishes. A Chef can restore a dish just hidden during this visit. No analytics grant. The joint run below repeats previous flows.

## WAITER — PARTIAL

New waiter view in the restaurant web style. Assigned map and booking selector use `operations/tables`, `reservations/mine` and `operations/sessions`. Uses `shift-assignments` with check-in/out, session-scoped `orders`, ready-line `serve`, `payment-call` and versioned `tables/:id/status`. Verified public menu and Chef dashboard before Waiter, shift check-in and out, assigned and hidden unassigned tables, walk-in, dish order, real Chef preparation by API, whole-line service and a single payment call.

Files in this checkpoint

- `frontend/src/web/waiter/Waiter.tsx`
- `frontend/src/web/Workspace.tsx`
- `backend/test/phase2/scenarios.mjs`

Verification

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/operations src/modules/attendance` exited 0. 9 passed (9) files. 185 passed (185) tests. Both frontend and backend TypeScript exited 0.
- `node test/phase2/accept.mjs roms-phase1-build-7c2Aks --web-fixtures w` exited 0. 45 checks, tag `p2-2a4ec3ee-3cd`, 37 fixture rows removed. Fingerprints restored true. Browser errors 0.
- Hash check against 240 existing files, 0 differences. Staff controller body unchanged. No Manager login or data mutations.


Remaining limits. No approved table merge/split endpoint. Confirmed-reservation arrival and finishing cleaning have UI bindings but no positive browser case at this checkpoint. No staff assignment editor.

## CASHIER — PARTIAL

Adapted Bistro POS sidebar, table view, checkout columns and history. `operations/payment-calls`, `operations/tables`, `bills`, bill detail, `payments`, `split`, `promotion`, `discount-requests`, approved discount apply, `close`, `refund-requests` and `/mine`. Stable per-intent UUIDs retained on ambiguous cash or refund submissions. Public menu, Chef dashboard, Waiter table regression. Verified two payment calls, itemized receipt and print control, partial and final cash, visit closure, a single pending refund, two split children and a pending discount.

Files in this checkpoint

- `frontend/src/web/cashier/CashierSidebar.tsx`
- `frontend/src/web/cashier/billing.ts`
- `frontend/src/web/cashier/Checkout.tsx`
- `frontend/src/web/cashier/Cashier.tsx`
- `frontend/src/web/Workspace.tsx`
- `frontend/app/web/roles.css`
- `backend/test/phase2/accept.mjs`
- `backend/test/phase2/scenarios.mjs`

Verification

- `pnpm exec vitest run --no-cache --configLoader runner src/modules/finance` exited 0. 6 passed (6) files. 142 passed (142) tests. Both frontend and backend TypeScript exited 0.
- `node test/phase2/accept.mjs roms-phase1-build-7c2Aks --web-fixtures f` exited 0. 74 checks, tag `p2-22b047b7-0eb`, 68 fixture rows removed. Fingerprints restored true. Browser errors 0.
- Hash check against 240 existing files, 0 differences. Staff controller body unchanged. No Manager login or data mutations.


Remaining limits. Batch 7 approval, execution and transfer verification stay unavailable. No promotion fixture or Manager approval for live code/approved discount application. Print control verified here, physical printer excluded. No Cashier report or administration permissions.

## ADMIN — PARTIAL (Implemented Workflows PASS; Batch 9 Permission Replacement BLOCKED)

Continued the existing implementation in `frontend/src/web/admin/Admin.tsx`, `frontend/src/web/Workspace.tsx`, and the `/role-api/` relay (`frontend/app/role-api/[...path]/route.ts`) using supported backend APIs (`admin/users`, `admin/users/:id`, `admin/users/:id/active`, `admin/users/:id/role`, `admin/roles`, `admin/permissions`, `admin/audit-logs`, and `auth/me`). Verified zero simulated local writes, zero permission-grant mutations (`PATCH admin/roles/:id/permissions` remains omitted), and zero Manager-only operational/financial grants.

Fixes and additions in this checkpoint:

- Hardened Manager account non-exposure in `frontend/app/role-api/[...path]/route.ts`: `GET admin/users?roleId=<MANAGER>` and `GET admin/users/:id` for a `MANAGER` account return `403`, and unfiltered `GET admin/users` strips `MANAGER` rows and subtracts the `MANAGER` role count from `total`. Existing `PATCH admin/users/:id/(active|role)` Manager protections remain intact.
- Updated `frontend/src/web/admin/Admin.tsx`: filtered `MANAGER` out of the role filter `<select>` and rendered `UsersList` rows, keyed `<AccountDetail key={id}>` to reset pending role selection across modal openings, formatted optional `email`, and displayed signed-in Admin `role · email/phone` in the sidebar footer while preserving zero edit buttons inside `<main>` on `#permissions`.
- Fixed a post-logout `hashchange` race in `frontend/src/web/Workspace.tsx` (`signingOut` state) caught by live dev-mode browser verification, preventing `<Admin>` (or other role views) from remounting `nav[0]` (`UsersList`) and issuing `GET admin/users` (`401`) after `auth/logout` cleared cookies during redirect.
- Updated `backend/test/phase2/scenarios.mjs` (`if (test('a'))`) to assert that neither the role filter dropdown nor the user list exposes `MANAGER` accounts/options.

Files in this checkpoint:

- `frontend/app/role-api/[...path]/route.ts`
- `frontend/src/web/admin/Admin.tsx`
- `frontend/src/web/Workspace.tsx`
- `backend/test/phase2/scenarios.mjs`
- `docs/reviews/roms-phase2-web-integration-progress.md`
- `docs/reviews/roms-phase2-web-integration-final-report.md`

Verification:

- Pre-write DB & Prisma identity verification (`node test/phase1/runtime.mjs roms-phase1-build-z0GSfJ --isolated-fixtures --identity-only`) exited 0: container `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad` (`127.0.0.1:55432`), database `roms_phase2b_test_20261215_131643_38b348` (OID `16389`), user `roms_test_app_20261215_131643_38b348`, system identifier `7719519442926030882`, `12/12` migrations, `119/119` grants, `33` table fingerprints restored with `drift: []`.
- `node test/phase2/accept.mjs roms-phase1-build-z0GSfJ --web-fixtures a` (from `backend` against `next dev` on `127.0.0.1:3000`) exited 0: 52 checks passed (including `no Manager account or filter exposed`, `no Manager target`, activation/deactivation, role reassignment, `Permission catalog (50)`, `six read-only roles`, and `USER_ROLE_CHANGED` / `USER_ACTIVATED` / `USER_DEACTIVATED` audit logs), `issues: []` (0 browser/console/HTTP errors), tag `p2-860e302a-171`, 28 fixture rows removed by exact ID, `identityChecks: 67`, `drift: []`, `restored: true`.
- `node test/phase2/accept.mjs roms-phase1-build-z0GSfJ --web-fixtures all` (from `backend` against `next dev` on `127.0.0.1:3000`) exited 0: 191 checks passed across all 5 roles (`CUSTOMER`, `CHEF`, `WAITER`, `CASHIER`, `ADMIN`), `issues: []` (0 browser/console/HTTP errors), tag `p2-ee5c060a-b77`, 104 fixture rows removed by exact ID across 20 models, `identityChecks: 245`, `drift: []`, `restored: true`. Stopped container `c02c1d1d...` cleanly afterward.
- `node E:\DACN2\frontend\node_modules\typescript\bin\tsc --noEmit --incremental false -p E:\DACN2\frontend\tsconfig.json` and `node node_modules\next\dist\bin\next build --webpack` (from `frontend`) exited 0 after final `Workspace.tsx` edit.
- Previously passed after final backend source edits: `backend` `tsc --noEmit` (exit 0), `node test/phase1/build.mjs` (`roms-phase1-build-z0GSfJ`, exit 0, `378` files), `pnpm exec vitest run --no-cache --configLoader runner` (35 files, 579 tests passed).

Remaining limits. Batch 9 persistent permission replacement (`PATCH admin/roles/:id/permissions`) stays intentionally omitted/blocked pending separate owner authorization.

