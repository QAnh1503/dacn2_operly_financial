import { describe, expect, it } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import { digest } from '../payment-evidence.js';
import { assessDepositRefund, type CancellationEvidence, type DepositReceipt } from '../reservation-deposit-evidence.js';

const decimal = (amount: number) => new Prisma.Decimal(amount);
const booking: CancellationEvidence = {
  id: 'booking', customerId: 'owner', status: 'CANCELLED', tableId: null, hasSession: false,
  reservationTime: new Date('2026-12-17T03:00:00+07:00'),
  cancellation: { actorId: 'owner', role: 'CUSTOMER', from: 'PENDING', checkedAt: new Date('2026-12-16T22:00:00+07:00') },
  depositStatus: 'PAID', depositAmount: decimal(200000),
};
const cash: DepositReceipt = {
  id: 'payment', reservationId: booking.id, billId: null, depositOperationId: 'op', cashierId: 'cashier',
  status: 'SUCCESS', paymentMethod: 'CASH', amountPaid: decimal(250000), changeAmount: decimal(50000),
  transactionCode: null, transferVerifiedById: null, transferVerifiedAt: null, transferVerificationNote: null,
  refunds: [], refundRequests: [],
};
const submission = { reservationId: booking.id, account: digest('destination'), transaction: digest('tx'),
  amountPaid: '200000', currency: 'VND' };
const transfer: DepositReceipt = {
  ...cash, paymentMethod: 'BANK_TRANSFER', amountPaid: decimal(200000), changeAmount: decimal(0),
  transactionCode: 'tx', transferVerifiedById: 'manager', transferVerifiedAt: new Date('2026-12-16T12:00:00Z'),
  transferVerificationNote: JSON.stringify({ ...submission, source: 'BANK_STATEMENT', bankStatus: 'CREDITED',
    amount: '200000.00', reference: digest('statement') }), submission,
};

describe('proposal only · reservation deposit evidence', () => {
  it('proposes 100% after cash change at exactly five hours, without a fee or side effects on replay', () => {
    const before = JSON.stringify([booking, cash]);
    const proposal = { kind: 'PROPOSE', requests: [{ paymentId: cash.id, amount: decimal(200000) }] };
    expect(assessDepositRefund(booking, [cash])).toEqual(proposal);
    expect(assessDepositRefund(booking, [cash])).toEqual(proposal);
    expect(JSON.stringify([booking, cash])).toBe(before);
  });

  it.each<Partial<CancellationEvidence>>([
    { cancellation: { ...booking.cancellation, checkedAt: new Date(booking.cancellation.checkedAt.getTime() + 1) } },
    { cancellation: { ...booking.cancellation, actorId: 'stranger' } },
    { cancellation: { ...booking.cancellation, role: 'MANAGER' } },
    { cancellation: { ...booking.cancellation, from: 'CONFIRMED' } },
    { status: 'PENDING' }, { hasSession: true }, { tableId: 'allocated' },
  ])('requires a successful eligible owner cancellation %j', fields => {
    expect(assessDepositRefund({ ...booking, ...fields }, [cash]).kind).toBe('INELIGIBLE');
  });

  it('flags an unlinked paid deposit even with identical amounts and circumstantial evidence', () => {
    const other = { ...cash, billId: 'bill', reservationId: null, customerId: booking.customerId,
      createdAt: booking.cancellation.checkedAt, description: booking.id };
    for (const rows of [[], [other], [{ ...cash, reservationId: 'another' }]]) {
      expect(assessDepositRefund(booking, rows)).toEqual({ kind: 'REVIEW', reason: 'UNLINKED_PAID' });
    }
  });

  it.each<Partial<DepositReceipt>>([
    { billId: 'both' }, { reservationId: null }, { id: '' }, { depositOperationId: null },
    { changeAmount: decimal(-1) }, { amountPaid: decimal(50000) }, { amountPaid: decimal(200000) },
    { status: 'PENDING' }, { status: 'FAILED' }, { status: 'REFUNDED' }, { paymentMethod: 'MOMO' },
    { refunds: [{ amount: decimal(1) }] },
  ])('never proposes a refund on missing or contradictory evidence %j', fields => {
    expect(assessDepositRefund(booking, [{ ...cash, ...fields }]).kind).toBe('REVIEW');
  });

  it('does not treat a required deposit or a pending or failed attempt as collected', () => {
    const unpaid = { ...booking, depositStatus: 'PENDING' as const };
    for (const status of ['PENDING', 'FAILED'] as const) {
      expect(assessDepositRefund(unpaid, [{ ...cash, status }])).toEqual({ kind: 'NO_COLLECTION' });
    }
    expect(assessDepositRefund({ ...unpaid, depositAmount: decimal(0) }, []).kind).toBe('NO_COLLECTION');
    expect(assessDepositRefund(unpaid, [cash]).kind).toBe('REVIEW');
  });

  it('uses distinct captures only and refuses duplicates or a still-pending payment', () => {
    const first = { ...cash, amountPaid: decimal(150000) };
    const second = { ...first, id: 'second', depositOperationId: 'other' };
    expect(assessDepositRefund(booking, [first, second])).toEqual({ kind: 'PROPOSE', requests: [
      { paymentId: first.id, amount: decimal(100000) }, { paymentId: second.id, amount: decimal(100000) },
    ] });
    for (const extra of [first, { ...first, id: 'other' }, { ...second, id: first.id }]) {
      expect(assessDepositRefund(booking, [first, extra])).toEqual({ kind: 'REVIEW', reason: 'DUPLICATE' });
    }
    expect(assessDepositRefund(booking, [cash, { ...second, status: 'PENDING' }]).kind).toBe('REVIEW');
  });

  it.each(['PENDING', 'APPROVED', 'REJECTED', 'EXECUTED'] as const)('does not recreate a %s request', status => {
    const request = { status, amount: booking.depositAmount,
      executedAt: status === 'EXECUTED' ? new Date() : null, executionReference: status === 'EXECUTED' ? 'ref' : null };
    expect(assessDepositRefund(booking, [{ ...cash, refundRequests: [request] }]))
      .toEqual({ kind: 'REVIEW', reason: 'HISTORY' });
  });

  it('requires independent bank credit matching the original submission and reservation', () => {
    expect(assessDepositRefund(booking, [transfer]).kind).toBe('PROPOSE');
    for (const fields of [
      { transferVerifiedById: cash.cashierId }, { transferVerificationNote: null }, { submission: undefined },
      { submission: { ...submission, account: digest('other') } }, { submission: { ...submission, reservationId: 'other' } },
    ]) expect(assessDepositRefund(booking, [{ ...transfer, ...fields }]).kind).toBe('REVIEW');
  });

  it('does not ignore a credit on a failed attempt when another payment matches the deposit', () => {
    const failed = { ...transfer, id: 'failed', depositOperationId: 'other', status: 'FAILED' as const };
    expect(assessDepositRefund(booking, [cash, failed]).kind).toBe('REVIEW');
    const rejected = { ...failed, transferVerificationNote: JSON.stringify({
      ...JSON.parse(transfer.transferVerificationNote!), bankStatus: 'REJECTED',
    }) };
    expect(assessDepositRefund(booking, [cash, rejected])).toEqual({
      kind: 'PROPOSE', requests: [{ paymentId: cash.id, amount: booking.depositAmount }],
    });
  });

  it('does not double count a transfer code under another payment and operation ID', () => {
    const duplicate = { ...transfer, id: 'other-payment', depositOperationId: 'other' };
    expect(assessDepositRefund({ ...booking, depositAmount: decimal(400000) }, [transfer, duplicate]))
      .toEqual({ kind: 'REVIEW', reason: 'DUPLICATE' });
  });
});
