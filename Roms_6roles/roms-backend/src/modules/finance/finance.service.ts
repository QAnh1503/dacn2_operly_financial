import { assertMoney, assertNumber, MAX_MONEY } from '../numeric.js';
import { uniqueConflict, writeIntent } from '../operations/write-intent.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  UnprocessableEntityException,
} from '@nestjs/common';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { assertRefundCapacity, createPendingRefund } from './refund-requests.js';
import { discountHistory, promotionDiscount } from './bill-adjustments.service.js';
import { randomUUID } from 'node:crypto';
import { collections, digest, inconsistent, receiptSelect, type Receipt } from './payment-evidence.js';
import {
  BillStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  RefundRequestStatus,
  RoleName,
  SessionStatus,
} from '../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { permissionAllowedForRole } from '../../auth/permission-policy.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { lifecycleTransaction, lockSession, lockTable } from '../operations/lifecycle-locks.js';
import type {
  CreateBillDto,
  CreatePaymentDto,
  CreateRefundRequestDto,
  ExecuteRefundDto,
  RefundDecisionDto,
  TransferVerificationDto,
} from './dto/finance.dto.js';

const billSelect = {
  id: true,
  billCode: true,
  sessionId: true,
  cashierId: true,
  promotionId: true,
  subtotalAmount: true,
  discountAmount: true,
  finalAmount: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  cashier: { select: { fullName: true } },
  promotion: { select: { code: true, description: true } },
  session: { select: { sessionCode: true, status: true, table: { select: { tableNumber: true } } } },
  payments: {
    select: {
      id: true,
      cashierId: true, transferVerifiedById: true, transferVerifiedAt: true,
      refunds: true, refundRequests: true, transferVerificationNote: true,
      paymentMethod: true,
      amountPaid: true,
      changeAmount: true,
      transactionCode: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.BillSelect;

const billableOrders = {
  where: { status: { not: OrderStatus.CANCELLED } },
  select: {
    id: true,
    status: true,
    orderItems: {
      where: { itemStatus: { not: 'REJECTED' } },
      select: { itemStatus: true, quantity: true, unitPrice: true },
    },
  },
} satisfies Prisma.OrderFindManyArgs;

function servedSubtotal(orders: Prisma.OrderGetPayload<typeof billableOrders>[]) {
  if (!orders.length || orders.some((order) =>
    (order.status !== OrderStatus.SERVED && order.status !== OrderStatus.COMPLETED) ||
    !order.orderItems.length || order.orderItems.some((line) => line.itemStatus !== 'SERVED')
  )) {
    throw new ConflictException('All billable orders must be served or completed');
  }
  let subtotal = new Prisma.Decimal(0);
  for (const order of orders) {
    for (const line of order.orderItems) subtotal = subtotal.plus(line.unitPrice.mul(line.quantity));
  }
  if (subtotal.lte(0)) throw new ConflictException('Session has no billable order items');
  assertMoney(subtotal);
  return subtotal;
}

function checkSettlement(
  payments: Receipt[],
  finalAmount: Prisma.Decimal,
) {
  const requests = new Set(payments.flatMap(payment => payment.refundRequests.map(request => request.status)));
  if (requests.has(RefundRequestStatus.PENDING)) {
    throw new ConflictException({
      statusCode: 409, error: 'Conflict', code: 'BILL_CLOSURE_REFUND_PENDING',
      message: 'A pending refund request must be resolved before closure.',
    });
  }
  if (requests.has(RefundRequestStatus.APPROVED)) {
    throw new ConflictException({
      statusCode: 409, error: 'Conflict', code: 'BILL_CLOSURE_REFUND_APPROVED',
      message: 'An approved refund request must be resolved before closure.',
    });
  }
  if ([...requests].some(status => !Object.values(RefundRequestStatus).includes(status))) {
    throw new ConflictException('Refund history contains an unknown status');
  }
  const { credited, pending } = collections(payments);
  if (pending.gt(0)) throw new ConflictException('Resolve pending payments before closure');
  if (credited.gt(finalAmount)) inconsistent();
  if (credited.lt(finalAmount)) throw new ConflictException({ statusCode: 409, code: 'BILL_OUTSTANDING_BALANCE',
    message: 'Net collections after completed refunds do not cover the bill' });
}

type FinancialBill = Prisma.BillGetPayload<{ select: typeof billSelect }>;

export function reconcileBill(bill: FinancialBill) {
  const unavailable = (state: string) => ({ state, outstanding: null, captured: null,
    refunded: null, credited: null, pending: null });
  if (bill.status === 'VOIDED') return unavailable('VOIDED');
  try {
    const { captured, refunded, credited, pending, refundOpen } = collections(bill.payments);
    const outstanding = bill.finalAmount.minus(credited);
    if (bill.discountAmount.lt(0) || !bill.subtotalAmount.minus(bill.discountAmount).eq(bill.finalAmount) ||
        outstanding.lt(pending) || (refunded.isZero() && ((bill.status === 'PAID') !== outstanding.isZero() ||
        (bill.status === 'UNPAID') !== credited.isZero()))) return unavailable('INCONSISTENT');
    return { state: refundOpen ? 'REFUND_OPEN' : pending.gt(0) ? 'PAYMENT_PENDING' :
      outstanding.gt(0) ? 'OUTSTANDING' : 'RECONCILED', outstanding, captured, refunded, credited, pending };
  } catch (error) {
    if (error instanceof ConflictException) return unavailable('INCONSISTENT');
    throw error;
  }
}

function billView(bill: FinancialBill, actor: AuthenticatedUser) {
  const reconciliation = reconcileBill(bill);
  if (actor.role === RoleName.MANAGER) return { ...bill, reconciliation };
  // Keep the cashier's original payment projection. Personal refund requests
  // are available through the separate requester-scoped endpoint.
  const payments = bill.payments.map(({ id, amountPaid, changeAmount, status, paymentMethod, transactionCode, createdAt }) =>
    ({ id, amountPaid, changeAmount, status, paymentMethod, transactionCode, createdAt }));
  return { ...bill, payments, reconciliation };
}

const closeFields = {
  id: true, status: true, subtotalAmount: true, discountAmount: true, finalAmount: true,
  payments: { select: receiptSelect },
} satisfies Prisma.BillSelect;

type CloseBill = Prisma.BillGetPayload<{ select: typeof closeFields }>;

async function checkSplit(tx: Prisma.TransactionClient, sessionId: string, children: CloseBill[]) {
  const splits = await tx.auditLog.findMany({ where: { entityName: 'bills', action: 'BILL_SPLIT',
    newValues: { path: ['sessionId'], equals: sessionId } }, select: { entityId: true, newValues: true } });
  if (children.length === 1 && !splits.length) return;
  const [split] = splits;
  const data = split?.newValues;
  if (splits.length !== 1 || !split?.entityId || !data || typeof data !== 'object' || Array.isArray(data) ||
      !Array.isArray(data.children) || children.length < 2 || data.children.length !== children.length) {
    throw new ConflictException('Missing or inconsistent bill split history');
  }
  const parts = data.children;
  const original = await tx.bill.findUnique({ where: { id: split.entityId }, select: {
    status: true, sessionId: true, subtotalAmount: true, discountAmount: true, finalAmount: true,
    _count: { select: { payments: true } },
  } });
  if (!original || original.status !== 'VOIDED' || original.sessionId !== sessionId || original._count.payments ||
      !original.subtotalAmount.eq(children.reduce((s, b) => s.plus(b.subtotalAmount), new Prisma.Decimal(0))) ||
      !original.subtotalAmount.minus(original.discountAmount).eq(original.finalAmount) ||
      children.some(c => !parts.some(p => p && typeof p === 'object' && !Array.isArray(p) &&
        p.id === c.id && p.subtotal === c.subtotalAmount.toFixed(2) &&
        (original.discountAmount.isZero() || (p.discount === c.discountAmount.toFixed(2) && p.net === c.finalAmount.toFixed(2)))))) {
    throw new ConflictException('Split no longer matches the original bill');
  }
}

@Injectable()
export class FinanceService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly realtime?: RealtimeGateway,
  ) {}

  async createBill(dto: CreateBillDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CASHIER) throw new ForbiddenException('Only Cashiers may create bills');
    return lifecycleTransaction(
      this.prisma,
      async (tx) => {
        await lockSession(tx, dto.sessionId);
        const session = await tx.diningSession.findUnique({
          where: { id: dto.sessionId },
          select: {
            id: true,
            status: true,
            orders: billableOrders,
          },
        });
        if (!session) throw new NotFoundException('Dining session not found');
        if (session.status === SessionStatus.CLOSED || session.status === SessionStatus.CANCELLED) {
          throw new ConflictException('A closed or cancelled session cannot be billed');
        }
        const subtotal = servedSubtotal(session.orders);
        const activeBill = await tx.bill.findFirst({
          where: { sessionId: dto.sessionId, status: { not: BillStatus.VOIDED } },
          select: { id: true },
        });
        if (activeBill) {
          throw new ConflictException('This session already has a bill. Use its split operation.');
        }

        let discount = new Prisma.Decimal(0);
        if (dto.promotionId) {
          const promotion = await tx.promotion.findUnique({ where: { id: dto.promotionId } });
          discount = promotionDiscount(promotion, subtotal);
        }

        const bill = await tx.bill.create({
          data: {
            billCode: `BILL-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`,
            sessionId: dto.sessionId,
            cashierId: actor.userId,
            promotionId: dto.promotionId,
            subtotalAmount: subtotal,
            discountAmount: discount,
            finalAmount: subtotal.minus(discount),
            status: BillStatus.UNPAID,
          },
          select: billSelect,
        });
        await tx.diningSession.update({
          where: { id: dto.sessionId },
          data: { status: SessionStatus.PAYING },
        });
        await tx.auditLog.create({
          data: {
            userId: actor.userId,
            action: 'BILL_CREATED',
            entityName: 'bills',
            entityId: bill.id,
            newValues: {
              sessionId: dto.sessionId,
              subtotal: subtotal.toString(),
              discount: discount.toString(),
              finalAmount: bill.finalAmount.toString(),
              promotionId: dto.promotionId ?? null,
            },
          },
        });
        return bill;
      },
    ).then((bill) => {
      this.realtime?.emitBillUpdated({ billId: bill.id, sessionId: dto.sessionId, action: 'CREATED' });
      return bill;
    });
  }

  async listBills(actor: AuthenticatedUser, sessionId?: string) {
    this.requireReader(actor);
    const rows = await this.prisma.bill.findMany({
      where: sessionId ? { sessionId } : undefined,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: billSelect,
    });
    return rows.map(bill => billView(bill, actor));
  }

  async getBill(id: string, actor: AuthenticatedUser) {
    this.requireReader(actor);
    return this.prisma.$transaction(async tx => {
      const bill = await tx.bill.findUnique({ where: { id }, select: billSelect });
      if (!bill) throw new NotFoundException('Bill not found');
      const history = await tx.auditLog.findMany({
        where: { entityName: 'bills', entityId: bill.id },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: { id: true, userId: true, action: true, entityId: true, createdAt: true, oldValues: true, newValues: true },
      });
      // Amount splits have no item allocation. Return only this part's totals
      // on a child receipt to avoid printing the whole session on every part.
      const split = history.find(h => h.action === 'BILL_SPLIT_CHILD');
      const receiptLines = split ? null : await tx.orderItem.findMany({
        where: { order: { sessionId: bill.sessionId, status: { not: 'CANCELLED' } }, itemStatus: 'SERVED' },
        select: { menuItem: { select: { name: true } }, quantity: true, unitPrice: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      });
      const discounts = discountHistory(history).filter(r => actor.role === RoleName.MANAGER || r.requestedBy === actor.userId)
        .map(({ id, status, terms }) => ({ id, status, terms }));
      return { ...billView(bill, actor), receiptLines, discounts, history: actor.role === RoleName.MANAGER ? history :
        history.filter(h => h.action === 'BILL_SPLIT_CHILD' || h.action === 'BILL_SPLIT' ||
          h.action === 'BILL_PROMOTION_APPLIED' || h.action === 'BILL_DISCOUNT_APPLIED' ||
          (h.action === 'BILL_DISCOUNT_REQUESTED' && h.userId === actor.userId)) };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  private requireReader(actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CASHIER && actor.role !== RoleName.MANAGER) {
      throw new ForbiddenException('Bill access requires a cashier or manager');
    }
  }

  async recordPayment(billId: string, dto: CreatePaymentDto, actor: AuthenticatedUser, key?: string) {
    if (actor.role !== RoleName.CASHIER) throw new ForbiddenException('Only Cashiers may record payments');
    if (
      dto.paymentMethod !== 'CASH' &&
      dto.paymentMethod !== 'BANK_TRANSFER' &&
      dto.paymentMethod !== 'VNPAY' &&
      dto.paymentMethod !== 'MOMO'
    ) {
      throw new UnprocessableEntityException('Unsupported payment method');
    }
    if (dto.transactionCode != null && typeof dto.transactionCode !== 'string') {
      throw new UnprocessableEntityException('Invalid payment reference');
    }
    const code = dto.transactionCode?.trim() || null;
    const isElectronicDirect = dto.paymentMethod === 'VNPAY' || dto.paymentMethod === 'MOMO';
    if ((dto.paymentMethod === 'BANK_TRANSFER' || isElectronicDirect) && !code) {
      throw new UnprocessableEntityException('Electronic payment requires a transaction reference');
    }
    if ((!Number.isFinite(dto.amountPaid) ||
        dto.amountPaid <= 0 || dto.amountPaid > MAX_MONEY || new Prisma.Decimal(dto.amountPaid).decimalPlaces() > 2)) {
      throw new UnprocessableEntityException('Invalid payment amount');
    }
    if (dto.paymentMethod === 'BANK_TRANSFER' && !dto.receivingAccount?.trim()) {
      throw new UnprocessableEntityException('Bank transfer requires the receiving account identifier');
    }
    if (dto.paymentMethod === 'CASH' && (code || dto.receivingAccount)) {
      throw new UnprocessableEntityException('Cash payments do not accept bank transfer references');
    }

    try {
      let emittedSessionId = billId;
      return await lifecycleTransaction(
        this.prisma,
        async (tx) => {
          const intentAction =
            dto.paymentMethod === 'CASH'
              ? 'CASH_PAYMENT_RECORDED'
              : isElectronicDirect
                ? `${dto.paymentMethod}_PAYMENT_RECORDED`
                : null;
          const intent =
            intentAction && (dto.paymentMethod === 'CASH' || key)
              ? await writeIntent(tx, key, actor.userId, intentAction, [billId.toLowerCase(), dto.amountPaid, code ?? ''])
              : null;
          if (intent?.replayId) {
            const original = await tx.payment.findUniqueOrThrow({
              where: { id: intent.replayId, billId, cashierId: actor.userId, paymentMethod: dto.paymentMethod as PaymentMethod },
              select: { id: true, billId: true, paymentMethod: true, amountPaid: true, changeAmount: true,
                transactionCode: true, status: true, createdAt: true },
            });
            // Replay the creation response even if subsequently refunded.
            return { ...original, status: PaymentStatus.SUCCESS };
          }
          await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "bills" WHERE "id" = ${billId}::uuid FOR UPDATE`);
          const bill = await tx.bill.findUnique({
            where: { id: billId },
            select: {
              id: true,
              sessionId: true,
              session: { select: { status: true } },
              finalAmount: true,
              status: true,
              payments: { select: receiptSelect },
            },
          });
          if (!bill) throw new NotFoundException('Bill not found');
          emittedSessionId = bill.sessionId ?? billId;
          if (bill.status === 'VOIDED' || bill.session.status !== 'PAYING') {
            throw new ConflictException('Bill cannot receive payments');
          }
          const { credited: paid, pending, refunded, refundOpen } = collections(bill.payments);
          if (bill.status === 'PAID' && refunded.isZero()) throw new ConflictException('Bill is already paid');
          if (refundOpen) throw new ConflictException('Resolve active refund requests before collection');
          const discounts = await tx.auditLog.findMany({ where: { entityName: 'bills', entityId: bill.id,
            action: { in: ['BILL_DISCOUNT_REQUESTED', 'BILL_DISCOUNT_DECIDED', 'BILL_DISCOUNT_APPLIED'] } },
            select: { id: true, action: true, userId: true, entityId: true, createdAt: true, newValues: true } });
          if (discountHistory(discounts).some(d => d.status === 'PENDING' || d.status === 'APPROVED')) {
            throw new ConflictException('Resolve open discount requests before payment');
          }
          const remaining = bill.finalAmount.minus(paid).minus(pending);
          if (remaining.lte(0)) throw new ConflictException('No remaining balance is available for payment');

          const tender = new Prisma.Decimal(dto.amountPaid);
          let change = new Prisma.Decimal(0);
          let paymentStatus: PaymentStatus = PaymentStatus.PENDING;
          if (dto.paymentMethod === 'CASH') {
            const applied = tender.gt(remaining) ? remaining : tender;
            change = tender.minus(applied);
            paymentStatus = PaymentStatus.SUCCESS;
          } else if (isElectronicDirect) {
            if (tender.gt(remaining)) {
              throw new UnprocessableEntityException('Electronic payment cannot exceed the remaining bill balance');
            }
            paymentStatus = PaymentStatus.SUCCESS;
          } else if (tender.gt(remaining)) {
            throw new UnprocessableEntityException('Bank transfer cannot exceed the remaining bill balance');
          }

          const payment = await tx.payment.create({
            data: {
              billId,
              cashierId: actor.userId,
              paymentMethod: dto.paymentMethod as PaymentMethod,
              amountPaid: tender,
              changeAmount: change,
              transactionCode: code,
              status: paymentStatus,
            },
            select: {
              id: true,
              billId: true,
              paymentMethod: true,
              amountPaid: true,
              changeAmount: true,
              transactionCode: true,
              status: true,
              createdAt: true,
            },
          });

          if (paymentStatus === PaymentStatus.SUCCESS) {
            const totalPaid = paid.plus(tender.minus(change));
            const nextBillStatus = totalPaid.gte(bill.finalAmount) ? BillStatus.PAID : BillStatus.PARTIALLY_PAID;
            await tx.bill.update({
              where: { id: billId },
              data: { status: nextBillStatus },
            });
            if (nextBillStatus === BillStatus.PAID && bill.sessionId && tx.order?.updateMany) {
              const unpaidSiblings = await tx.bill.findMany({
                where: {
                  sessionId: bill.sessionId,
                  status: { in: [BillStatus.UNPAID, BillStatus.PARTIALLY_PAID] },
                  id: { not: billId },
                },
                select: { id: true },
                take: 1,
              });
              if (Array.isArray(unpaidSiblings) && unpaidSiblings.length === 0) {
                await tx.order.updateMany({
                  where: {
                    sessionId: bill.sessionId,
                    status: { in: [OrderStatus.CREATED, OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS, OrderStatus.SERVED] },
                  },
                  data: { status: OrderStatus.COMPLETED },
                });
              }
            }
          }
          await tx.auditLog.create({
            data: {
              userId: actor.userId,
              id: intent?.id,
              action:
                dto.paymentMethod === 'CASH'
                  ? 'CASH_PAYMENT_RECORDED'
                  : isElectronicDirect
                    ? `${dto.paymentMethod}_PAYMENT_RECORDED`
                    : 'BANK_TRANSFER_SUBMITTED',
              entityName: 'payments',
              entityId: payment.id,
              newValues: {
                billId: bill.id,
                ...(intent ? { fingerprint: intent.fingerprint } : {}),
                ...(dto.paymentMethod === 'BANK_TRANSFER' ? {
                  account: digest(dto.receivingAccount!), transaction: digest(code!), currency: 'VND',
                } : {}),
                ...(isElectronicDirect ? {
                  transactionCode: code,
                  receivingAccount: dto.receivingAccount?.trim() || null,
                } : {}),
                paymentMethod: dto.paymentMethod,
                amountPaid: tender.toString(),
                changeAmount: change.toString(),
                status: paymentStatus,
              },
            },
          });
          return payment;
        },
        dto.paymentMethod === 'CASH' || isElectronicDirect ? uniqueConflict : undefined,
      ).then((payment) => {
        this.realtime?.emitBillUpdated({
          billId,
          sessionId: emittedSessionId,
          action: 'PAYMENT_RECORDED',
        });
        return payment;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Transaction reference has already been used');
      }
      throw error;
    }
  }

  async closeBill(billId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CASHIER) throw new ForbiddenException('Cashier access is required');
    let releasedTableIds: string[] = [];
    let notifyPayload: {
      billId: string;
      billCode: string;
      sessionId: string;
      tableId: string;
      tableNumber: string;
      finalAmount: string;
      customerIds: string[];
    } | null = null;
    const outcome = await lifecycleTransaction(this.prisma, async (tx) => {
      const located = await tx.bill.findUnique({
        where: { id: billId }, select: { sessionId: true, session: { select: { tableId: true } } },
      });
      if (!located) throw new NotFoundException('Bill not found');
      const { sessionId, session: { tableId } } = located;
      await lockTable(tx, tableId);
      await lockSession(tx, sessionId);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "orders" WHERE "session_id" = ${sessionId}::uuid ORDER BY "id" FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "bills" WHERE "session_id" = ${sessionId}::uuid ORDER BY "id" FOR UPDATE`);
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "payments" WHERE "bill_id" IN (SELECT id FROM bills WHERE session_id = ${sessionId}::uuid) ORDER BY "id" FOR UPDATE`);
      const bill = await tx.bill.findUnique({
        where: { id: billId },
        select: {
          billCode: true,
          sessionId: true, status: true, subtotalAmount: true, discountAmount: true, finalAmount: true,
          session: { select: {
            tableId: true, reservationId: true, status: true, closedById: true, endTime: true,
            reservation: { select: { customerId: true } },
            orders: {
              where: billableOrders.where,
              select: { ...billableOrders.select, customerId: true },
            },
            bills: { where: { status: { not: BillStatus.VOIDED } }, orderBy: { id: 'asc' }, select: closeFields },
            table: { select: {
              tableNumber: true,
              status: true,
              diningSessions: { where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } }, select: { id: true }, take: 2 },
            } },
          } },
          payments: { select: receiptSelect },
        },
      });
      if (!bill || bill.sessionId !== sessionId || bill.session.tableId !== tableId) {
        throw new ConflictException('Bill or session changed; reload and retry');
      }
      const session = bill.session;
      if (bill.status !== BillStatus.PAID || !session.bills.some(b => b.id === billId.toLowerCase())) {
        throw new ConflictException('Closure requires a paid active bill');
      }
      await checkSplit(tx, sessionId, session.bills);
      // A split has one session closure, independent of which sibling the caller submits.
      const result = { billId: session.bills[0]!.id, billStatus: bill.status, sessionId, sessionStatus: SessionStatus.CLOSED, tableId };
      if (session.status === SessionStatus.CLOSED) {
        const { closedById, endTime } = session;
        if (!closedById || !endTime) throw new ConflictException('Incomplete session closure history');
        const evidence = await tx.auditLog.findFirst({
          where: {
            action: 'DINING_SESSION_CLOSED', entityName: 'dining_sessions', entityId: sessionId, userId: closedById,
            newValues: { equals: { ...result, closedById, endTime: endTime.toISOString() } },
          },
          select: { id: true },
        });
        if (!evidence) throw new ConflictException('No matching session closure audit');
        return { ...result, closedById, endTime };
      }
      const active = session.table.diningSessions;
      if (session.status !== SessionStatus.PAYING || session.closedById || session.endTime ||
          session.table.status !== 'OCCUPIED' || active.length !== 1 || active[0]?.id !== sessionId) {
        throw new ConflictException('Expected the only paying session on an occupied table');
      }
      const subtotal = servedSubtotal(session.orders);
      const activeBills = session.bills.length === 1 ? [bill] : session.bills;
      if (!subtotal.eq(activeBills.reduce((sum, b) => sum.plus(b.subtotalAmount), new Prisma.Decimal(0)))) {
        throw new ConflictException('Bill totals no longer match served orders');
      }
      for (const b of activeBills) {
        if (b.status !== 'PAID' || b.discountAmount.lt(0) || b.finalAmount.lte(0) ||
            !b.subtotalAmount.minus(b.discountAmount).eq(b.finalAmount)) {
          throw new ConflictException('All bills must be paid with consistent amounts');
        }
        checkSettlement(b.payments, b.finalAmount);
      }
      if (session.reservationId) {
        const changed = await tx.reservation.updateMany({ where: { id: session.reservationId, tableId,
          status: 'CONFIRMED', diningSession: { id: sessionId } }, data: { status: 'COMPLETED' } });
        if (!changed.count) throw new ConflictException('Reservation no longer matches this session');
        await tx.auditLog.create({ data: { userId: actor.userId, action: 'RESERVATION_COMPLETED',
          entityName: 'reservations', entityId: session.reservationId, newValues: { sessionId, tableId } } });
      }
      const closedById = actor.userId;
      const endTime = new Date();
      await tx.diningSession.update({
        where: { id: sessionId }, data: { status: SessionStatus.CLOSED, closedById, endTime }, select: { id: true },
      });
      if (tx.order?.updateMany) {
        await tx.order.updateMany({
          where: {
            sessionId,
            status: { in: [OrderStatus.CREATED, OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS, OrderStatus.SERVED] },
          },
          data: { status: OrderStatus.COMPLETED },
        });
      }
      await tx.table.update({ where: { id: tableId }, data: { status: 'CLEANING' }, select: { id: true } });
      await tx.auditLog.create({ data: {
        userId: closedById, action: 'DINING_SESSION_CLOSED', entityName: 'dining_sessions', entityId: sessionId,
        oldValues: { status: session.status }, newValues: { ...result, closedById, endTime: endTime.toISOString() },
      } });
      await tx.auditLog.create({ data: {
        userId: closedById, action: 'TABLE_STATUS_CHANGED', entityName: 'tables', entityId: tableId,
        oldValues: { status: session.table.status }, newValues: { status: 'CLEANING', billId, sessionId },
      } });
      releasedTableIds = [tableId];

      const mergeLogs = await tx.auditLog.findMany({
        where: { entityName: 'dining_sessions', entityId: sessionId, action: 'TABLES_MERGED' },
        orderBy: { createdAt: 'desc' },
        take: 1,
        select: { newValues: true },
      });
      const mergeVal = mergeLogs[0]?.newValues;
      const mergedIds =
        mergeVal && typeof mergeVal === 'object' && !Array.isArray(mergeVal) && Array.isArray((mergeVal as Prisma.JsonObject).tableIds)
          ? ((mergeVal as Prisma.JsonObject).tableIds as unknown[])
              .filter((x): x is string => typeof x === 'string' && x !== tableId)
              .sort()
          : [];
      for (const extraTableId of mergedIds) {
        await lockTable(tx, extraTableId);
        const extra = await tx.table.findUnique({
          where: { id: extraTableId },
          select: {
            status: true,
            diningSessions: { where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } }, select: { id: true }, take: 1 },
          },
        });
        if (extra?.status === 'OCCUPIED' && extra.diningSessions.length === 0) {
          await tx.table.update({ where: { id: extraTableId }, data: { status: 'CLEANING' }, select: { id: true } });
          await tx.auditLog.create({
            data: {
              userId: closedById,
              action: 'TABLE_STATUS_CHANGED',
              entityName: 'tables',
              entityId: extraTableId,
              oldValues: { status: extra.status },
              newValues: { status: 'CLEANING', billId, sessionId, mergeGroupReleased: true },
            },
          });
          releasedTableIds.push(extraTableId);
        }
      }
      const customerIds = [
        ...new Set(
          [
            ...session.orders.map((o) => (o as { customerId?: string | null }).customerId ?? null),
            session.reservation?.customerId ?? null,
          ].filter((cid): cid is string => Boolean(cid)),
        ),
      ];
      notifyPayload = {
        billId: result.billId,
        billCode: bill.billCode ?? billId.slice(0, 8).toUpperCase(),
        sessionId,
        tableId,
        tableNumber: session.table.tableNumber ?? '',
        finalAmount: activeBills.reduce((s, b) => s.plus(b.finalAmount), new Prisma.Decimal(0)).toFixed(2),
        customerIds,
      };
      return { ...result, closedById, endTime };
    });

    if (notifyPayload) {
      const payload = notifyPayload as {
        billId: string;
        billCode: string;
        sessionId: string;
        tableId: string;
        tableNumber: string;
        finalAmount: string;
        customerIds: string[];
      };
      if (this.prisma.auditLog?.create) {
        try {
          await this.prisma.auditLog.create({
            data: {
              userId: actor.userId,
              action: 'CUSTOMER_PAYMENT_NOTIFIED',
              entityName: 'dining_sessions',
              entityId: payload.sessionId,
              newValues: {
                billId: payload.billId,
                billCode: payload.billCode,
                tableId: payload.tableId,
                tableNumber: payload.tableNumber,
                finalAmount: payload.finalAmount,
                customerIds: payload.customerIds,
              },
            },
          });
        } catch {
          // Notification log failure must not fail a committed session closure.
        }
      }
      this.realtime?.emitBillPaid(payload);
      if (releasedTableIds.length > 0) {
        this.realtime?.emitTableTopologyUpdated({
          action: 'SPLIT',
          tableIds: releasedTableIds,
          primaryTableId: payload.tableId,
          sessionIds: [payload.sessionId],
        });
      }
    }

    return outcome;
  }

  async verifyBankTransfer(id: string, dto: TransferVerificationDto, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.MANAGER) throw new ForbiddenException('Manager verification required');
    if (dto.amount !== undefined) assertNumber(dto.amount, 0.01, MAX_MONEY, 2);
    return lifecycleTransaction(this.prisma, async tx => {
      const payment = await this.lockPayment(tx, id);
      if (payment.cashierId === actor.userId) throw new ForbiddenException('Cannot verify own transfer');
      if (payment.paymentMethod !== 'BANK_TRANSFER' || payment.status !== 'PENDING') {
        throw new ConflictException('Only pending bank transfers may be verified');
      }
      const pending = { id: payment.id, status: PaymentStatus.PENDING };
      if (!dto.source || !['BANK_HISTORY', 'BANK_STATEMENT'].includes(dto.source) ||
          !dto.bankStatus || !['CREDITED', 'REJECTED', 'FAILED', 'REVERSED'].includes(dto.bankStatus) ||
          !dto.receivingAccount?.trim() || !dto.evidenceReference?.trim() || dto.currency !== 'VND' ||
          dto.transactionCode?.trim() !== payment.transactionCode ||
          !dto.amount || !payment.amountPaid.eq(dto.amount)) return pending;
      const evidence = { source: dto.source, bankStatus: dto.bankStatus, amount: payment.amountPaid.toFixed(2),
        currency: dto.currency, transaction: digest(payment.transactionCode!), account: digest(dto.receivingAccount),
        reference: digest(dto.evidenceReference) };
      const submissions = await tx.auditLog.findMany({ where: { entityName: 'payments', entityId: payment.id,
        action: 'BANK_TRANSFER_SUBMITTED', userId: payment.cashierId }, select: { newValues: true } });
      const submitted = submissions[0]?.newValues;
      if (submissions.length !== 1 || !submitted || typeof submitted !== 'object' || Array.isArray(submitted) ||
          submitted.billId !== payment.billId || submitted.account !== evidence.account ||
          submitted.transaction !== evidence.transaction || submitted.currency !== evidence.currency ||
          submitted.amountPaid !== payment.amountPaid.toString()) return pending;
      const bill = await tx.bill.findUnique({ where: { id: payment.billId }, select: {
        status: true, finalAmount: true, session: { select: { status: true } }, payments: { select: receiptSelect },
      } });
      if (!bill || bill.session.status !== 'PAYING' || bill.status === 'VOIDED') inconsistent();
      const totals = collections(bill.payments);
      if (bill.status === 'PAID' && totals.refunded.isZero()) inconsistent();
      if (totals.credited.plus(totals.pending).gt(bill.finalAmount) || totals.pending.lt(payment.amountPaid)) inconsistent();
      const status = dto.bankStatus === 'CREDITED' ? PaymentStatus.SUCCESS : PaymentStatus.FAILED;
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, billId: payment.billId, status: 'PENDING', paymentMethod: 'BANK_TRANSFER',
          transferVerifiedAt: null, transferVerifiedById: null },
        data: { status, transferVerifiedById: actor.userId, transferVerifiedAt: new Date(),
          transferVerificationNote: JSON.stringify(evidence) },
      });
      if (updated.count !== 1) throw new ConflictException('Transfer changed');
      if (status === 'SUCCESS') {
        await tx.bill.update({ where: { id: payment.billId },
          data: { status: totals.credited.plus(payment.amountPaid).eq(bill.finalAmount) ? 'PAID' : 'PARTIALLY_PAID' } });
      }
      await tx.auditLog.create({ data: {
        entityName: 'payments', entityId: payment.id, userId: actor.userId,
        action: status === 'SUCCESS' ? 'BANK_TRANSFER_VERIFIED' : 'BANK_TRANSFER_FAILED',
        oldValues: { status: 'PENDING' }, newValues: { status, ...evidence },
      } });
      return { id: payment.id, status };
    });
  }

  async requestRefund(dto: CreateRefundRequestDto, actor: AuthenticatedUser, key?: string) {
    if (actor.role !== RoleName.CASHIER) throw new ForbiddenException('Only Cashiers may request refunds');
    const reason = dto.reason.trim();
    if (!reason) throw new UnprocessableEntityException('Refund reason is required');
    if (!Number.isFinite(dto.amount) || dto.amount <= 0 || dto.amount > MAX_MONEY || new Prisma.Decimal(dto.amount).decimalPlaces() > 2) {
      throw new UnprocessableEntityException('Invalid refund amount');
    }
    const amount = new Prisma.Decimal(dto.amount);
    return lifecycleTransaction(
      this.prisma,
      async (tx) => {
        const intent = await writeIntent(tx, key, actor.userId, 'REFUND_REQUESTED', [dto.paymentId.toLowerCase(), dto.amount, reason]);
        if (intent.replayId) {
          const original = await tx.refundRequest.findUniqueOrThrow({
            where: { id: intent.replayId, paymentId: dto.paymentId, requesterId: actor.userId },
            select: { id: true, paymentId: true, amount: true, reason: true, status: true, requestedAt: true },
          });
          return { ...original, status: RefundRequestStatus.PENDING };
        }
        const payment = await this.lockPayment(tx, dto.paymentId);
        if (payment.status !== PaymentStatus.SUCCESS) {
          throw new ConflictException('Refund requests require a successful payment');
        }
        return createPendingRefund(tx, payment, actor.userId, amount, reason, intent);
      },
      uniqueConflict,
    );
  }

  listMyRefundRequests(actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CASHIER) throw new ForbiddenException('Only Cashiers may view their refund requests');
    return this.prisma.refundRequest.findMany({
      where: { requesterId: actor.userId },
      orderBy: { requestedAt: 'desc' },
      select: {
        id: true,
        paymentId: true,
        amount: true,
        reason: true,
        status: true,
        reviewNote: true,
        executionReference: true,
        requestedAt: true,
        reviewedAt: true,
        executedAt: true,
      },
    });
  }

  async listAllRefundRequests(actor: AuthenticatedUser) {
    this.assertManager(actor);
    return this.prisma.refundRequest.findMany({
      orderBy: { requestedAt: 'desc' },
      select: {
        id: true,
        paymentId: true,
        requesterId: true,
        reviewerId: true,
        executorId: true,
        amount: true,
        reason: true,
        status: true,
        reviewNote: true,
        executionReference: true,
        requestedAt: true,
        reviewedAt: true,
        executedAt: true,
        requester: { select: { id: true, fullName: true } },
      },
    });
  }

  async decideRefund(id: string, dto: RefundDecisionDto, actor: AuthenticatedUser) {
    this.assertManager(actor);
    if (!['APPROVED', 'REJECTED'].includes(dto.decision)) throw new UnprocessableEntityException('Invalid review decision');
    const note = dto.note.trim();
    if (!note) throw new UnprocessableEntityException('A review note is required');
    return lifecycleTransaction(this.prisma, async (tx) => {
      const { request, payment } = await this.lockRefundRequest(tx, id, actor.userId);
      if (request.status !== RefundRequestStatus.PENDING) {
        throw new ConflictException('Only pending refund requests can be reviewed');
      }
      if (payment.status !== PaymentStatus.SUCCESS) {
        throw new ConflictException('Refund request payment is no longer refundable');
      }
      if (dto.decision === 'APPROVED') await assertRefundCapacity(tx, payment, new Prisma.Decimal(0));
      const now = new Date();
      const status = dto.decision === 'APPROVED' ? RefundRequestStatus.APPROVED : RefundRequestStatus.REJECTED;
      const result = await tx.refundRequest.updateMany({
        where: { id, status: RefundRequestStatus.PENDING, requesterId: { not: actor.userId } },
        data: { status, reviewerId: actor.userId, reviewedAt: now, reviewNote: note },
      });
      if (result.count !== 1) throw new ConflictException('Refund request changed; reload and retry');
      await tx.auditLog.create({
        data: {
          userId: actor.userId,
          action: dto.decision === 'APPROVED' ? 'REFUND_APPROVED' : 'REFUND_REJECTED',
          entityName: 'refund_requests',
          entityId: id,
          oldValues: { status: RefundRequestStatus.PENDING },
          newValues: { status, note, reviewerRole: actor.role },
        },
      });
      return tx.refundRequest.findUniqueOrThrow({ where: { id } });
    });
  }

  async executeRefund(id: string, dto: ExecuteRefundDto, actor: AuthenticatedUser) {
    if (!permissionAllowedForRole('REFUND_EXECUTE', actor.role)) {
      throw new ForbiddenException('Refund execution requires an authorized operator');
    }
    const executionReference = dto.executionReference.trim();
    if (!executionReference) throw new UnprocessableEntityException('Execution reference is required');
    return lifecycleTransaction(
      this.prisma,
      async (tx) => {
        const { request, payment } = await this.lockRefundRequest(tx, id);
        if (request.status === 'EXECUTED' && request.executedAt && request.executorId === actor.userId &&
            request.executionReference === executionReference && await tx.auditLog.findFirst({
              where: { userId: actor.userId, action: 'REFUND_EXECUTED', entityName: 'refund_requests', entityId: id,
                newValues: { path: ['executionReference'], equals: executionReference } }, select: { id: true },
            })) return request;
        if (request.status !== RefundRequestStatus.APPROVED) {
          throw new ConflictException('Only approved refund requests may be executed');
        }
        if (payment.status !== PaymentStatus.SUCCESS) {
          throw new ConflictException('Refund request payment is no longer refundable');
        }
        if (!request.reviewerId || request.reviewerId === request.requesterId || !request.reviewedAt ||
            !await tx.auditLog.findFirst({ where: { action: 'REFUND_APPROVED', entityName: 'refund_requests',
              entityId: request.id, userId: request.reviewerId, newValues: { path: ['reviewerRole'], equals: 'MANAGER' } },
              select: { id: true } })) {
          throw new ConflictException('A recorded Manager approval is required');
        }
        if (payment.refunds.length) throw new ConflictException('Resolve overlapping legacy refund evidence first');
        if (payment.refundRequests.some(r => r.executionReference?.trim() === executionReference)) {
          throw new ConflictException('Execution reference already used for this payment');
        }
        await assertRefundCapacity(tx, payment, new Prisma.Decimal(0));
        const now = new Date();
        const result = await tx.refundRequest.updateMany({
          where: { id, status: RefundRequestStatus.APPROVED, executedAt: null },
          data: {
            status: RefundRequestStatus.EXECUTED,
            executorId: actor.userId,
            executedAt: now,
            executionReference,
          },
        });
        if (result.count !== 1) throw new ConflictException('Refund request was already executed or changed');
        await tx.auditLog.create({
          data: {
            userId: actor.userId,
            action: 'REFUND_EXECUTED',
            entityName: 'refund_requests',
            entityId: id,
            newValues: { amount: request.amount.toString(), executionReference },
          },
        });
        return tx.refundRequest.findUniqueOrThrow({ where: { id } });
      },
    );
  }

  // Use the same bill -> payment order as collection and closure. Locators
  // supply lock keys only. Re-read relationships before changing evidence.
  private async lockPayment(tx: Prisma.TransactionClient, id: string) {
    const located = await tx.payment.findUnique({ where: { id }, select: { billId: true } });
    if (!located) throw new NotFoundException('Payment not found');
    await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "bills" WHERE "id" = ${located.billId}::uuid FOR UPDATE`);
    await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "payments" WHERE "id" = ${id}::uuid
      AND "bill_id" = ${located.billId}::uuid FOR UPDATE`);
    const payment = await tx.payment.findUnique({
      where: { id }, select: { id: true, billId: true, ...receiptSelect },
    });
    if (!payment || payment.billId !== located.billId) throw new ConflictException('Payment changed');
    collections([payment]);
    return payment;
  }

  private async lockRefundRequest(tx: Prisma.TransactionClient, id: string, reviewerId?: string) {
    const located = await tx.refundRequest.findUnique({
      where: { id }, select: { paymentId: true, requesterId: true },
    });
    if (!located) throw new NotFoundException('Refund request not found');
    if (reviewerId && located.requesterId === reviewerId) {
      throw new ForbiddenException('A requester cannot approve or reject their own refund request');
    }
    const payment = await this.lockPayment(tx, located.paymentId);
    await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "refund_requests" WHERE "id" = ${id}::uuid
      AND "payment_id" = ${payment.id}::uuid FOR UPDATE`);
    const request = await tx.refundRequest.findUnique({ where: { id } });
    if (!request || request.paymentId !== payment.id || request.requesterId !== located.requesterId) {
      throw new ConflictException('Refund request changed');
    }
    return { request, payment };
  }

  private assertManager(actor: AuthenticatedUser) {
    if (actor.role !== RoleName.MANAGER) throw new ForbiddenException('Refund review requires Manager access');
  }
}
