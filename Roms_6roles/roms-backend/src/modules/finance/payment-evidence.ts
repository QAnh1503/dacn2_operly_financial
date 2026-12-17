import { ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { PaymentMethod, PaymentStatus, Prisma, RefundRequestStatus } from '../../generated/prisma/client.js';

export const receiptSelect = {
  status: true, amountPaid: true, changeAmount: true, paymentMethod: true, transferVerificationNote: true,
  refunds: { select: { amount: true } },
  refundRequests: { select: { status: true, amount: true, executionReference: true, executedAt: true } },
  transactionCode: true, cashierId: true, transferVerifiedById: true, transferVerifiedAt: true,
} satisfies Prisma.PaymentSelect;
export type Receipt = Prisma.PaymentGetPayload<{ select: typeof receiptSelect }>;

export function digest(value: string) {
  return createHash('sha256').update(value.trim()).digest('hex');
}

function verifiedCredit(p: Receipt) {
  try {
    const evidence = JSON.parse(p.transferVerificationNote ?? '');
    return ['BANK_HISTORY', 'BANK_STATEMENT'].includes(evidence.source) &&
      evidence.bankStatus === 'CREDITED' && evidence.currency === 'VND' &&
      evidence.amount === p.amountPaid.toFixed(2) && evidence.transaction === digest(p.transactionCode!) &&
      /^[0-9a-f]{64}$/.test(evidence.account) && /^[0-9a-f]{64}$/.test(evidence.reference);
  } catch {
    return false;
  }
}

export function inconsistent(): never {
  throw new ConflictException({ statusCode: 409, code: 'BILL_PAYMENT_HISTORY_INCONSISTENT',
    message: 'Inconsistent or incomplete payment and refund evidence' });
}

function checkPaymentHistory(payments: Receipt[]) {
  for (const p of payments) {
    if (!Object.values(PaymentStatus).includes(p.status)) inconsistent();
    if (p.status === PaymentStatus.FAILED) continue;
    if (!p.amountPaid.isFinite() || !p.changeAmount.isFinite() || p.amountPaid.lte(0) ||
        p.changeAmount.lt(0) || p.changeAmount.gte(p.amountPaid)) inconsistent();
    if (p.paymentMethod !== PaymentMethod.BANK_TRANSFER) continue;
    if (!p.transactionCode?.trim() || !p.changeAmount.isZero()) inconsistent();
    if (p.status === 'PENDING') {
      if (p.transferVerifiedById || p.transferVerifiedAt || p.transferVerificationNote) inconsistent();
    } else if (!p.transferVerifiedById || !p.transferVerifiedAt || p.transferVerifiedById === p.cashierId ||
        !verifiedCredit(p)) inconsistent();
  }
}

export function collections(payments: Receipt[]) {
  checkPaymentHistory(payments);
  let captured = new Prisma.Decimal(0), refunded = new Prisma.Decimal(0), pending = new Prisma.Decimal(0);
  let refundOpen = false;
  for (const p of payments) {
    const reserved = p.refundRequests.filter(r => r.status === 'PENDING' || r.status === 'APPROVED');
    const executed = p.refundRequests.filter(r => r.status === 'EXECUTED');
    if (p.refundRequests.some(r => !Object.values(RefundRequestStatus).includes(r.status) ||
        (r.status !== 'EXECUTED' && (r.executedAt || r.executionReference)))) inconsistent();
    if (p.status === 'FAILED' || p.status === 'PENDING') {
      if (reserved.length || executed.length || p.refunds.length) inconsistent();
      if (p.status === 'PENDING') pending = pending.plus(p.amountPaid);
      continue;
    }
    // The two histories have no shared execution key. Simultaneous entries on
    // one tender cannot reliably be classified as distinct or duplicates.
    if (executed.length && p.refunds.length) inconsistent();
    if (new Set(executed.map(r => r.executionReference?.trim())).size !== executed.length) inconsistent();
    if (executed.some(r => !r.executedAt || !r.executionReference?.trim())) inconsistent();
    const completed = [...executed, ...p.refunds];
    if (p.status === 'REFUNDED' && !completed.length) inconsistent();
    if ([...completed, ...reserved].some(r => !r.amount?.isFinite() || !r.amount.gt(0))) inconsistent();
    const amount = p.amountPaid.minus(p.changeAmount);
    const returned = completed.reduce((sum, r) => sum.plus(r.amount), new Prisma.Decimal(0));
    if (reserved.reduce((sum, r) => sum.plus(r.amount), returned).gt(amount)) inconsistent();
    captured = captured.plus(amount);
    refunded = refunded.plus(returned);
    refundOpen ||= reserved.length > 0;
  }
  return { captured, refunded, credited: captured.minus(refunded), pending, refundOpen };
}
