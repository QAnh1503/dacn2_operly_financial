import type { WriteIntent } from '../operations/write-intent.js';
import { ConflictException } from '@nestjs/common';
import { Prisma, RefundRequestStatus } from '../../generated/prisma/client.js';

type Tender = { id: string; amountPaid: Prisma.Decimal; changeAmount: Prisma.Decimal };

export async function assertRefundCapacity(
  tx: Prisma.TransactionClient,
  payment: Tender,
  additional: Prisma.Decimal,
) {
  const [legacy, requests] = await Promise.all([
    tx.refund.aggregate({ where: { paymentId: payment.id }, _sum: { amount: true } }),
    tx.refundRequest.aggregate({
      where: { paymentId: payment.id, status: { not: RefundRequestStatus.REJECTED } },
      _sum: { amount: true },
    }),
  ]);
  const refunded = (legacy._sum.amount ?? new Prisma.Decimal(0))
    .plus(requests._sum.amount ?? new Prisma.Decimal(0))
    .plus(additional);
  const captured = payment.amountPaid.minus(payment.changeAmount);
  if (captured.lte(0) || payment.changeAmount.lt(0) || refunded.gt(captured)) {
    throw new ConflictException('Cumulative refunds would exceed the successfully captured payment');
  }
}

// Callers must lock the payment and validate the origin before reserving funds.
// The request, its audit, and the initiating operation share one transaction.
export async function createPendingRefund(
  tx: Prisma.TransactionClient,
  payment: Tender,
  requesterId: string,
  amount: Prisma.Decimal,
  reason: string,
  intent: WriteIntent,
  reservationId?: string,
) {
  await assertRefundCapacity(tx, payment, amount);
  const request = await tx.refundRequest.create({
    data: { paymentId: payment.id, requesterId, amount, reason, status: RefundRequestStatus.PENDING },
    select: { id: true, paymentId: true, amount: true, reason: true, status: true, requestedAt: true },
  });
  await tx.auditLog.create({ data: {
    id: intent.id, userId: requesterId, action: 'REFUND_REQUESTED', entityName: 'refund_requests', entityId: request.id,
    newValues: { fingerprint: intent.fingerprint, paymentId: payment.id, amount: amount.toString(), reason,
      ...(reservationId ? { reservationId, origin: 'RESERVATION_CANCELLED' } : {}) },
  } });
  return request;
}
