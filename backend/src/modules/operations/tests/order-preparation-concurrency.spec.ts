import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { OrderItemStatus, OrderStatus, RoleName } from '../../../generated/prisma/enums.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { WorkflowsService } from '../../workflows/workflows.service.js';
import { OperationsService } from '../operations.service.js';

const customer: AuthenticatedUser = {
  userId: 'customer-id', role: RoleName.CUSTOMER, email: null, phone: 'n/a', fullName: 'Customer',
};
const chef = { ...customer, userId: 'chef-id', role: RoleName.CHEF };

// A deterministic transaction/row-lock simulation, not a PostgreSQL concurrency test.
function fixture() {
  let state = { order: OrderStatus.CREATED as OrderStatus, item: OrderItemStatus.PENDING as OrderItemStatus };
  let tail = Promise.resolve();
  let releaseFirst!: () => void;
  let signalFirst!: () => void;
  const firstLocked = new Promise<void>((resolve) => { signalFirst = resolve; });
  const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });
  let locks = 0;
  let holdFirst = false;
  let failParent = false;
  let failItem = false;
  const events: string[] = [];
  const parentWrites = vi.fn();
  const itemWrites = vi.fn();
  const order = () => ({
    id: 'order-id', customerId: customer.userId, status: state.order,
    orderItems: [{ itemStatus: state.item }], session: { bills: [] },
  });
  const item = () => ({ id: 'item-id', menuItemId: 'dish', quantity: 1, orderId: 'order-id', itemStatus: state.item });
  const prisma = {
    $transaction: vi.fn(async (callback: (tx: unknown) => Promise<unknown>) => {
      let release: (() => void) | undefined;
      let snapshot: typeof state | undefined;
      const tx = {
        $queryRaw: vi.fn(async (sql: { strings: readonly string[] }) => {
          expect(sql.strings.join('?')).toContain('FROM "orders"');
          expect(sql.strings.join('?')).toContain('FOR UPDATE');
          const previous = tail;
          tail = new Promise<void>((resolve) => { release = resolve; });
          await previous;
          snapshot = { ...state };
          events.push('lock');
          locks++;
          if (holdFirst && locks === 1) { signalFirst(); await firstGate; }
          return [{ id: 'order-id' }];
        }),
        order: {
          findUnique: vi.fn(async () => { events.push('read-parent'); return order(); }),
          findUniqueOrThrow: vi.fn(async () => order()),
          updateMany: vi.fn(async ({ data }: { data: { status: OrderStatus } }) => {
            parentWrites(data);
            if (failParent) return { count: 0 };
            state.order = data.status;
            events.push('write-parent');
            return { count: 1 };
          }),
        },
        recipe: { findMany: async () => [] },
        orderItem: {
          findUnique: vi.fn(async () => item()),
          findUniqueOrThrow: vi.fn(async () => item()),
          updateMany: vi.fn(async ({ data }: { data: { itemStatus: OrderItemStatus } }) => {
            itemWrites(data);
            if (failItem) return { count: 0 };
            state.item = data.itemStatus;
            events.push('write-item');
            return { count: 1 };
          }),
        },
        auditLog: { create: vi.fn() },
      };
      try { return await callback(tx); }
      catch (error) { if (snapshot) state = snapshot; throw error; }
      finally { release?.(); }
    }),
  };
  const db = prisma as unknown as PrismaService;
  return {
    operations: new OperationsService(db), workflows: new WorkflowsService(db),
    state: () => state, events, parentWrites, itemWrites, firstLocked, releaseFirst,
    pauseFirst: () => { holdFirst = true; },
    rejectParent: () => { failParent = true; },
    rejectItem: () => { failItem = true; },
    cancelInitially: () => { state.order = OrderStatus.CANCELLED; },
  };
}

describe('Cancellation and preparation parent-order lock protocol', () => {
  it('rejects preparation when cancellation wins the lock first', async () => {
    const f = fixture(); f.pauseFirst();
    const cancellation = f.operations.cancelOwnOrder('order-id', customer);
    await f.firstLocked;
    const preparation = f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, chef);
    const outcomes = Promise.allSettled([cancellation, preparation]);
    f.releaseFirst();
    const [cancelled, prepared] = await outcomes;
    expect(cancelled.status).toBe('fulfilled');
    expect(prepared).toMatchObject({ status: 'rejected', reason: expect.any(ConflictException) });
    expect(f.state()).toEqual({ order: OrderStatus.CANCELLED, item: OrderItemStatus.PENDING });
    expect(f.itemWrites).not.toHaveBeenCalled();
    expect(f.events).toEqual(['lock', 'read-parent', 'write-parent', 'lock', 'read-parent']);
  });

  it('rejects cancellation when preparation wins the lock first', async () => {
    const f = fixture(); f.pauseFirst();
    const preparation = f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, chef);
    await f.firstLocked;
    const cancellation = f.operations.cancelOwnOrder('order-id', customer);
    const outcomes = Promise.allSettled([preparation, cancellation]);
    f.releaseFirst();
    const [prepared, cancelled] = await outcomes;
    expect(prepared.status).toBe('fulfilled');
    expect(cancelled).toMatchObject({ status: 'rejected', reason: expect.any(ConflictException) });
    expect(f.state()).toEqual({ order: OrderStatus.IN_PROGRESS, item: OrderItemStatus.COOKING });
    expect(f.events).toEqual(['lock', 'read-parent', 'write-parent', 'write-item', 'lock', 'read-parent']);
  });

  it('never gives a cancelled order a COOKING item', async () => {
    const f = fixture(); f.cancelInitially();
    await expect(f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, chef)).rejects.toBeInstanceOf(ConflictException);
    expect(f.itemWrites).not.toHaveBeenCalled();
    expect(f.parentWrites).not.toHaveBeenCalled();
  });

  it('does not change an item when its parent transition is rejected', async () => {
    const f = fixture(); f.rejectParent();
    await expect(f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, chef)).rejects.toBeInstanceOf(ConflictException);
    expect(f.itemWrites).not.toHaveBeenCalled();
    expect(f.state()).toEqual({ order: OrderStatus.CREATED, item: OrderItemStatus.PENDING });
  });

  it('rolls back the parent transition when the item transition fails', async () => {
    const f = fixture(); f.rejectItem();
    await expect(f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, chef)).rejects.toBeInstanceOf(ConflictException);
    expect(f.state()).toEqual({ order: OrderStatus.CREATED, item: OrderItemStatus.PENDING });
  });

  it('preserves cancellation ownership checks after locking', async () => {
    const f = fixture();
    await expect(f.operations.cancelOwnOrder('order-id', { ...customer, userId: 'other-id' })).rejects.toBeInstanceOf(NotFoundException);
    expect(f.parentWrites).not.toHaveBeenCalled();
  });

  it('preserves kitchen role restrictions before starting a transaction', async () => {
    const f = fixture();
    await expect(f.workflows.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, { ...chef, role: RoleName.WAITER })).rejects.toBeInstanceOf(ForbiddenException);
    expect(f.events).toEqual([]);
  });
});
