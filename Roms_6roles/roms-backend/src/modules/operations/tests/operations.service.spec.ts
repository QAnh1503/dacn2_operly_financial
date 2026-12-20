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

  it('retains customer and active waiter scoping when listing orders', async () => {
    const { operations, prisma } = makeService();
    prisma.order.findMany.mockResolvedValue([]);
    prisma.order.count.mockResolvedValue(0);

    await operations.listOrders({ ...waiter, role: RoleName.CUSTOMER }, { page: 1, pageSize: 10 } as never);
    expect(prisma.order.findMany.mock.calls[0]![0].where).toEqual({ customerId: waiter.userId });

    await operations.listOrders(waiter, { page: 1, pageSize: 10 } as never);
    expect(prisma.order.findMany.mock.calls[1]![0].where).toEqual({
      session: { table: { waiterAssignments: { some: { waiterId: waiter.userId, endedAt: null } } } },
    });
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

  it('rejects access after assignment termination and denies cashier cleaning', async () => {
    const { operations, prisma } = makeService();
    prisma.$queryRaw.mockResolvedValue([]);
    for (const role of [RoleName.WAITER, RoleName.CASHIER, RoleName.ADMIN]) {
      await expect(operations.updateTableStatus('table', TableStatus.AVAILABLE, { ...waiter, role })).rejects.toThrow(ForbiddenException);
    }
    expect(prisma.table.update).not.toHaveBeenCalled();
  });

  it('rejects manual cleaning while a session is open', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ status: TableStatus.OCCUPIED });
    prisma.diningSession.findFirst.mockResolvedValue({ id: 'active' });
    await expect(operations.updateTableStatus('table', TableStatus.CLEANING, waiter)).rejects.toThrow('closed before cleaning');
    expect(prisma.table.update).not.toHaveBeenCalled();
  });

  it('rejects an ended assignment inside the session-opening transaction', async () => {
    const { operations, prisma } = makeService();
    prisma.$queryRaw.mockResolvedValueOnce([{ id: 'table' }]).mockResolvedValueOnce([]);
    await expect(operations.createSession({ tableId: 'table' }, waiter)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$queryRaw.mock.calls[1]![0].sql).toContain('FOR SHARE');
    expect(prisma.diningSession.create).not.toHaveBeenCalled();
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
      expect.stringContaining('FROM "table_waiter_assignments"'),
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

  it('checks the active waiter assignment after the staff order table and session locks', async () => {
    const { operations, prisma } = makeService();
    prisma.diningSession.findUnique.mockResolvedValue({ tableId: 'table', status: 'OPEN', table: { status: 'OCCUPIED' } });
    prisma.$queryRaw.mockResolvedValue([]);
    await expect(operations.createStaffOrder({ sessionId: 'session', items: [] }, waiter)).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$queryRaw.mock.calls.map(([q]) => q.sql)).toEqual([
      expect.stringContaining('FROM "tables"'), expect.stringContaining('FROM "dining_sessions"'), expect.stringContaining('FOR SHARE'),
    ]);
  });

  it('prevents customers from using staff order creation without QR validation', async () => {
    const { operations, prisma } = makeService();
    await expect(operations.createStaffOrder({ sessionId: 'session', items: [] }, { ...waiter, role: RoleName.CUSTOMER }))
      .rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('limits waiter table lists to currently assigned tables', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findMany.mockResolvedValue([]);
    await operations.listTables(waiter);
    expect(prisma.table.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { waiterAssignments: { some: { waiterId: waiter.userId, endedAt: null } } },
      }),
    );
  });

  it('rejects a waiter reading a table without an active assignment', async () => {
    const { operations, prisma } = makeService();
    prisma.table.findUnique.mockResolvedValue({ id: 'table-id' });
    prisma.tableWaiterAssignment.findFirst.mockResolvedValue(null);
    await expect(operations.getTable('table-id', waiter)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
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
