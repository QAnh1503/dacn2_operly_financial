import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { RoleName, TableStatus } from '../../../generated/prisma/enums.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { OperationsService } from '../operations.service.js';

function makeService() {
  const prisma = {
    $queryRaw: vi.fn().mockResolvedValue([{ id: 'assignment-id' }]),
    table: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    tableWaiterAssignment: { findFirst: vi.fn(), findMany: vi.fn() },
    diningSession: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() },
    order: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), count: vi.fn() },
    user: { findUnique: vi.fn() },
    shiftAssignment: { findUnique: vi.fn() },
    menuItem: { findMany: vi.fn() },
    reservation: { findUnique: vi.fn() },
    auditLog: { create: vi.fn() },
    $transaction: vi.fn(async (callback: unknown) => {
      if (typeof callback === 'function') return callback(prisma);
      return Promise.all(callback as Promise<unknown>[]);
    }),
  };
  return { operations: new OperationsService(prisma as unknown as PrismaService), prisma };
}

const waiter: AuthenticatedUser = {
  userId: 'waiter-id',
  email: null,
  phone: 'n/a',
  fullName: 'Test Waiter',
  role: RoleName.WAITER,
};

describe('OperationsService resource scope', () => {
  it('paginates order summaries and returns the database count', async () => {
    const { operations, prisma } = makeService();
    prisma.order.findMany.mockResolvedValue([{ id: 'order-1' }]);
    prisma.order.count.mockResolvedValue(121);

    const result = await operations.listOrders(
      { ...waiter, role: RoleName.MANAGER },
      { page: 3, pageSize: 20, status: 'SERVED' } as never,
    );

    expect(prisma.order.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'SERVED' }, skip: 40, take: 20,
    }));
    expect(prisma.order.findMany.mock.calls[0]![0].select.orderItems).toBeUndefined();
    expect(result).toEqual({
      data: [{ id: 'order-1' }],
      pagination: { page: 3, pageSize: 20, total: 121, pageCount: 7 },
    });
  });

  it('retains customer scoping while allowing waiters to list all restaurant orders', async () => {
    const { operations, prisma } = makeService();
    prisma.order.findMany.mockResolvedValue([]);
    prisma.order.count.mockResolvedValue(0);

    await operations.listOrders({ ...waiter, role: RoleName.CUSTOMER }, { page: 1, pageSize: 10 } as never);
    expect(prisma.order.findMany.mock.calls[0]![0].where).toEqual({ customerId: waiter.userId });

    await operations.listOrders(waiter, { page: 1, pageSize: 10 } as never);
    expect(prisma.order.findMany.mock.calls[1]![0].where).toEqual({});
  });

  it.each([RoleName.MANAGER, RoleName.WAITER])('completes the observed cleaning cycle as %s', async role => {
    const { operations, prisma } = makeService();
    const updatedAt = new Date();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.CLEANING, updatedAt });
    await operations.updateTableStatus('table', TableStatus.AVAILABLE, { ...waiter, role }, updatedAt.toISOString());
    expect(prisma.table.update).toHaveBeenCalledTimes(1);
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it.each([undefined, '2025-01-01T00:00:00Z'])('blocks missing or outdated cleaning version %s', async version => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.CLEANING, updatedAt: new Date('2026-01-01') });
    await expect(operations.updateTableStatus('table', TableStatus.AVAILABLE, waiter, version)).rejects.toThrow();
    expect(prisma.table.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('denies non-waiter non-manager cleaning and allows unassigned waiters', async () => {
    const { operations, prisma } = makeService();
    prisma.$queryRaw.mockResolvedValue([]);
    for (const role of [RoleName.CASHIER, RoleName.ADMIN, RoleName.CHEF, RoleName.CUSTOMER]) {
      await expect(operations.updateTableStatus('table', TableStatus.AVAILABLE, { ...waiter, role })).rejects.toThrow(ForbiddenException);
    }
    expect(prisma.table.update).not.toHaveBeenCalled();
    const updatedAt = new Date();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.CLEANING, updatedAt });
    await operations.updateTableStatus('table', TableStatus.AVAILABLE, waiter, updatedAt.toISOString());
    expect(prisma.table.update).toHaveBeenCalledTimes(1);
  });

  it('rejects manual cleaning while a session is open', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.OCCUPIED });
    prisma.diningSession.findFirst.mockResolvedValue({ id: 'active' });
    await expect(operations.updateTableStatus('table', TableStatus.CLEANING, waiter)).rejects.toThrow('closed before cleaning');
    expect(prisma.table.update).not.toHaveBeenCalled();
  });

  it('allows any waiter to open a dining session without an assignment record', async () => {
    const { operations, prisma } = makeService();
    prisma.$queryRaw.mockResolvedValue([{ id: 'table' }]);
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.AVAILABLE, capacity: 4 });
    prisma.diningSession.create.mockResolvedValue({ id: 'session-id' });
    await expect(operations.createSession({ tableId: 'table' }, waiter)).resolves.toMatchObject({ id: 'session-id' });
    expect(prisma.diningSession.create).toHaveBeenCalledTimes(1);
  });

  it.each([
    { tableId: 'table', status: 'CANCELLED', diningSession: null },
    { tableId: 'table', status: 'PENDING', diningSession: null },
    { tableId: 'other', status: 'CONFIRMED', diningSession: null },
    { tableId: 'table', status: 'CONFIRMED', diningSession: { id: 'prior' } },
  ])('rejects ineligible reservation under the table lock %j', async booking => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.AVAILABLE });
    prisma.reservation.findUnique.mockResolvedValue(booking);
    await expect(operations.createSession({ tableId: 'table', reservationId: 'booking' }, waiter))
      .rejects.toThrow(/Reservation/);
    const calls = prisma.$queryRaw.mock.calls.map(([sql]) => sql);
    expect(calls.map(sql => sql.sql)).toEqual([
      expect.stringContaining('FROM "tables"'), expect.stringContaining('FROM "reservations"'),
    ]);
    expect(calls[1].values).toEqual(['booking', 'table']);
    expect(calls[1].sql).toContain('FOR UPDATE');
    expect(prisma.diningSession.create).not.toHaveBeenCalled();
    expect(prisma.table.update).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('keeps confirmed, allocated and unused reservations eligible', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.AVAILABLE });
    prisma.reservation.findUnique.mockResolvedValue({ tableId: 'table', status: 'CONFIRMED', diningSession: null });
    prisma.diningSession.create.mockResolvedValue({ id: 'session' });
    await operations.createSession({ tableId: 'table', reservationId: 'booking' }, waiter);
    expect(prisma.diningSession.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ tableId: 'table', reservationId: 'booking' }),
    }));
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('allows any waiter to place staff orders on an open session without an assignment lock', async () => {
    const { operations, prisma } = makeService();
    prisma.diningSession.findUnique.mockResolvedValue({ tableId: 'table', status: 'OPEN', table: { status: 'OCCUPIED' } });
    await expect(operations.createStaffOrder({ sessionId: 'session', items: [] }, waiter)).rejects.toThrow('At least one order item is required');
    expect(prisma.$queryRaw.mock.calls.map(([q]) => q.sql)).toEqual([
      expect.stringContaining('FROM "tables"'), expect.stringContaining('FROM "dining_sessions"'),
    ]);
  });

  it('prevents customers from using staff order creation without QR validation', async () => {
    const { operations, prisma } = makeService();
    await expect(operations.createStaffOrder({ sessionId: 'session', items: [] }, { ...waiter, role: RoleName.CUSTOMER }))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns all restaurant tables to waiters without assignment filtering', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findMany.mockResolvedValue([{ id: 't1' }, { id: 't2' }]);
    const result = await operations.listTables(waiter);
    expect(result).toHaveLength(2);
    expect(prisma.table.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ floor: 'asc' }, { tableNumber: 'asc' }],
      }),
    );
    expect(prisma.table.findMany.mock.calls[0]![0].where).toBeUndefined();
  });

  it('allows a waiter to read any existing table without an active assignment', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ id: 'table-id', tableNumber: '1' });
    prisma.tableWaiterAssignment.findFirst.mockResolvedValue(null);
    await expect(operations.getTable('table-id', waiter)).resolves.toMatchObject({ id: 'table-id' });
  });

  it('scopes Customer order retrieval to the authenticated customer', async () => {
    const { operations, prisma } = makeService();
    prisma.order.findFirst.mockResolvedValue(null);
    await expect(
      operations.getOrder('order-id', { ...waiter, role: RoleName.CUSTOMER }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'order-id', customerId: waiter.userId } }),
    );
  });

  it('does not allow an active dining session to be marked available', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ id: 'table-id' });
    prisma.tableWaiterAssignment.findFirst.mockResolvedValue({ id: 'assignment-id' });
    prisma.diningSession.findFirst.mockResolvedValue({ id: 'session-id' });
    await expect(
      operations.updateTableStatus('table-id', TableStatus.AVAILABLE, waiter),
    ).rejects.toThrow('A table with an active session cannot be marked available');
    expect(prisma.table.update).not.toHaveBeenCalled();
  });
});
