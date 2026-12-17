# ROMS Phase 1 permission migration review

**Review only · ready for owner review, not deployed.** The four requested grants alone would give 123 rows. The aligned target has **84** because it also removes 39 obsolete rows. Approval must cover both effects. No changes to the 50 permission definitions, existing migrations, role identities or users. This package contains no deposit storage changes.

[Exact SQL proposal](20261218140000_phase1_role_permissions.sql) · 7931 bytes, UTF-8, LF. SHA-256 of the exact file is `4fb6b7f8e77c478074771952331dd5d3445a61c0da3f67bf2eda3c1276331366`. The file is intentionally outside Prisma discovery. Suggested future name is `20261218140000_phase1_role_permissions`. Copy byte-for-byte only under separate approval and recheck the digest. The current migration tree still has 12 entries.

## Verified scope

Read-only, repeatable-read PostgreSQL 16.15 snapshot on `127.0.0.1:55432`, database `roms_phase2b_test_20261215_131643_38b348`, OID 16389, role `roms_test_app_20261215_131643_38b348`, system 7719519442926030882. Docker container `roms_phase2b_pg16_20261215_131643_38b348`, ID `c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad`, volume `roms_phase2b_data_20261215_131643_38b348`. Verified all 12 local migration hashes against finished, unrolled history including Issue A at `bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc`. The one-active-waiter index remains present. No historical SQL was run.

The persisted matrix below comes from the actual database. The effective column intersects stored grants with the current permission policy, before route-specific guards. The proposed matrix was independently reconstructed from the owner decisions, evaluated using the current TypeScript seed mapping function without calling the seed and cross-checked with a SELECT-only projection of the SQL's joins and conditions. All 300 role/code cells matched for each matrix. The projection used EXCEPT ALL and UNION ALL to preserve possible duplicates. Neither the migration nor its mutation statements were submitted for execution.

| Role | Stored | Effective | Removed | Added | Target |
|---|---:|---:|---:|---:|---:|
| ADMIN | 40 | 3 | 37 | 0 | 3 |
| MANAGER | 36 | 34 | 2 | 2 | 36 |
| CASHIER | 13 | 13 | 0 | 1 | 14 |
| WAITER | 13 | 13 | 0 | 0 | 13 |
| CHEF | 11 | 11 | 0 | 0 | 11 |
| CUSTOMER | 6 | 6 | 0 | 1 | 7 |
| **Total** | 119 | 80 | 39 | 4 | 84 |

## Exact additions

| Role | Grant | Enabled operation after approval and deployment |
|---|---|---|
| MANAGER | REFUND_APPROVE | PATCH refund-requests/:id/decision. Distinct requester and reviewer. |
| MANAGER | PAYMENT_VERIFY_TRANSFER | PATCH payments/:id/transfer-verification. Requires independent official bank evidence. |
| CASHIER | REFUND_EXECUTE | POST refund-requests/:id/execute. Requires a recorded MANAGER approval and reference. |
| CUSTOMER | RESERVATION_CANCEL_OWN | PATCH reservations/:id/cancel. Owner, lifecycle and five-hour checks still apply. |

All paths use /api/v1. No ADMIN restaurant-finance access remains. CASHIER gets neither verification nor approval. MANAGER loses two stored direct-transaction codes already disallowed by current policy and the cashier-only controller guard. MANAGER retains all 34 effective existing permissions including BILL_VIEW, REFUND_PROCESS, PROMOTION_MANAGE, REPORT_VIEW, ANALYTICS_VIEW and both waiter assignment grants. WAITER and CHEF are identical. CUSTOMER loses nothing. Comparison with the previous 102-route source inventory predicts only the four access gains above and zero losses for those routes. Permission eligibility does not guarantee success on a particular record.

## Exact removals and rationale

| Role | Removed code | Why the source no longer needs this grant |
|---|---|---|
| ADMIN | ANALYTICS_VIEW | Restaurant dashboard, forecasts, anomalies and recommendations belong to MANAGER. |
| ADMIN | ATTENDANCE_CHECKIN | ADMIN is outside restaurant timekeeping. Employee roles retain check-in. |
| ADMIN | ATTENDANCE_CORRECT | Only MANAGER corrects employee attendance. |
| ADMIN | ATTENDANCE_SELF | Restaurant attendance records are limited to restaurant staff. |
| ADMIN | ATTENDANCE_VIEW | Staff-wide attendance is MANAGER supervision. |
| ADMIN | BILL_CREATE | CASHIER alone issues and splits bills and applies approved adjustments. |
| ADMIN | BILL_VIEW | Only CASHIER operational views and MANAGER financial oversight require restaurant bill access. |
| ADMIN | INVENTORY_MANAGE | Receipts and corrections are MANAGER inventory duties. |
| ADMIN | INVENTORY_VIEW | Stock visibility stays with MANAGER and CHEF. |
| ADMIN | KITCHEN_MANAGE | Preparation stays with CHEF and MANAGER. |
| ADMIN | KITCHEN_VIEW | The kitchen queue remains available to CHEF and MANAGER. |
| ADMIN | LEAVE_APPROVE | Employee leave decisions belong to MANAGER. |
| ADMIN | LEAVE_REQUEST | Restaurant leave applies to employee roles. Their grants remain. |
| ADMIN | MENU_AVAILABILITY_MANAGE | MANAGER and CHEF retain item availability actions. |
| ADMIN | MENU_MANAGE | MANAGER retains catalog and price edits. |
| ADMIN | MENU_VIEW | Public menu reads remain available. Restaurant staff retain their catalog grants. |
| ADMIN | ORDER_CANCEL | Operational cancellation remains a Manager capability in the catalog. Customer ownership rules are separate. |
| ADMIN | ORDER_CREATE | Staff orders remain with MANAGER and assigned WAITER. |
| ADMIN | ORDER_VIEW | Authenticated order visibility remains scoped to the five restaurant roles. |
| ADMIN | PAYMENT_PROCESS | CASHIER alone records tender. MANAGER supervises, verifies and reads payments. |
| ADMIN | PROMOTION_MANAGE | Promotions and special discount decisions belong to MANAGER. |
| ADMIN | RECIPE_MANAGE | Restaurant recipe management remains assigned to MANAGER. |
| ADMIN | REFUND_APPROVE | Moves review to MANAGER. The reviewer cannot be the requester. |
| ADMIN | REFUND_EXECUTE | Moves execution to CASHIER after a documented MANAGER approval. |
| ADMIN | REFUND_PROCESS | MANAGER retains request history and oversight. Dedicated grants govern decisions and execution. |
| ADMIN | REPORT_VIEW | Revenue and dish profitability are MANAGER reports. |
| ADMIN | RESERVATION_MANAGE | Staff confirmation remains with MANAGER. |
| ADMIN | RESERVATION_VIEW | Scoped lists remain available to MANAGER, assigned WAITER and owning CUSTOMER. |
| ADMIN | SESSION_MANAGE | Opening restaurant sessions stays with MANAGER and assigned WAITER. |
| ADMIN | SESSION_VIEW | Restaurant session visibility stays with operational roles. |
| ADMIN | SHIFT_MANAGE | MANAGER retains staff scheduling. |
| ADMIN | SHIFT_VIEW | Restaurant employees retain shift access. |
| ADMIN | STAFF_MANAGE | The redundant legacy staff-account grant becomes unassigned. The actual Admin account APIs use ADMIN_USER_MANAGE and ROLE_MANAGE. No current route requires STAFF_MANAGE. |
| ADMIN | STAFF_VIEW | The restaurant roster is for MANAGER. ADMIN still has the system user list. |
| ADMIN | TABLE_MANAGE | Restaurant table administration belongs to MANAGER. Security rotation separately uses ADMIN_USER_MANAGE. |
| ADMIN | TABLE_STATUS_UPDATE | Status changes stay with MANAGER and assigned WAITER. |
| ADMIN | TABLE_VIEW | Table views remain with MANAGER, CASHIER and assigned WAITER. |
| MANAGER | BILL_CREATE | CASHIER alone issues and splits bills and applies approved adjustments. |
| MANAGER | PAYMENT_PROCESS | CASHIER alone records tender. MANAGER supervises, verifies and reads payments. |

## Before · persisted grants

| Code | ADMIN | MANAGER | CASHIER | WAITER | CHEF | CUSTOMER |
|---|---|---|---|---|---|---|
| ADMIN_USER_MANAGE | Yes | — | — | — | — | — |
| ANALYTICS_VIEW | Yes | Yes | — | — | — | — |
| ATTENDANCE_CHECKIN | Yes | Yes | Yes | Yes | Yes | — |
| ATTENDANCE_CORRECT | Yes | Yes | — | — | — | — |
| ATTENDANCE_SELF | Yes | Yes | Yes | Yes | Yes | — |
| ATTENDANCE_VIEW | Yes | Yes | — | — | — | — |
| BILL_CLOSE | — | — | Yes | — | — | — |
| BILL_CREATE | Yes | Yes | Yes | — | — | — |
| BILL_VIEW | Yes | Yes | Yes | — | — | — |
| INVENTORY_MANAGE | Yes | Yes | — | — | — | — |
| INVENTORY_VIEW | Yes | Yes | — | — | Yes | — |
| KITCHEN_MANAGE | Yes | Yes | — | — | Yes | — |
| KITCHEN_VIEW | Yes | Yes | — | — | Yes | — |
| LEAVE_APPROVE | Yes | Yes | — | — | — | — |
| LEAVE_REQUEST | Yes | Yes | Yes | Yes | Yes | — |
| MENU_AVAILABILITY_MANAGE | Yes | Yes | — | — | Yes | — |
| MENU_MANAGE | Yes | Yes | — | — | — | — |
| MENU_VIEW | Yes | Yes | Yes | Yes | Yes | Yes |
| ORDER_CANCEL | Yes | Yes | — | — | — | — |
| ORDER_CANCEL_OWN | — | — | — | — | — | Yes |
| ORDER_CREATE | Yes | Yes | — | Yes | — | — |
| ORDER_CREATE_CUSTOMER | — | — | — | — | — | Yes |
| ORDER_SERVE | — | — | — | Yes | — | — |
| ORDER_VIEW | Yes | Yes | Yes | Yes | Yes | Yes |
| PAYMENT_PROCESS | Yes | Yes | Yes | — | — | — |
| PAYMENT_VERIFY_TRANSFER | — | — | — | — | — | — |
| PERMISSION_MANAGE | Yes | — | — | — | — | — |
| PROMOTION_MANAGE | Yes | Yes | — | — | — | — |
| RECIPE_MANAGE | Yes | Yes | — | — | — | — |
| REFUND_APPROVE | Yes | — | — | — | — | — |
| REFUND_EXECUTE | Yes | — | — | — | — | — |
| REFUND_PROCESS | Yes | Yes | — | — | — | — |
| REFUND_REQUEST | — | — | Yes | — | — | — |
| REPORT_VIEW | Yes | Yes | — | — | — | — |
| RESERVATION_CANCEL_OWN | — | — | — | — | — | — |
| RESERVATION_CREATE | — | — | — | — | — | Yes |
| RESERVATION_MANAGE | Yes | Yes | — | — | — | — |
| RESERVATION_VIEW | Yes | Yes | — | Yes | — | Yes |
| ROLE_MANAGE | Yes | — | — | — | — | — |
| SESSION_MANAGE | Yes | Yes | — | Yes | — | — |
| SESSION_VIEW | Yes | Yes | Yes | Yes | Yes | — |
| SHIFT_MANAGE | Yes | Yes | — | — | — | — |
| SHIFT_VIEW | Yes | Yes | Yes | Yes | Yes | — |
| STAFF_MANAGE | Yes | — | — | — | — | — |
| STAFF_VIEW | Yes | Yes | — | — | — | — |
| TABLE_MANAGE | Yes | Yes | — | — | — | — |
| TABLE_STATUS_UPDATE | Yes | Yes | — | Yes | — | — |
| TABLE_VIEW | Yes | Yes | Yes | Yes | — | — |
| WAITER_ASSIGNMENT_MANAGE | — | Yes | — | — | — | — |
| WAITER_ASSIGNMENT_VIEW | — | Yes | — | — | — | — |
| **Count** | 40 | 36 | 13 | 13 | 11 | 6 |

## After · projected grants

| Code | ADMIN | MANAGER | CASHIER | WAITER | CHEF | CUSTOMER |
|---|---|---|---|---|---|---|
| ADMIN_USER_MANAGE | Yes | — | — | — | — | — |
| ANALYTICS_VIEW | — | Yes | — | — | — | — |
| ATTENDANCE_CHECKIN | — | Yes | Yes | Yes | Yes | — |
| ATTENDANCE_CORRECT | — | Yes | — | — | — | — |
| ATTENDANCE_SELF | — | Yes | Yes | Yes | Yes | — |
| ATTENDANCE_VIEW | — | Yes | — | — | — | — |
| BILL_CLOSE | — | — | Yes | — | — | — |
| BILL_CREATE | — | — | Yes | — | — | — |
| BILL_VIEW | — | Yes | Yes | — | — | — |
| INVENTORY_MANAGE | — | Yes | — | — | — | — |
| INVENTORY_VIEW | — | Yes | — | — | Yes | — |
| KITCHEN_MANAGE | — | Yes | — | — | Yes | — |
| KITCHEN_VIEW | — | Yes | — | — | Yes | — |
| LEAVE_APPROVE | — | Yes | — | — | — | — |
| LEAVE_REQUEST | — | Yes | Yes | Yes | Yes | — |
| MENU_AVAILABILITY_MANAGE | — | Yes | — | — | Yes | — |
| MENU_MANAGE | — | Yes | — | — | — | — |
| MENU_VIEW | — | Yes | Yes | Yes | Yes | Yes |
| ORDER_CANCEL | — | Yes | — | — | — | — |
| ORDER_CANCEL_OWN | — | — | — | — | — | Yes |
| ORDER_CREATE | — | Yes | — | Yes | — | — |
| ORDER_CREATE_CUSTOMER | — | — | — | — | — | Yes |
| ORDER_SERVE | — | — | — | Yes | — | — |
| ORDER_VIEW | — | Yes | Yes | Yes | Yes | Yes |
| PAYMENT_PROCESS | — | — | Yes | — | — | — |
| PAYMENT_VERIFY_TRANSFER | — | Yes | — | — | — | — |
| PERMISSION_MANAGE | Yes | — | — | — | — | — |
| PROMOTION_MANAGE | — | Yes | — | — | — | — |
| RECIPE_MANAGE | — | Yes | — | — | — | — |
| REFUND_APPROVE | — | Yes | — | — | — | — |
| REFUND_EXECUTE | — | — | Yes | — | — | — |
| REFUND_PROCESS | — | Yes | — | — | — | — |
| REFUND_REQUEST | — | — | Yes | — | — | — |
| REPORT_VIEW | — | Yes | — | — | — | — |
| RESERVATION_CANCEL_OWN | — | — | — | — | — | Yes |
| RESERVATION_CREATE | — | — | — | — | — | Yes |
| RESERVATION_MANAGE | — | Yes | — | — | — | — |
| RESERVATION_VIEW | — | Yes | — | Yes | — | Yes |
| ROLE_MANAGE | Yes | — | — | — | — | — |
| SESSION_MANAGE | — | Yes | — | Yes | — | — |
| SESSION_VIEW | — | Yes | Yes | Yes | Yes | — |
| SHIFT_MANAGE | — | Yes | — | — | — | — |
| SHIFT_VIEW | — | Yes | Yes | Yes | Yes | — |
| STAFF_MANAGE | — | — | — | — | — | — |
| STAFF_VIEW | — | Yes | — | — | — | — |
| TABLE_MANAGE | — | Yes | — | — | — | — |
| TABLE_STATUS_UPDATE | — | Yes | — | Yes | — | — |
| TABLE_VIEW | — | Yes | Yes | Yes | — | — |
| WAITER_ASSIGNMENT_MANAGE | — | Yes | — | — | — | — |
| WAITER_ASSIGNMENT_VIEW | — | Yes | — | — | — | — |
| **Count** | 3 | 36 | 14 | 13 | 11 | 7 |

## SQL behavior and recovery

1. The forward transaction sets a local lock timeout, takes the same transaction advisory lock as Admin edits and locks the catalog and join table against concurrent writers. No business tables, users or audit rows are mutated. No DDL or seed.
2. It requires 12 finished migrations including the matching Issue A checksum, six roles, the exact code catalog and the complete 119-row baseline. The review independently compared all twelve checksums. Recheck them before any future deployment.
3. DELETE is scoped to the protected baseline and the two named roles. INSERT resolves four pairs from unique role names and permission codes. Each affected count is asserted. The complete expected matrix and 84 rows must match before COMMIT. An already applied or drifted database is rejected, including same-count substitutions. No silent conflict handling.
4. The existing composite primary key and both foreign keys are present. Snapshot checks found 119 distinct grants with zero orphans. The projection found 84 rows, 84 distinct, 0 orphaned, including every intended gain. STAFF_MANAGE remains in the catalog without a holder. Older binaries or external consumers that depend on stale role data must be checked before rollout.
5. A lock timeout, drift or failed postcondition aborts the transaction. Inspect migration history and actual rows before any retry. After commit use a separately reviewed forward correction from a captured pre-deploy matrix. Do not automatically restore obsolete ADMIN authority or old binaries, erase history or alter an applied file. Pause affected operations and reconcile in-flight decisions, transfers and cancellations before revoking access. Restoring permissions does not reverse money movement or customer actions.

## Remaining gates

No migration application, lock-contention dry run, post-deployment database assertions or positive live acceptance of these four operations has occurred. The SELECT projection tests the set changes, not the transactional execution of the DO block. Require separate owner approval of this digest and the isolated target. Then verify rows and role guards, refusal of self-approval, concurrency, stale handoffs, duplicate execution and full fixture cleanup. Deposit evidence and successful payment linkage must be validated independently of this permission change.
