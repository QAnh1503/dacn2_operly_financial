import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  DepositStatus,
  OrderItemStatus,
  OrderStatus,
  Prisma,
  ReservationStatus,
  RoleName,
  SessionStatus,
  TableStatus,
} from '../../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { OperationsService } from '../../operations/operations.service.js';
import { FinanceService } from '../../finance/finance.service.js';
import { RealtimeGateway } from '../../realtime/realtime.gateway.js';
import { WorkflowsService } from '../workflows.service.js';

const customer: AuthenticatedUser = {
  userId: '11111111-1111-4111-8111-111111111111',
  email: 'cust@roms.local',
  phone: '0901000001',
  fullName: 'Customer One',
  role: RoleName.CUSTOMER,
};

const otherCustomer: AuthenticatedUser = {
  userId: '22222222-2222-4222-8222-222222222222',
  email: 'other@roms.local',
  phone: '0901000002',
  fullName: 'Other Customer',
  role: RoleName.CUSTOMER,
};

const chef: AuthenticatedUser = {
  userId: '33333333-3333-4333-8333-333333333333',
  email: 'chef@roms.local',
  phone: '0901000003',
  fullName: 'Chef One',
  role: RoleName.CHEF,
};

const manager: AuthenticatedUser = {
  userId: '44444444-4444-4444-8444-444444444444',
  email: 'manager@roms.local',
  phone: '0901000004',
  fullName: 'Manager One',
  role: RoleName.MANAGER,
};

const waiter: AuthenticatedUser = {
  userId: '55555555-5555-4555-8555-555555555555',
  email: 'waiter@roms.local',
  phone: '0901000005',
  fullName: 'Waiter One',
  role: RoleName.WAITER,
};

describe('ROMS Integrated Workflows (Dine-in Lock, KDS Batch/Waste, Deposit Lifecycle)', () => {
  it('blocks double-booking an OCCUPIED table owned by another customer', async () => {
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      table: {
        findUnique: vi.fn().mockResolvedValue({
          id: 't1',
          tableNumber: 'T03',
          status: TableStatus.OCCUPIED,
          capacity: 4,
        }),
      },
      diningSession: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 's1',
            status: SessionStatus.OPEN,
            openedById: customer.userId,
            orders: [{ id: 'o1', customerId: customer.userId }],
          },
        ]),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
    } as any;
    const service = new OperationsService(prisma);

    await expect(
      service.createCustomerDineInOrder(
        { tableId: 't1', items: [{ menuItemId: 'm1', quantity: 1 }] },
        otherCustomer,
      ),
    ).rejects.toThrow(ConflictException);
  });

  it('readyAllOrderItems transitions ONLY COOKING items to READY and leaves PENDING untouched', async () => {
    const cookingItem = { id: 'item-cooking', quantity: 2, menuItem: { name: 'Pho Bo' } };
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      order: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'ord-1',
          orderCode: 'ORD-100',
          status: OrderStatus.IN_PROGRESS,
          customerId: customer.userId,
          session: { tableId: 't1', table: { tableNumber: 'T03' } },
          orderItems: [cookingItem],
        }),
      },
      orderItem: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'audit-1' }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
    } as any;
    const realtime = {
      emitKitchenItemUpdated: vi.fn(),
    } as any;

    const service = new WorkflowsService(prisma, undefined, realtime);
    const res = await service.readyAllOrderItems('ord-1', chef);

    expect(res.updatedCount).toBe(1);
    expect(res.updatedItemIds).toEqual(['item-cooking']);
    expect(tx.order.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        select: expect.objectContaining({
          orderItems: expect.objectContaining({
            where: { itemStatus: OrderItemStatus.COOKING },
          }),
        }),
      }),
    );
    expect(realtime.emitKitchenItemUpdated).toHaveBeenCalledTimes(1);
    expect(realtime.emitKitchenItemUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        itemId: 'item-cooking',
        itemStatus: OrderItemStatus.READY,
      }),
    );
  });

  it('recordKitchenItemWaste deducts WASTE_SPOILED once and is idempotent on repeat', async () => {
    let alreadyLogged = false;
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      orderItem: {
        findUnique: vi.fn().mockImplementation(async (args: any) => {
          if (args.select?.orderId && Object.keys(args.select).length === 1) {
            return { orderId: 'ord-1' };
          }
          return {
            id: 'item-1',
            orderId: 'ord-1',
            menuItemId: 'menu-1',
            quantity: 2,
            itemStatus: OrderItemStatus.COOKING,
            menuItem: { name: 'Bun Cha' },
            order: {
              orderCode: 'ORD-1',
              status: OrderStatus.IN_PROGRESS,
              customerId: customer.userId,
              session: { tableId: 't1', table: { tableNumber: 'T03' } },
            },
          };
        }),
      },
      auditLog: {
        findFirst: vi.fn().mockImplementation(async () =>
          alreadyLogged
            ? { id: 'a-old', createdAt: new Date(), newValues: { reason: 'Burnt' } }
            : null,
        ),
        create: vi.fn().mockImplementation(async () => {
          alreadyLogged = true;
          return { id: 'a-new', createdAt: new Date() };
        }),
      },
      recipe: {
        findMany: vi.fn().mockResolvedValue([
          { inventoryItemId: 'inv-1', quantityRequired: new Prisma.Decimal('0.250') },
        ]),
      },
      inventoryItem: {
        findUnique: vi.fn().mockResolvedValue({ id: 'inv-1', currentStock: new Prisma.Decimal('10.000') }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: vi.fn().mockResolvedValue({ currentStock: new Prisma.Decimal('9.500') }),
      },
      stockMovement: {
        create: vi.fn().mockResolvedValue({ id: 'sm-1' }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
    } as any;
    const service = new WorkflowsService(prisma);

    const first = await service.recordKitchenItemWaste('item-1', { reason: 'Burnt' }, chef);
    expect(first.alreadyRecorded).toBe(false);
    expect(first.movementCount).toBe(1);
    expect(tx.stockMovement.create).toHaveBeenCalledTimes(1);

    const second = await service.recordKitchenItemWaste('item-1', { reason: 'Burnt' }, chef);
    expect(second.alreadyRecorded).toBe(true);
    expect(second.movementCount).toBe(0);
    expect(tx.stockMovement.create).toHaveBeenCalledTimes(1);
  });

  it('blocks deposit QR before Manager approval and marks PAID + sends receipt on Manager confirmation', async () => {
    let status: ReservationStatus = ReservationStatus.PENDING;
    let depositStatus: DepositStatus = DepositStatus.PENDING;
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      reservation: {
        findFirst: vi.fn().mockImplementation(async () => ({
          id: 'res-1',
          customerId: customer.userId,
          status,
          depositAmount: new Prisma.Decimal('25.80'),
          depositStatus,
        })),
        findUnique: vi.fn().mockImplementation(async () => ({
          id: 'res-1',
          customerId: customer.userId,
          guestName: 'Nguyen',
          partySize: 4,
          reservationTime: new Date('2026-12-28T12:00:00Z'),
          specialRequest: null,
          status,
          depositAmount: new Prisma.Decimal('25.80'),
          depositStatus,
          customer: { email: 'cust@roms.local' },
        })),
        updateMany: vi.fn().mockImplementation(async (args: any) => {
          if (args.data?.depositStatus) depositStatus = args.data.depositStatus;
          return { count: 1 };
        }),
      },
      auditLog: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'a-1', createdAt: new Date() }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
      auditLog: { findFirst: vi.fn().mockResolvedValue(null) },
    } as any;
    const mailService = {
      sendReservationConfirmation: vi.fn().mockResolvedValue({ status: 'SENT', sent: true, recipient: 'cust@roms.local' }),
    } as any;
    const realtime = {
      emitReservationUpdated: vi.fn(),
    } as any;

    const service = new WorkflowsService(prisma, mailService, realtime);

    await expect(service.initiateReservationDepositPayment('res-1', customer)).rejects.toThrow(ConflictException);

    status = ReservationStatus.CONFIRMED;
    const payment = await service.initiateReservationDepositPayment('res-1', customer);
    expect(payment.paymentReference).toBe('ROMS-DEP-RES-1');
    expect(payment.qrPayload).toContain('ROMS_DEP|REF:ROMS-DEP-RES-1');
    expect(payment.amount).toBe('25.80');
    expect(payment.currency).toBe('USD');

    const confirmed = await service.confirmReservationDepositPayment('res-1', { receiptReference: 'BANK-999' }, manager);
    expect(confirmed.depositStatus).toBe(DepositStatus.PAID);
    expect(realtime.emitReservationUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'res-1',
        depositStatus: DepositStatus.PAID,
      }),
    );
    expect(mailService.sendReservationConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        isPaymentReceipt: true,
        paymentConfirmed: true,
        depositStatus: DepositStatus.PAID,
      }),
    );
  });

  it('merges 2 tables transactionally, voids secondary draft bill, updates primary draft bill, and rejects invalid states', async () => {
    const billsUpdated: any[] = [];
    const ordersMoved: any[] = [];
    const sessionsClosed: any[] = [];

    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      table: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: 't1',
            tableNumber: 'T01',
            floor: 1,
            capacity: 4,
            status: TableStatus.OCCUPIED,
            diningSessions: [
              {
                id: 's1',
                sessionCode: 'SES-1',
                status: SessionStatus.OPEN,
                customerCount: 2,
                bills: [{ id: 'b1', status: 'UNPAID', discountAmount: new Prisma.Decimal('0.00'), payments: [] }],
              },
            ],
          },
          {
            id: 't2',
            tableNumber: 'T02',
            floor: 1,
            capacity: 6,
            status: TableStatus.OCCUPIED,
            diningSessions: [
              {
                id: 's2',
                sessionCode: 'SES-2',
                status: SessionStatus.OPEN,
                customerCount: 3,
                bills: [{ id: 'b2', status: 'UNPAID', discountAmount: new Prisma.Decimal('0.00'), payments: [] }],
              },
            ],
          },
        ]),
        update: vi.fn().mockResolvedValue({}),
      },
      diningSession: {
        update: vi.fn().mockImplementation(async (args: any) => {
          if (args.data?.status === SessionStatus.CLOSED) sessionsClosed.push(args);
          return {};
        }),
      },
      order: {
        findMany: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.sessionId === 's2') return [{ id: 'o2' }];
          if (args.where?.sessionId === 's1') {
            return [{ totalAmount: new Prisma.Decimal('30.00') }, { totalAmount: new Prisma.Decimal('20.00') }];
          }
          return [];
        }),
        updateMany: vi.fn().mockImplementation(async (args: any) => {
          ordersMoved.push(args);
          return { count: 1 };
        }),
      },
      bill: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findMany: vi.fn().mockResolvedValue([
          { id: 'b1', discountAmount: new Prisma.Decimal('5.00'), payments: [] },
        ]),
        update: vi.fn().mockImplementation(async (args: any) => {
          billsUpdated.push(args);
          return {};
        }),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'a-merge' }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
    } as any;
    const realtime = {
      emitTableTopologyUpdated: vi.fn(),
    } as any;

    const service = new OperationsService(prisma, realtime);

    await expect(
      service.mergeTables({ tableIds: ['t1'], primaryTableId: 't1' }, waiter),
    ).rejects.toThrow(BadRequestException);

    const merged = await service.mergeTables({ tableIds: ['t1', 't2'], primaryTableId: 't1' }, waiter);
    expect(merged.primaryTableId).toBe('t1');
    expect(merged.totalCapacity).toBe(10);
    expect(merged.movedOrderCount).toBe(1);
    expect(merged.closedSessionIds).toEqual(['s2']);
    expect(ordersMoved).toHaveLength(1);
    expect(tx.bill.updateMany).toHaveBeenCalledWith({
      where: { sessionId: 's2', status: 'UNPAID' },
      data: { status: 'VOIDED' },
    });
    expect(sessionsClosed).toHaveLength(1);
    expect(billsUpdated).toEqual([
      {
        where: { id: 'b1' },
        data: { subtotalAmount: new Prisma.Decimal('50.00'), finalAmount: new Prisma.Decimal('45.00') },
      },
    ]);
    expect(realtime.emitTableTopologyUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'MERGED', primaryTableId: 't1', tableIds: ['t1', 't2'] }),
    );
  });

  it('splits partial and whole dishes accurately, updates both order totals and draft bills, and rejects invalid inputs', async () => {
    const orderItemUpdates: any[] = [];
    const orderItemCreates: any[] = [];
    const orderUpdates: any[] = [];

    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      table: {
        findUnique: vi.fn().mockImplementation(async ({ where }: any) => {
          if (where.id === 't1') {
            return {
              id: 't1',
              tableNumber: 'T01',
              status: TableStatus.OCCUPIED,
              diningSessions: [{ id: 's1', status: SessionStatus.OPEN, bills: [] }],
            };
          }
          if (where.id === 't2') {
            return {
              id: 't2',
              tableNumber: 'T02',
              status: TableStatus.AVAILABLE,
              diningSessions: [],
            };
          }
          return null;
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      diningSession: {
        create: vi.fn().mockResolvedValue({ id: 's2' }),
      },
      orderItem: {
        findMany: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.id?.in) {
            return [
              {
                id: 'oi-partial',
                orderId: 'o1',
                menuItemId: 'm1',
                quantity: 3,
                unitPrice: new Prisma.Decimal('10.00'),
                costPrice: new Prisma.Decimal('4.00'),
                notes: 'No onion',
                itemStatus: OrderItemStatus.COOKING,
                menuItem: { name: 'Pho Bo' },
              },
              {
                id: 'oi-whole',
                orderId: 'o1',
                menuItemId: 'm2',
                quantity: 1,
                unitPrice: new Prisma.Decimal('15.00'),
                costPrice: new Prisma.Decimal('5.00'),
                notes: null,
                itemStatus: OrderItemStatus.SERVED,
                menuItem: { name: 'Bun Cha' },
              },
            ];
          }
          // remaining lines on o1 after split
          return [
            { unitPrice: new Prisma.Decimal('10.00'), quantity: 1, itemStatus: OrderItemStatus.COOKING },
          ];
        }),
        update: vi.fn().mockImplementation(async (args: any) => {
          orderItemUpdates.push(args);
          return {};
        }),
        create: vi.fn().mockImplementation(async (args: any) => {
          orderItemCreates.push(args);
          return {};
        }),
      },
      order: {
        create: vi.fn().mockResolvedValue({ id: 'o-target', orderCode: 'ORD-TARGET' }),
        update: vi.fn().mockImplementation(async (args: any) => {
          orderUpdates.push(args);
          return {};
        }),
      },
      bill: {
        findMany: vi.fn().mockResolvedValue([]),
      },
      auditLog: {
        create: vi.fn().mockResolvedValue({ id: 'a-split' }),
      },
    };

    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
    } as any;
    const realtime = {
      emitTableTopologyUpdated: vi.fn(),
    } as any;

    const service = new OperationsService(prisma, realtime);

    await expect(
      service.splitOrderItems(
        't1',
        { targetTableId: 't1', items: [{ orderItemId: 'oi-partial', quantity: 1 }] },
        waiter,
      ),
    ).rejects.toThrow(BadRequestException);

    await expect(
      service.splitOrderItems(
        't1',
        { targetTableId: 't2', items: [{ orderItemId: 'oi-partial', quantity: 5 }] },
        waiter,
      ),
    ).rejects.toThrow(ConflictException);

    const res = await service.splitOrderItems(
      't1',
      {
        targetTableId: 't2',
        items: [
          { orderItemId: 'oi-partial', quantity: 2 },
          { orderItemId: 'oi-whole', quantity: 1 },
        ],
      },
      waiter,
    );

    expect(res.targetOrderId).toBe('o-target');
    expect(res.targetSessionId).toBe('s2');
    expect(orderItemUpdates).toEqual([
      { where: { id: 'oi-partial' }, data: { quantity: 1 } },
      { where: { id: 'oi-whole' }, data: { orderId: 'o-target' } },
    ]);
    expect(orderItemCreates).toHaveLength(1);
    expect(orderItemCreates[0].data.quantity).toBe(2);
    expect(orderUpdates).toEqual([
      { where: { id: 'o1' }, data: { totalAmount: new Prisma.Decimal('10.00') } },
    ]);
    expect(realtime.emitTableTopologyUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'SPLIT', targetTableId: 't2' }),
    );
  });

  it('keeps deposit PENDING_VERIFICATION before Manager confirmation and sends paid receipt email once on completion', async () => {
    let depositStatus: DepositStatus = DepositStatus.PENDING;
    let receiptEmitted = false;

    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      reservation: {
        findFirst: vi.fn().mockImplementation(async () => ({
          id: 'res-complete',
          customerId: customer.userId,
          guestName: 'Nguyen',
          partySize: 2,
          reservationTime: new Date('2026-12-28T12:00:00Z'),
          specialRequest: null,
          status: ReservationStatus.CONFIRMED,
          depositAmount: new Prisma.Decimal('25.80'),
          depositStatus,
          customer: { email: 'cust@roms.local' },
        })),
      },
      auditLog: {
        findFirst: vi.fn().mockResolvedValue(null),
        create: vi.fn().mockResolvedValue({ id: 'a-sub' }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
      auditLog: {
        findFirst: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.action === 'RESERVATION_PAYMENT_RECEIPT_EMAILED') {
            return receiptEmitted ? { id: 'a-rec' } : null;
          }
          return null;
        }),
        create: vi.fn().mockImplementation(async (args: any) => {
          if (args.data?.action === 'RESERVATION_PAYMENT_RECEIPT_EMAILED') receiptEmitted = true;
          return { id: 'a-new' };
        }),
      },
    } as any;
    const mailService = {
      sendReservationConfirmation: vi
        .fn()
        .mockResolvedValue({ status: 'SENT', sent: true, recipient: 'cust@roms.local' }),
    } as any;
    const realtime = {
      emitReservationUpdated: vi.fn(),
    } as any;

    const service = new WorkflowsService(prisma, mailService, realtime);

    const pendingRes = await service.completeReservationDepositPayment('res-complete', {}, customer);
    expect(pendingRes.paid).toBe(false);
    expect(pendingRes.paymentStatus).toBe('PENDING_VERIFICATION');
    expect(pendingRes.emailSent).toBe(false);
    expect(mailService.sendReservationConfirmation).not.toHaveBeenCalled();

    depositStatus = DepositStatus.PAID;
    const paidFirst = await service.completeReservationDepositPayment('res-complete', {}, customer);
    expect(paidFirst.paid).toBe(true);
    expect(paidFirst.paymentStatus).toBe('PAID');
    expect(paidFirst.emailSent).toBe(true);
    expect(paidFirst.emailAlreadySent).toBe(false);
    expect(mailService.sendReservationConfirmation).toHaveBeenCalledTimes(1);

    const paidRepeat = await service.completeReservationDepositPayment('res-complete', {}, customer);
    expect(paidRepeat.paid).toBe(true);
    expect(paidRepeat.emailAlreadySent).toBe(true);
    expect(mailService.sendReservationConfirmation).toHaveBeenCalledTimes(1);
  });

  it('seats pre-order reservation across merged tables when capacity >= partySize, pushes order to kitchen, and blocks duplicate push', async () => {
    let pushed = false;
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      reservation: {
        findUnique: vi.fn().mockResolvedValue({
          id: 'res-pre',
          customerId: customer.userId,
          guestName: 'Lan Anh',
          partySize: 6,
          status: ReservationStatus.CONFIRMED,
          diningSession: null,
        }),
        update: vi.fn().mockResolvedValue({}),
      },
      table: {
        findMany: vi.fn().mockImplementation(async (args: any) => {
          const all = [
            { id: 't1', tableNumber: 'T01', floor: 1, capacity: 4, status: TableStatus.AVAILABLE, diningSessions: [] },
            { id: 't2', tableNumber: 'T02', floor: 1, capacity: 4, status: TableStatus.AVAILABLE, diningSessions: [] },
          ];
          const requested: string[] = args?.where?.id?.in ?? [];
          return all.filter((tb) => requested.includes(tb.id));
        }),
        updateMany: vi.fn().mockResolvedValue({ count: 2 }),
      },
      diningSession: {
        create: vi.fn().mockResolvedValue({ id: 'ses-pre', sessionCode: 'SES-PRE1' }),
      },
      auditLog: {
        findFirst: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.action === 'RESERVATION_CREATED') {
            return {
              newValues: {
                preOrderItems: [{ menuItemId: 'm1', quantity: 2, menuItemName: 'Pho Bo', unitPrice: '15.00' }],
              },
            };
          }
          if (args.where?.action === 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN') {
            return pushed ? { id: 'a-pushed' } : null;
          }
          return null;
        }),
        create: vi.fn().mockImplementation(async (args: any) => {
          if (args.data?.action === 'RESERVATION_PREORDER_PUSHED_TO_KITCHEN') pushed = true;
          return { id: 'a-1' };
        }),
      },
      menuItem: {
        findMany: vi.fn().mockResolvedValue([
          { id: 'm1', name: 'Pho Bo', price: new Prisma.Decimal('15.00'), costPrice: new Prisma.Decimal('5.00') },
        ]),
      },
      order: {
        create: vi.fn().mockResolvedValue({
          id: 'ord-pre',
          orderCode: 'ORD-PRE1',
          sessionId: 'ses-pre',
          customerId: customer.userId,
          session: { table: { id: 't1', tableNumber: 'T01' } },
          orderItems: [{ id: 'oi-1' }],
        }),
      },
    };
    const prisma = { $transaction: vi.fn((cb: any) => cb(tx)) } as any;
    const realtime = {
      emitTableTopologyUpdated: vi.fn(),
      emitOrderCreated: vi.fn(),
    } as any;

    const ops = new OperationsService(prisma, realtime);

    await expect(
      ops.seatPreOrderReservation(
        'res-pre',
        { tableIds: ['t1'], primaryTableId: 't1', pushToKitchen: true },
        waiter,
      ),
    ).rejects.toThrow(ConflictException);

    const seated = await ops.seatPreOrderReservation(
      'res-pre',
      { tableIds: ['t1', 't2'], primaryTableId: 't1', pushToKitchen: true },
      waiter,
    );
    expect(seated.totalCapacity).toBe(8);
    expect(seated.order?.id).toBe('ord-pre');
    expect(realtime.emitTableTopologyUpdated).toHaveBeenCalledTimes(1);
    expect(realtime.emitOrderCreated).toHaveBeenCalledWith(
      expect.objectContaining({ orderId: 'ord-pre', customerId: customer.userId }),
    );

    tx.reservation.findUnique.mockResolvedValue({
      id: 'res-pre',
      customerId: customer.userId,
      diningSession: { id: 'ses-pre', tableId: 't1', status: SessionStatus.OPEN },
    });
    await expect(ops.pushReservationPreOrderToKitchen('res-pre', waiter)).rejects.toThrow(ConflictException);
  });

  it('orders listReservations newest createdAt first', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const prisma = { reservation: { findMany } } as any;
    const service = new WorkflowsService(prisma);
    await service.listReservations(manager);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    );
  });

  it('listCashierSessions returns open sessions without bills, payment calls, and closed bills when includeClosed=true', async () => {
    const cashier: AuthenticatedUser = {
      userId: '66666666-6666-4666-8666-666666666666',
      email: 'cashier@roms.local',
      phone: '0901000006',
      fullName: 'Cashier One',
      role: RoleName.CASHIER,
    };

    const prisma = {
      diningSession: {
        findMany: vi.fn().mockImplementation(async (args: any) => {
          const isClosedQuery = args.where?.status === SessionStatus.CLOSED;
          if (isClosedQuery) {
            return [
              {
                id: 'ses-closed',
                sessionCode: 'SES-CLOSED',
                status: SessionStatus.CLOSED,
                customerCount: 2,
                startTime: new Date('2026-12-23T08:00:00.000Z'),
                endTime: new Date('2026-12-23T09:00:00.000Z'),
                tableId: 't-3',
                table: { id: 't-3', tableNumber: '3', floor: 1, capacity: 4, status: TableStatus.AVAILABLE },
                reservation: null,
                orders: [
                  {
                    id: 'ord-closed',
                    orderCode: 'ORD-CLOSED',
                    status: OrderStatus.COMPLETED,
                    totalAmount: new Prisma.Decimal('20.00'),
                    createdAt: new Date('2026-12-23T08:05:00.000Z'),
                    customer: { id: customer.userId, fullName: 'Customer One', phone: '0901000001' },
                    waiter: null,
                    orderItems: [
                      {
                        id: 'oi-closed',
                        menuItemId: 'm-1',
                        quantity: 1,
                        unitPrice: new Prisma.Decimal('20.00'),
                        notes: null,
                        itemStatus: OrderItemStatus.SERVED,
                        menuItem: { name: 'Bun Cha' },
                      },
                    ],
                  },
                ],
                bills: [
                  {
                    id: 'bill-closed',
                    billCode: 'BILL-1',
                    status: 'PAID',
                    subtotalAmount: new Prisma.Decimal('20.00'),
                    discountAmount: new Prisma.Decimal('0.00'),
                    finalAmount: new Prisma.Decimal('20.00'),
                    promotionId: null,
                    createdAt: new Date('2026-12-23T08:50:00.000Z'),
                    payments: [
                      {
                        id: 'pay-1',
                        paymentMethod: 'CASH',
                        amountPaid: new Prisma.Decimal('20.00'),
                        changeAmount: new Prisma.Decimal('0.00'),
                        status: 'COMPLETED',
                        transactionCode: null,
                        createdAt: new Date('2026-12-23T08:55:00.000Z'),
                      },
                    ],
                  },
                ],
              },
            ];
          }
          return [
            {
              id: 'ses-open-nobill',
              sessionCode: 'SES-OPEN1',
              status: SessionStatus.OPEN,
              customerCount: 4,
              startTime: new Date('2026-12-23T10:00:00.000Z'),
              endTime: null,
              tableId: 't-10',
              table: { id: 't-10', tableNumber: '10', floor: 2, capacity: 4, status: TableStatus.OCCUPIED },
              reservation: null,
              orders: [
                {
                  id: 'ord-open',
                  orderCode: 'ORD-OPEN',
                  status: OrderStatus.SERVED,
                  totalAmount: new Prisma.Decimal('34.00'),
                  createdAt: new Date('2026-12-23T10:05:00.000Z'),
                  customer: { id: customer.userId, fullName: 'Customer One', phone: '0901000001' },
                  waiter: { fullName: 'Waiter One' },
                  orderItems: [
                    {
                      id: 'oi-1',
                      menuItemId: 'm-1',
                      quantity: 2,
                      unitPrice: new Prisma.Decimal('17.00'),
                      notes: null,
                      itemStatus: OrderItemStatus.SERVED,
                      menuItem: { name: 'Pho Bo' },
                    },
                  ],
                },
              ],
              bills: [],
            },
            {
              id: 'ses-pay-called',
              sessionCode: 'SES-PAY1',
              status: SessionStatus.OPEN,
              customerCount: 2,
              startTime: new Date('2026-12-23T11:00:00.000Z'),
              endTime: null,
              tableId: 't-1',
              table: { id: 't-1', tableNumber: '1', floor: 1, capacity: 2, status: TableStatus.OCCUPIED },
              reservation: null,
              orders: [
                {
                  id: 'ord-pay',
                  orderCode: 'ORD-PAY',
                  status: OrderStatus.SERVED,
                  totalAmount: new Prisma.Decimal('54.50'),
                  createdAt: new Date('2026-12-23T11:02:00.000Z'),
                  customer: null,
                  waiter: null,
                  orderItems: [
                    {
                      id: 'oi-2',
                      menuItemId: 'm-2',
                      quantity: 1,
                      unitPrice: new Prisma.Decimal('54.50'),
                      notes: 'Less ice',
                      itemStatus: OrderItemStatus.SERVED,
                      menuItem: { name: 'Wagyu Set' },
                    },
                  ],
                },
              ],
              bills: [],
            },
          ];
        }),
      },
      auditLog: {
        findMany: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.action === 'PAYMENT_CALLED') {
            return [
              {
                id: 'call-1',
                entityId: 'ses-pay-called',
                createdAt: new Date('2026-12-23T11:10:00.000Z'),
                newValues: { requestedBy: 'Guest T1' },
                user: { fullName: 'Customer One' },
              },
            ];
          }
          if (args.where?.action === 'WAITER_ALERT_ACKNOWLEDGED') return [];
          return [];
        }),
      },
    } as any;

    const ops = new OperationsService(prisma);
    await expect(ops.listCashierSessions(customer, false)).rejects.toThrow(ForbiddenException);

    const rows = await ops.listCashierSessions(cashier, true);
    expect(rows).toHaveLength(3);

    const openNoBill = rows.find((r) => r.sessionId === 'ses-open-nobill')!;
    expect(openNoBill.queueState).toBe('ACTIVE');
    expect(openNoBill.subtotal).toBe(34);
    expect(openNoBill.totalItemCount).toBe(2);
    expect(openNoBill.allServed).toBe(true);
    expect(openNoBill.paymentRequested).toBe(false);
    expect(openNoBill.bills).toHaveLength(0);

    const payCalled = rows.find((r) => r.sessionId === 'ses-pay-called')!;
    expect(payCalled.queueState).toBe('PAYMENT_REQUESTED');
    expect(payCalled.paymentRequested).toBe(true);
    expect(payCalled.waiterAcknowledged).toBe(false);
    expect(payCalled.paymentRequestedBy).toBe('Guest T1');

    const closed = rows.find((r) => r.sessionId === 'ses-closed')!;
    expect(closed.queueState).toBe('PAID');
    expect(closed.paymentStatus).toBe('PAID');
  });

  it('RealtimeGateway broadcasts order, kitchen, waiter ack, and bill updates to role:CASHIER', async () => {
    const prismaMock = {
      tableWaiterAssignment: { findMany: vi.fn().mockResolvedValue([]) },
    } as any;
    const gateway = new RealtimeGateway({} as any, prismaMock);
    const emit = vi.fn();
    const chain: any = { emit };
    const to = vi.fn().mockReturnValue(chain);
    chain.to = to;
    gateway.server = { to } as any;

    await gateway.emitOrderCreated({
      orderId: 'o1',
      orderCode: 'ORD-1',
      sessionId: 's1',
      tableId: 't10',
      tableNumber: '10',
      customerId: null,
      itemCount: 1,
    });
    expect(to).toHaveBeenCalledWith('role:CASHIER');
    expect(emit).toHaveBeenCalledWith(
      'order:new',
      expect.objectContaining({ orderId: 'o1', sessionId: 's1' }),
    );

    to.mockClear();
    emit.mockClear();
    await gateway.emitKitchenItemUpdated({
      orderId: 'o1',
      orderCode: 'ORD-1',
      itemId: 'oi1',
      itemStatus: OrderItemStatus.SERVED,
      tableId: 't10',
      tableNumber: '10',
    });
    expect(to).toHaveBeenCalledWith('role:CASHIER');
    expect(emit).toHaveBeenCalledWith(
      'order:served',
      expect.objectContaining({ orderId: 'o1', itemId: 'oi1' }),
    );

    to.mockClear();
    emit.mockClear();
    await gateway.emitWaiterAlert('waiter:assistance-acknowledged', {
      alertId: 'a1',
      sessionId: 's1',
      tableId: 't10',
      tableNumber: '10',
      status: 'ACKNOWLEDGED',
    });
    expect(to).toHaveBeenCalledWith('role:CASHIER');
    expect(emit).toHaveBeenCalledWith(
      'waiter:assistance-acknowledged',
      expect.objectContaining({ alertId: 'a1', sessionId: 's1' }),
    );

    to.mockClear();
    emit.mockClear();
    gateway.emitBillUpdated({
      sessionId: 's1',
      billId: 'b1',
      action: 'CREATED',
    });
    expect(to).toHaveBeenCalledWith('role:CASHIER');
    expect(emit).toHaveBeenCalledWith(
      'bill:updated',
      expect.objectContaining({ billId: 'b1', sessionId: 's1', action: 'CREATED' }),
    );
  });

  it('Cashier direct electronic payment (VNPAY/MOMO) confirms SUCCESS immediately without Manager approval and closeBill releases merged tables', async () => {
    const cashier: AuthenticatedUser = {
      userId: '77777777-7777-4777-8777-777777777777',
      email: 'cashier2@roms.local',
      phone: '0901000007',
      fullName: 'Cashier Two',
      role: RoleName.CASHIER,
    };

    const billId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
    const sessionId = 'ssssssss-ssss-4sss-8sss-ssssssssssss';
    const table1Id = 'tttttttt-tttt-4ttt-8ttt-ttttttttttt1';
    const table2Id = 'tttttttt-tttt-4ttt-8ttt-ttttttttttt2';

    const billRow: any = {
      id: billId,
      billCode: 'BILL-DIR1',
      sessionId,
      finalAmount: new Prisma.Decimal('48.00'),
      subtotalAmount: new Prisma.Decimal('48.00'),
      discountAmount: new Prisma.Decimal('0.00'),
      status: 'UNPAID',
      session: {
        tableId: table1Id,
        reservationId: null,
        status: SessionStatus.PAYING,
        closedById: null,
        endTime: null,
        reservation: null,
        orders: [
          {
            id: 'ord-1',
            status: OrderStatus.SERVED,
            customerId: customer.userId,
            orderItems: [{ itemStatus: OrderItemStatus.SERVED, quantity: 2, unitPrice: new Prisma.Decimal('24.00') }],
          },
        ],
        bills: [] as any[],
        table: {
          tableNumber: '1',
          status: TableStatus.OCCUPIED,
          diningSessions: [{ id: sessionId }],
        },
      },
      payments: [] as any[],
    };
    billRow.session.bills = [billRow];

    const tableUpdates: any[] = [];
    const tx = {
      $queryRaw: vi.fn().mockResolvedValue([]),
      bill: {
        findUnique: vi.fn().mockResolvedValue(billRow),
        findMany: vi.fn().mockResolvedValue([]),
        update: vi.fn().mockImplementation(async ({ data }: any) => {
          Object.assign(billRow, data);
          return billRow;
        }),
      },
      order: {
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      payment: {
        create: vi.fn().mockImplementation(async ({ data }: any) => {
          const created = {
            id: 'pay-dir1',
            ...data,
            refundRequests: [],
            refunds: [],
            transferVerificationNote: null,
            transferVerifiedById: null,
            transferVerifiedAt: null,
            createdAt: new Date('2026-12-23T12:00:00.000Z'),
          };
          billRow.payments.push(created);
          return created;
        }),
      },
      diningSession: {
        update: vi.fn().mockImplementation(async ({ data }: any) => {
          Object.assign(billRow.session, data);
          return { id: sessionId };
        }),
      },
      table: {
        findUnique: vi.fn().mockResolvedValue({ status: TableStatus.OCCUPIED, diningSessions: [] }),
        update: vi.fn().mockImplementation(async (args: any) => {
          tableUpdates.push(args);
          return { id: args.where.id };
        }),
      },
      auditLog: {
        findUnique: vi.fn().mockResolvedValue(null),
        findFirst: vi.fn().mockResolvedValue(null),
        findMany: vi.fn().mockImplementation(async (args: any) => {
          if (args.where?.action === 'TABLES_MERGED') {
            return [{ newValues: { tableIds: [table1Id, table2Id] } }];
          }
          return [];
        }),
        create: vi.fn().mockResolvedValue({ id: 'aud-1' }),
      },
    };
    const prisma = {
      $transaction: vi.fn((cb: any) => cb(tx)),
      auditLog: { create: vi.fn().mockResolvedValue({ id: 'aud-notif' }) },
    } as any;
    const realtime = {
      emitBillUpdated: vi.fn(),
      emitBillPaid: vi.fn(),
      emitTableTopologyUpdated: vi.fn(),
    } as any;

    const finance = new FinanceService(prisma, realtime);
    const payment = await finance.recordPayment(
      billId,
      {
        paymentMethod: 'VNPAY',
        amountPaid: 48,
        transactionCode: 'QR-DIR-001',
        receivingAccount: 'ROMS-QR-01',
      },
      cashier,
    );
    expect(payment.status).toBe('SUCCESS');
    expect(billRow.status).toBe('PAID');
    expect(tx.order.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ sessionId }),
        data: { status: OrderStatus.COMPLETED },
      }),
    );
    expect(realtime.emitBillUpdated).toHaveBeenCalledWith(
      expect.objectContaining({ billId, sessionId, action: 'PAYMENT_RECORDED' }),
    );

    // Duplicate payment attempt on PAID bill must be rejected
    await expect(
      finance.recordPayment(
        billId,
        { paymentMethod: 'CASH', amountPaid: 48 },
        cashier,
        'de72fb17-12cc-4851-88a2-61b853792544',
      ),
    ).rejects.toThrow(ConflictException);

    // Cashier closes bill -> closes session, releases BOTH merged tables to CLEANING, emits bill:paid + tables:updated
    const closed = await finance.closeBill(billId, cashier);
    expect(closed.sessionStatus).toBe(SessionStatus.CLOSED);
    expect(tableUpdates.map((u) => u.where.id)).toEqual(expect.arrayContaining([table1Id, table2Id]));
    expect(tableUpdates.every((u) => u.data.status === 'CLEANING')).toBe(true);
    expect(realtime.emitBillPaid).toHaveBeenCalledWith(
      expect.objectContaining({ billId, sessionId, customerIds: [customer.userId] }),
    );
    expect(realtime.emitTableTopologyUpdated).toHaveBeenCalledWith(
      expect.objectContaining({
        tableIds: expect.arrayContaining([table1Id, table2Id]),
        sessionIds: [sessionId],
      }),
    );
  });

  it('RealtimeGateway emits auth:error TOKEN_EXPIRED and disconnects on expired JWT', async () => {
    const jwt = { verifyAsync: vi.fn().mockRejectedValue(new Error('jwt expired')) } as any;
    const gateway = new RealtimeGateway(jwt, {} as any);
    const client = {
      handshake: { auth: { token: 'expired.jwt.token' }, headers: {} },
      data: {},
      emit: vi.fn(),
      disconnect: vi.fn(),
      join: vi.fn(),
    } as any;

    await gateway.handleConnection(client);
    expect(client.emit).toHaveBeenCalledWith('auth:error', { code: 'TOKEN_EXPIRED' });
    expect(client.disconnect).toHaveBeenCalledWith(true);
  });
});
