import { ConflictException } from '@nestjs/common';
import { Prisma, type Reservation } from '../../generated/prisma/client.js';
import { collections, digest, type Receipt } from './payment-evidence.js';

// Proposal only. These fields cannot be selected from today's Payment model.
// The caller must supply the complete locked snapshot, never a customer DTO.
export type DepositReceipt = Receipt & {
  id: string;
  billId: string | null;
  reservationId: string | null;
  depositOperationId: string | null;
  // Unique BANK_TRANSFER_SUBMITTED audit for this payment and its cashier.
  submission?: {
    reservationId: string;
    account: string;
    transaction: string;
    amountPaid: string;
    currency: string;
  };
};

export type CancellationEvidence = Pick<Reservation,
  'id' | 'customerId' | 'reservationTime' | 'depositAmount' | 'depositStatus' | 'status' | 'tableId'
> & {
  hasSession: boolean;
  // The successful owner transition, including the original eligibility instant.
  cancellation: { actorId: string; role: string; from: string; checkedAt: Date };
};

type Assessment =
  | { kind: 'INELIGIBLE' | 'NO_COLLECTION' }
  | { kind: 'REVIEW'; reason: 'UNLINKED_PAID' | 'OWNERSHIP' | 'DUPLICATE' | 'HISTORY' | 'EVIDENCE' }
  | { kind: 'PROPOSE'; requests: { paymentId: string; amount: Prisma.Decimal }[] };

function matchesSubmission(p: DepositReceipt) {
  if (p.paymentMethod === 'CASH') {
    return p.transactionCode === null && p.transferVerifiedAt === null &&
      p.transferVerifiedById === null && p.transferVerificationNote === null && !p.submission;
  }
  if (p.paymentMethod !== 'BANK_TRANSFER' || !p.submission || !p.transactionCode?.trim() ||
      p.transferVerifiedById === p.cashierId || !p.changeAmount.isZero() ||
      !p.transferVerifiedById?.trim() || !Number.isFinite(p.transferVerifiedAt?.getTime())) return false;
  // collections() verifies credits but skips failed attempts. A conflicting
  // credit on a failed row makes the complete snapshot unsafe to use.
  let evidence;
  try {
    evidence = JSON.parse(p.transferVerificationNote ?? '');
  } catch {
    return false;
  }
  if (p.status === 'FAILED' && (!['BANK_HISTORY', 'BANK_STATEMENT'].includes(evidence?.source) ||
      !['FAILED', 'REJECTED', 'REVERSED'].includes(evidence.bankStatus) ||
      evidence.currency !== 'VND' || evidence.amount !== p.amountPaid.toFixed(2) ||
      evidence.transaction !== digest(p.transactionCode) || !/^[0-9a-f]{64}$/.test(evidence.reference) ||
      !/^[0-9a-f]{64}$/.test(evidence.account))) return false;
  const s = p.submission;
  return s.reservationId === p.reservationId && s.currency === 'VND' &&
    s.amountPaid === p.amountPaid.toString() && s.account === evidence.account &&
    s.transaction === evidence.transaction;
}

// Pure assessment, never a refund request, approval, execution or replay authority.
export function assessDepositRefund(r: CancellationEvidence, payments: readonly DepositReceipt[]): Assessment {
  const event = r.cancellation;
  const lead = r.reservationTime.getTime() - event.checkedAt.getTime();
  if (!r.id.trim() || !r.customerId.trim() || r.status !== 'CANCELLED' || event.from !== 'PENDING' ||
      event.role !== 'CUSTOMER' || event.actorId !== r.customerId || r.tableId !== null || r.hasSession ||
      !Number.isFinite(lead) || lead < 5 * 60 * 60 * 1000) return { kind: 'INELIGIBLE' };

  if (r.depositStatus === 'PAID' && !payments.some(p => p.reservationId === r.id && p.billId === null)) {
    return { kind: 'REVIEW', reason: 'UNLINKED_PAID' };
  }
  const ids = new Set<string>(), operations = new Set<string>(), transactions = new Set<string>();
  const requests = [];
  for (const p of payments) {
    if (p.reservationId !== r.id || p.billId !== null || !p.id.trim() || !p.depositOperationId?.trim()) {
      return { kind: 'REVIEW', reason: 'OWNERSHIP' };
    }
    const code = p.transactionCode?.trim();
    if (ids.has(p.id) || operations.has(p.depositOperationId) || (code && transactions.has(code))) {
      return { kind: 'REVIEW', reason: 'DUPLICATE' };
    }
    ids.add(p.id);
    operations.add(p.depositOperationId);
    if (code) transactions.add(code);
    // A prior decision (including rejection) must never trigger another automatic request.
    if (p.refundRequests.length || p.refunds.length || p.status === 'REFUNDED') {
      return { kind: 'REVIEW', reason: 'HISTORY' };
    }
    if (!p.cashierId.trim() || !p.amountPaid.isFinite() || p.amountPaid.lte(0)) {
      return { kind: 'REVIEW', reason: 'EVIDENCE' };
    }
    if (p.status === 'FAILED') {
      if (!matchesSubmission(p)) return { kind: 'REVIEW', reason: 'EVIDENCE' };
      continue;
    }
    try {
      const { captured } = collections([p]);
      if (p.status === 'PENDING') continue;
      if (p.status !== 'SUCCESS' || !matchesSubmission(p)) {
        return { kind: 'REVIEW', reason: 'EVIDENCE' };
      }
      requests.push({ paymentId: p.id, amount: captured });
    } catch (error) {
      if (!(error instanceof ConflictException)) throw error;
      return { kind: 'REVIEW', reason: 'EVIDENCE' };
    }
  }

  if (!r.depositAmount.isFinite() || r.depositAmount.lt(0)) return { kind: 'REVIEW', reason: 'EVIDENCE' };
  if (!requests.length && r.depositStatus === 'PENDING') return { kind: 'NO_COLLECTION' };
  const total = requests.reduce((sum, request) => sum.plus(request.amount), new Prisma.Decimal(0));
  if (r.depositStatus !== 'PAID' || total.lte(0) || !total.eq(r.depositAmount) ||
      payments.some(p => p.status === 'PENDING')) return { kind: 'REVIEW', reason: 'EVIDENCE' };
  return { kind: 'PROPOSE', requests };
}
