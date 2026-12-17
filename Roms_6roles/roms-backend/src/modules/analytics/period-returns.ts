import type { Prisma } from '../../generated/prisma/client.js';
import { collections, inconsistent, receiptSelect } from '../finance/payment-evidence.js';

// Legacy returns use createdAt. An approval is never an outflow. Check overlap
// in both directions, even when the two recorded dates fall in different periods.
export async function periodReturns(
  db: Pick<Prisma.TransactionClient, 'refund' | 'refundRequest'>,
  period: { gte: Date; lt: Date },
) {
  const [legacy, executed] = await Promise.all([
    db.refund.findMany({
      where: { createdAt: period },
      select: { createdAt: true, amount: true, payment: { select: { paymentMethod: true } } },
    }),
    db.refundRequest.findMany({
      where: { status: 'EXECUTED', OR: [
        { executedAt: period }, { executedAt: null },
        { payment: { refunds: { some: { createdAt: period } } } },
      ] },
      select: { executedAt: true, executionReference: true, amount: true, payment: { select: receiptSelect } },
    }),
  ]);
  if (legacy.some(r => !r.amount.isFinite() || r.amount.lte(0))) inconsistent();
  const returns = executed.map(r => {
    if (!r.executedAt || !r.executionReference?.trim() || r.payment.refunds.length ||
        !['SUCCESS','REFUNDED'].includes(r.payment.status) ||
        !r.amount.isFinite() || r.amount.lte(0)) inconsistent();
    collections([r.payment]);
    return { createdAt: r.executedAt, amount: r.amount, payment: { paymentMethod: r.payment.paymentMethod } };
  });
  return [...legacy, ...returns];
}
