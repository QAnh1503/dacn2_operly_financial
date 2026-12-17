# ROMS Batches 2–9: Permission and Policy Decisions

## Permission guard

New APIs use a separate `PermissionGuard`. Permission requirements listed on an endpoint use **all-of (AND)** semantics. The guard resolves the current user and role-permission rows from PostgreSQL on every request, so a permission removed after token issuance is not retained from token claims. Existing `RolesGuard`, authentication behavior, and existing endpoints remain unchanged.

## Additive permission matrix

The Batch 2 migration adds the following mappings for new permission codes:

| Role | New permissions |
|---|---|
| ADMIN | ROLE_MANAGE, PERMISSION_MANAGE, SESSION_VIEW, SESSION_MANAGE, REFUND_APPROVE, REFUND_EXECUTE, ATTENDANCE_CORRECT, MENU_AVAILABILITY_MANAGE, ADMIN_USER_MANAGE |
| MANAGER | SESSION_VIEW, SESSION_MANAGE, ATTENDANCE_CORRECT, MENU_AVAILABILITY_MANAGE |
| CASHIER | SESSION_VIEW, REFUND_REQUEST |
| CHEF | SESSION_VIEW, MENU_AVAILABILITY_MANAGE |
| WAITER | SESSION_VIEW, SESSION_MANAGE |
| CUSTOMER | No new permissions |

Existing permission codes and assignments are not removed or rewritten.

## Disabled until owner decision

The migration creates but assigns no role the following permissions because the governing policy is unresolved: `WAITER_ASSIGNMENT_VIEW`, `WAITER_ASSIGNMENT_MANAGE`, `ORDER_CANCEL_OWN`, `RESERVATION_CANCEL_OWN`, `PAYMENT_VERIFY_TRANSFER`, and `BILL_CLOSE`. Endpoints requiring these permissions must remain unavailable until an owner approves the policy and role mapping. Phase 10 separately approves customer cancellation only before preparation begins; Batch 4 grants `ORDER_CANCEL_OWN` to CUSTOMER in its additive migration for that limited behavior.

Other unresolved workflow decisions remain isolated: waiter assignment expiry and shift lifecycle; whether sessions continue after a waiter's shift ends; transfer-verification actor and two-person control; bill and dining-session closure responsibilities/conditions; reservation and staff order cancellation cutoffs; Manager/Admin exception reason and audit requirements; and payment evidence retention/upload requirements.

## Batch 3–9 implementation boundaries

- Batch 5 reservation availability is provisional: it checks current table capacity and exact-time conflicts because reservation duration/cutoff rules are unresolved. Customer reservation cancellation is not exposed.
- Batch 7 allows one non-void bill per dining session. It calculates the total from non-rejected items of served/completed orders and records totals on the existing bill model. Split bills and bill/session closure are not exposed. Cash payments can settle the remaining amount; bank transfer submission remains pending until a verification policy is approved. No payment gateway is called.
- Batch 7 cashiers may submit refund requests; an Admin cannot review their own request. Admins approve or reject and record execution references after the external refund action. Legacy refund rows remain untouched and count toward available refund capacity.
- Batch 8 adds permission rows for staff shift viewing, own check-in/check-out, manager/admin attendance viewing, and manager/admin shift assignment. It reuses existing shift and attendance tables; it does not infer lateness because timezone and grace-period rules are unresolved. Attendance corrections require a reason and produce an audit row.
- Batch 9 exposes read and administration APIs for existing users, roles, and permission codes. It does not create users, roles, or permission codes. The ADMIN role retains its user, role, and permission administration permissions, and the last active Admin cannot be deactivated or reassigned.
- New Batch 2, 4, 7, and 8 migrations remain pending deployment. These APIs must be treated as unavailable until their permission/schema migrations are applied in order.
