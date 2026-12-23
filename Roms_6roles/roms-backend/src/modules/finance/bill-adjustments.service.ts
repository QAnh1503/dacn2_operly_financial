import { MAX_MONEY, assertNumber } from '../numeric.js';
import { ConflictException, ForbiddenException, Injectable, NotFoundException, Optional, UnprocessableEntityException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { Prisma, RoleName, type Promotion } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';
import { lifecycleTransaction, lockSession } from '../operations/lifecycle-locks.js';
import type { DiscountDecisionDto, DiscountRequestDto, SplitBillDto } from './dto/finance.dto.js';

const invalid = (message: string) => new UnprocessableEntityException(message);
const zero = () => new Prisma.Decimal(0);
function money(n: number) {
  if (!Number.isFinite(n) || n < 0 || n > MAX_MONEY || new Prisma.Decimal(n).decimalPlaces() > 2) throw invalid('Invalid monetary value');
  return new Prisma.Decimal(n);
}

export function promotionDiscount(promo: Promotion | null, subtotal: Prisma.Decimal) {
  const now = new Date();
  if (!promo?.isActive || promo.startDate > now || promo.endDate < now) throw invalid('Promotion is missing, inactive, or outside its valid dates');
  if (promo.minOrderAmount && subtotal.lt(promo.minOrderAmount)) throw invalid('Order does not meet the promotion minimum');
  if ((promo.discountPercent == null) === (promo.discountAmount == null)) throw invalid('Promotion must specify exactly one discount');
  if (promo.discountPercent != null) assertNumber(promo.discountPercent, 0.01, 100, 2);
  let amount = promo.discountPercent != null ? subtotal.mul(promo.discountPercent).div(100) : promo.discountAmount!;
  if (promo.maxDiscount && amount.gt(promo.maxDiscount)) amount = promo.maxDiscount;
  if (!amount.isFinite() || amount.lte(0)) throw invalid('Invalid promotion value');
  const rounded = Prisma.Decimal.min(amount, subtotal).toDecimalPlaces(2);
  if (rounded.lte(0) || rounded.gte(subtotal)) throw invalid('Promotion must leave a positive amount due');
  return rounded;
}

const billFields = {
  id: true, sessionId: true, status: true, subtotalAmount: true, discountAmount: true,
  finalAmount: true, promotionId: true, session: { select: { status: true } },
  _count: { select: { payments: true } },
} satisfies Prisma.BillSelect;
type Bill = Prisma.BillGetPayload<{ select: typeof billFields }>;
type Tx = Prisma.TransactionClient;
const request = 'BILL_DISCOUNT_REQUESTED';
const decision = 'BILL_DISCOUNT_DECIDED';
const applied = 'BILL_DISCOUNT_APPLIED';
const fields = { id: true, action: true, entityId: true, userId: true, createdAt: true, newValues: true } as const;
type Event = Prisma.AuditLogGetPayload<{ select: typeof fields }>;

function values(event: Event) {
  if (!event.newValues || Array.isArray(event.newValues) || typeof event.newValues !== 'object') {
    throw new ConflictException('Incomplete adjustment audit');
  }
  return event.newValues;
}

// The request audit ID is the immutable request key. Never infer order from
// timestamps: two events can have the same PostgreSQL transaction timestamp.
export function discountHistory(events: Event[]) {
  const byRequest = new Map<string, { review?: Event; application?: Event }>();
  for (const event of events) {
    if (event.action !== decision && event.action !== applied) continue;
    const id = values(event).requestId;
    if (typeof id !== 'string') throw new ConflictException('Missing discount request link');
    const pair = byRequest.get(id) ?? {};
    const key = event.action === decision ? 'review' : 'application';
    if (pair[key]) throw new ConflictException('Conflicting discount history');
    pair[key] = event;
    byRequest.set(id, pair);
  }
  return events.filter(e => e.action === request).map(e => {
    const { review, application } = byRequest.get(e.id) ?? {};
    const outcome = review ? values(review).decision : 'PENDING';
    if ((review && (review.entityId !== e.entityId || !review.userId || review.userId === e.userId ||
        (outcome !== 'APPROVED' && outcome !== 'REJECTED'))) ||
        (application && (application.entityId !== e.entityId || outcome !== 'APPROVED'))) {
      throw new ConflictException('Invalid discount history');
    }
    return { id: e.id, billId: e.entityId, requestedBy: e.userId, requestedAt: e.createdAt,
      terms: values(e), status: application ? 'APPLIED' : outcome,
      review: review ?? null, application: application ?? null };
  });
}

function role(user: AuthenticatedUser, ...roles: RoleName[]) {
  if (!roles.includes(user.role)) throw new ForbiddenException('Unauthorized bill operation');
}

@Injectable()
export class BillAdjustmentsService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly realtime?: RealtimeGateway,
  ) {}

  async eligiblePromotions(sessionId: string, actor: AuthenticatedUser) {
    role(actor, RoleName.CASHIER);
    const session = await this.prisma.diningSession.findUnique({
      where: { id: sessionId },
      select: { id: true, status: true },
    });
    if (!session) throw new NotFoundException('Dining session not found');
    if (session.status !== 'OPEN' && session.status !== 'PAYING') {
      return { subtotal: '0.00', promotions: [] };
    }

    const bills = await this.prisma.bill.findMany({
      where: { sessionId, status: { not: 'VOIDED' } },
      select: {
        id: true,
        status: true,
        subtotalAmount: true,
        promotionId: true,
        discountAmount: true,
        _count: { select: { payments: true } },
      },
    });
    if (bills.length > 1) return { subtotal: '0.00', promotions: [] };
    const bill = bills[0];
    const subtotal = bill?.subtotalAmount ?? (await this.prisma.orderItem.findMany({
      where: { order: { sessionId, status: { not: 'CANCELLED' } }, itemStatus: 'SERVED' },
      select: { quantity: true, unitPrice: true },
    })).reduce(
      (sum, line) => sum.plus(line.unitPrice.mul(line.quantity)),
      zero(),
    );
    if (!subtotal.gt(0)) return { subtotal: subtotal.toFixed(2), promotions: [] };
    if (bill && (bill.status !== 'UNPAID' || bill.promotionId || !bill.discountAmount.isZero() || bill._count.payments)) {
      return { subtotal: subtotal.toFixed(2), promotions: [] };
    }
    if (bill) {
      const events = await this.prisma.auditLog.findMany({
        where: { entityName: 'bills', entityId: bill.id, action: { in: [request, decision, applied, 'BILL_SPLIT_CHILD'] } },
        select: fields,
      });
      if (events.some(event => event.action === 'BILL_SPLIT_CHILD' && values(event).discountAllocated) ||
          discountHistory(events).some(item => item.status !== 'REJECTED')) {
        return { subtotal: subtotal.toFixed(2), promotions: [] };
      }
    }

    const now = new Date();
    const promotions = await this.prisma.promotion.findMany({
      where: { isActive: true, startDate: { lte: now }, endDate: { gte: now } },
      orderBy: [{ endDate: 'asc' }, { code: 'asc' }],
      select: {
        id: true,
        code: true,
        description: true,
        discountPercent: true,
        discountAmount: true,
        maxDiscount: true,
        minOrderAmount: true,
        startDate: true,
        endDate: true,
        isActive: true,
      },
    });
    return {
      subtotal: subtotal.toFixed(2),
      promotions: promotions.flatMap(promotion => {
        try {
          const discount = promotionDiscount(promotion as Promotion, subtotal);
          return [{
            id: promotion.id,
            code: promotion.code,
            description: promotion.description,
            discountAmount: discount.toFixed(2),
            finalAmount: subtotal.minus(discount).toFixed(2),
            minOrderAmount: promotion.minOrderAmount?.toFixed(2) ?? null,
            startDate: promotion.startDate,
            endDate: promotion.endDate,
          }];
        } catch {
          return [];
        }
      }),
    };
  }

  private change<T>(id: string, actor: AuthenticatedUser, permission: 'BILL_CREATE' | 'PROMOTION_MANAGE',
    work: (tx: Tx, bill: Bill, events: Event[]) => Promise<T>) {
    const required = permission === 'BILL_CREATE' ? RoleName.CASHIER : RoleName.MANAGER;
    role(actor, required);
    return lifecycleTransaction(this.prisma, async tx => {
      const [authorized] = await tx.$queryRaw<{ id: string }[]>(Prisma.sql`
        SELECT u.id FROM users u JOIN roles r ON u.role_id=r.id
          JOIN role_permissions rp ON rp.role_id=r.id JOIN permissions p ON p.id=rp.permission_id
        WHERE u.id=${actor.userId}::uuid AND u.is_active AND r.name::text=${required} AND p.code=${permission}
        FOR SHARE OF u, rp`);
      if (!authorized) throw new ForbiddenException('Current bill permission required');
      const located = await tx.bill.findUnique({ where: { id }, select: { sessionId: true } });
      if (!located) throw new NotFoundException('Bill not found');
      await lockSession(tx, located.sessionId);
      await tx.$queryRaw(Prisma.sql`SELECT id FROM bills WHERE id=${id}::uuid FOR UPDATE`);
      const bill = await tx.bill.findUnique({ where: { id }, select: billFields });
      if (!bill || bill.sessionId !== located.sessionId || bill.session.status !== 'PAYING' ||
          bill.status !== 'UNPAID' || bill._count.payments || !bill.finalAmount.gt(0) ||
          !bill.subtotalAmount.minus(bill.discountAmount).eq(bill.finalAmount)) {
        throw new ConflictException('Adjustments require an unpaid bill before payment in a paying session');
      }
      const events = await tx.auditLog.findMany({
        where: { entityName: 'bills', entityId: bill.id, action: { in: [request, decision, applied, 'BILL_SPLIT_CHILD'] } },
        select: fields,
      });
      return work(tx, bill, events);
    });
  }

  private record(tx: Tx, bill: Bill, actor: AuthenticatedUser, action: string, newValues: Prisma.InputJsonObject) {
    return tx.auditLog.create({ data: { action, entityName: 'bills', entityId: bill.id, userId: actor.userId,
      oldValues: { status: bill.status, finalAmount: bill.finalAmount.toFixed(2), discountAmount: bill.discountAmount.toFixed(2) },
      newValues }, select: fields });
  }

  private requireFreeDiscount(bill: Bill, events: Event[]) {
    if (events.some(e => e.action === 'BILL_SPLIT_CHILD' && values(e).discountAllocated) ||
        bill.promotionId || !bill.discountAmount.isZero() ||
        discountHistory(events).some(r => r.status !== 'REJECTED')) {
      throw new ConflictException('Bill already has a discount or an unresolved request');
    }
  }

  async request(id: string, dto: DiscountRequestDto, actor: AuthenticatedUser) {
    return this.change(id, actor, 'BILL_CREATE', async (tx, bill, events) => {
      this.requireFreeDiscount(bill, events);
      if (dto.percentage !== undefined) assertNumber(dto.percentage, 0.01, 100, 2);
      if ((dto.amount == null) === (dto.percentage == null) || !dto.reason.trim()) {
        throw invalid('Provide one discount amount or percentage and a reason');
      }
      const amount = dto.amount != null ? money(dto.amount) :
        bill.subtotalAmount.mul(money(dto.percentage!)).div(100).toDecimalPlaces(2);
      if (!amount.gt(0) || amount.gte(bill.finalAmount)) throw invalid('Discount must leave a positive amount due');
      // Advance the locked row on every transition so a stale serializable
      // snapshot must retry before it can append a competing decision.
      await tx.bill.update({ where: { id: bill.id }, data: { updatedAt: new Date() } });
      const event = await this.record(tx, bill, actor, request, {
        reason: dto.reason.trim(), percentage: dto.percentage ?? null, amount: amount.toFixed(2),
        subtotal: bill.subtotalAmount.toFixed(2),
      });
      return discountHistory([event])[0];
    });
  }

  async decide(id: string, requestId: string, dto: DiscountDecisionDto, actor: AuthenticatedUser) {
    return this.change(id, actor, 'PROMOTION_MANAGE', async (tx, bill, events) => {
      const item = discountHistory(events).find(r => r.id === requestId.toLowerCase());
      if (!item) throw new NotFoundException('Discount request not found');
      if (!item.requestedBy || item.requestedBy === actor.userId) throw new ForbiddenException('Cannot review own request');
      if (item.status !== 'PENDING') throw new ConflictException('Discount decision already recorded');
      if (!dto.reason.trim() || !['APPROVED', 'REJECTED'].includes(dto.decision)) throw invalid('Decision and reason required');
      await tx.bill.update({ where: { id: bill.id }, data: { updatedAt: new Date() } });
      return this.record(tx, bill, actor, decision, { requestId: item.id, decision: dto.decision, reason: dto.reason.trim() });
    });
  }

  async apply(id: string, requestId: string, actor: AuthenticatedUser) {
    const updated = await this.change(id, actor, 'BILL_CREATE', async (tx, bill, events) => {
      const item = discountHistory(events).find(r => r.id === requestId.toLowerCase());
      if (!item) throw new NotFoundException('Discount request not found');
      if (item.status !== 'APPROVED' || !item.requestedBy || !bill.discountAmount.isZero() || bill.promotionId ||
          item.terms.subtotal !== bill.subtotalAmount.toFixed(2) || typeof item.terms.amount !== 'string') {
        throw new ConflictException('A current unused approval for this bill is required');
      }
      const amount = new Prisma.Decimal(item.terms.amount);
      if (!amount.isFinite() || amount.lte(0) || amount.gte(bill.finalAmount) || amount.decimalPlaces() > 2) {
        throw new ConflictException('Invalid approved amount');
      }
      const finalAmount = bill.subtotalAmount.minus(amount);
      const updatedBill = await tx.bill.update({ where: { id: bill.id }, data: { discountAmount: amount, finalAmount } });
      await this.record(tx, bill, actor, applied, {
        requestId: item.id, decisionId: item.review!.id, amount: amount.toFixed(2), finalAmount: finalAmount.toFixed(2),
      });
      return updatedBill;
    });
    this.realtime?.emitBillUpdated({ billId: updated.id, sessionId: updated.sessionId, action: 'DISCOUNT_APPLIED' });
    return updated;
  }

  async promotion(id: string, code: string, actor: AuthenticatedUser) {
    const updated = await this.change(id, actor, 'BILL_CREATE', async (tx, bill, events) => {
      this.requireFreeDiscount(bill, events);
      const promotion = await tx.promotion.findUnique({ where: { code: code.trim() } });
      const amount = promotionDiscount(promotion, bill.subtotalAmount);
      const finalAmount = bill.subtotalAmount.minus(amount);
      if (!promotion || !finalAmount.gt(0)) throw invalid('Promotion must leave a positive amount due');
      const updatedBill = await tx.bill.update({ where: { id }, data: { promotionId: promotion.id, discountAmount: amount, finalAmount } });
      await this.record(tx, bill, actor, 'BILL_PROMOTION_APPLIED', { promotionId: promotion.id,
        amount: amount.toFixed(2), finalAmount: finalAmount.toFixed(2) });
      return updatedBill;
    });
    this.realtime?.emitBillUpdated({ billId: updated.id, sessionId: updated.sessionId, action: 'PROMOTION_APPLIED' });
    return updated;
  }

  async split(id: string, dto: SplitBillDto, actor: AuthenticatedUser) {
    const res = await this.change(id, actor, 'BILL_CREATE', async (tx, bill, events) => {
      if (events.some(e => e.action === 'BILL_SPLIT_CHILD') ||
          discountHistory(events).some(r => r.status === 'PENDING' || r.status === 'APPROVED') ||
          await tx.bill.count({ where: { sessionId: bill.sessionId, status: { not: 'VOIDED' } } }) !== 1) {
        throw new ConflictException('Split requires one original bill with no open discount request');
      }
      const parts = dto.parts.map(p => ({ net: money(p.amount), discount: money(p.discountAmount ?? 0) }));
      if (parts.length < 2 || parts.some(p => p.net.lte(0)) ||
          !parts.reduce((v, p) => v.plus(p.net), zero()).eq(bill.finalAmount) ||
          !parts.reduce((v, p) => v.plus(p.discount), zero()).eq(bill.discountAmount)) {
        throw invalid('Parts must allocate exactly the original net amount and discount');
      }
      await tx.bill.update({ where: { id }, data: { status: 'VOIDED' } });
      const children = [];
      for (const { net, discount } of parts) {
        const child = await tx.bill.create({ data: {
          billCode: 'BILL-' + randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase(),
          sessionId: bill.sessionId, cashierId: actor.userId, status: 'UNPAID',
          subtotalAmount: net.plus(discount), discountAmount: discount, finalAmount: net,
        } });
        await tx.auditLog.create({ data: {
          userId: actor.userId, action: 'BILL_SPLIT_CHILD', entityName: 'bills', entityId: child.id,
          newValues: { originalBillId: bill.id, discountAllocated: !bill.discountAmount.isZero() },
        } });
        children.push(child);
      }
      await this.record(tx, bill, actor, 'BILL_SPLIT', { sessionId: bill.sessionId,
        children: children.map(c => ({ id: c.id, subtotal: c.subtotalAmount.toFixed(2),
          discount: c.discountAmount.toFixed(2), net: c.finalAmount.toFixed(2) })) });
      return { originalBillId: bill.id, children };
    });
    const sessionId = res.children[0]?.sessionId ?? '';
    this.realtime?.emitBillUpdated({ billId: res.originalBillId, sessionId, action: 'SPLIT' });
    return res;
  }

  async requests(actor: AuthenticatedUser) {
    role(actor, RoleName.MANAGER);
    return discountHistory(await this.prisma.auditLog.findMany({
      where: { entityName: 'bills', action: { in: [request, decision, applied] } },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: fields,
    }));
  }
}
