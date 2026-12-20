import {
  ConflictException,
  ForbiddenException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  Prisma,
  OrderItemStatus,
  OrderStatus,
  ReservationStatus,
  RoleName,
} from '../../../generated/prisma/client.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { MailService } from '../../mail/mail.service.js';
import { WorkflowsService, requiredDeposit, reservationInstant } from '../workflows.service.js';

function makeService(mailService?: MailService) {
  const prisma = {
    order: { findMany: vi.fn(), findUnique: vi.fn(), updateMany: vi.fn() },
    orderItem: { findUnique: vi.fn(), updateMany: vi.fn(), findUniqueOrThrow: vi.fn() },
    reservation: { findMany: vi.fn(), create: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(), updateMany: vi.fn() },
    menuItem: { findMany: vi.fn() },
    table: { findMany: vi.fn() },
    user: { findUnique: vi.fn() },
    auditLog: { create: vi.fn(), findFirst: vi.fn() },
    $queryRaw: vi.fn(),
    $transaction: vi.fn(async (callback: unknown) =>
      typeof callback === 'function' ? callback(prisma) : Promise.all(callback as Promise<unknown>[]),
    ),
  };
  return { service: new WorkflowsService(prisma as unknown as PrismaService, mailService), prisma };
}

const chef: AuthenticatedUser = {
  userId: 'chef-id',
  email: null,
  phone: 'n/a',
  fullName: 'Test Chef',
  role: RoleName.CHEF,
};

describe('WorkflowsService', () => {
  it('flags unlinked deposit records for management without claiming a refund', async () => {
    const { service, prisma } = makeService();
    const rows = ['PENDING','PAID','REFUNDED'].map(depositStatus => ({ depositStatus }));
    prisma.reservation.findMany.mockResolvedValue(rows);
    const view = await service.listReservations({ ...chef, role: RoleName.MANAGER });
    expect(view.map(r => 'depositReview' in r && r.depositReview)).toEqual([null, 'UNLINKED_PAID', 'UNLINKED_REFUND']);
    expect(await service.listReservations({ ...chef, role: RoleName.CUSTOMER })).toEqual(rows);
  });
  it('serializes staff confirmation and audits only the successful pending transition', async () => {
    const { service, prisma } = makeService();
    const actor = { ...chef, role: RoleName.MANAGER };
    const pending = { id: 'r', status: ReservationStatus.PENDING };
    const confirmed = { ...pending, status: ReservationStatus.CONFIRMED };
    prisma.reservation.findUnique.mockResolvedValueOnce(pending).mockResolvedValueOnce(confirmed);
    prisma.reservation.findUniqueOrThrow.mockResolvedValue(confirmed);
    prisma.reservation.updateMany.mockResolvedValue({ count: 1 });
    await service.confirmReservation('r', { status: ReservationStatus.CONFIRMED }, actor);
    await expect(service.confirmReservation('r', { status: ReservationStatus.CONFIRMED }, actor))
      .rejects.toThrow(ConflictException);
    expect(prisma.$queryRaw.mock.calls[0]![0].sql).toContain('FROM "reservations"');
    expect(prisma.$queryRaw.mock.calls[0]![0].sql).toContain('FOR UPDATE');
    expect(prisma.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(prisma.reservation.findUnique.mock.invocationCallOrder[0]!);
    expect(prisma.reservation.updateMany).toHaveBeenCalledWith({
      where: { id: 'r', status: 'PENDING' }, data: { status: 'CONFIRMED' },
    });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('cannot use confirmation to cancel a booking', async () => {
    const { service, prisma } = makeService();
    await expect(service.confirmReservation('r', { status: ReservationStatus.CANCELLED }, { ...chef, role: RoleName.ADMIN }))
      .rejects.toThrow(UnprocessableEntityException);
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('leaves history alone when a reservation has already been cancelled by the time a conflict retries', async () => {
    const { service, prisma } = makeService();
    prisma.$queryRaw.mockRejectedValueOnce({ code: 'P2034' }).mockResolvedValueOnce([{ id: 'r' }]);
    prisma.reservation.findUnique.mockResolvedValue({ id: 'r', status: ReservationStatus.CANCELLED });
    await expect(service.confirmReservation('r', { status: ReservationStatus.CONFIRMED }, { ...chef, role: RoleName.MANAGER }))
      .rejects.toThrow(ConflictException);
    expect(prisma.$transaction).toHaveBeenCalledTimes(2);
    expect(prisma.reservation.updateMany).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it('denies kitchen queue access to Waiters even when a legacy permission exists', async () => {
    const { service, prisma } = makeService();
    await expect(
      service.getKitchenQueue({ ...chef, role: RoleName.WAITER }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.order.findMany).not.toHaveBeenCalled();
  });

  it('denies Waiters kitchen item transitions even when the permission is present', async () => {
    const { service, prisma } = makeService();
    await expect(
      service.updateKitchenItem('item-id', { status: OrderItemStatus.COOKING }, { ...chef, role: RoleName.WAITER }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.orderItem.findUnique).not.toHaveBeenCalled();
  });

  it('only advances kitchen items from PENDING to COOKING or COOKING to READY', async () => {
    const { service, prisma } = makeService();
    prisma.order.findUnique.mockResolvedValue({ id: 'order-id', status: OrderStatus.CREATED });
    prisma.orderItem.findUnique.mockResolvedValue({
      id: 'item-id',
      orderId: 'order-id',
      itemStatus: OrderItemStatus.PENDING,
      order: { status: OrderStatus.CREATED },
    });
    prisma.orderItem.updateMany.mockResolvedValue({ count: 1 });
    prisma.orderItem.findUniqueOrThrow.mockResolvedValue({ id: 'item-id' });
    await expect(
      service.updateKitchenItem('item-id', { status: OrderItemStatus.READY }, chef),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('derives reservation ownership from the authenticated user profile', async () => {
    const { service, prisma } = makeService();
    const createdAt = new Date();
    const futureVn = new Date(Date.now() + 2 * 86_400_000);
    const datePart = futureVn.toISOString().slice(0, 10);
    const reservationTime = reservationInstant(`${datePart}T12:00:00+07:00`);
    prisma.user.findUnique.mockResolvedValue({ isActive: true, fullName: 'Customer', phone: '555' });
    prisma.reservation.create.mockResolvedValue({
      id: 'reservation-id',
      guestName: 'Customer',
      partySize: 2,
      reservationTime,
      specialRequest: null,
      status: ReservationStatus.PENDING,
      createdAt,
    });
    await service.createReservation(
      { partySize: 2, reservationTime: reservationTime.toISOString() },
      { ...chef, userId: 'customer-id', role: RoleName.CUSTOMER },
    );
    expect(prisma.reservation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ customerId: 'customer-id', guestPhone: '555' }),
      }),
    );
  });

  const customer = { ...chef, userId: 'owner', role: RoleName.CUSTOMER };
  const clock = new Date('2026-12-15T15:00:00Z'); // 22:00 in Ho Chi Minh City.
  function booking(ms: number) {
    const { service, prisma } = makeService();
    const row = { id: 'r', customerId: 'owner', reservationTime: new Date(clock.getTime() + ms),
      status: 'PENDING', tableId: null, diningSession: null, depositAmount: new Prisma.Decimal(0), depositStatus: 'PENDING' };
    prisma.$queryRaw.mockResolvedValue([{ id: 'r' }]);
    prisma.reservation.findUnique.mockResolvedValue(row);
    prisma.reservation.updateMany.mockResolvedValue({ count: 1 });
    return { row, prisma, cancel: () => service.cancelReservation('r', customer) };
  }

  it('parses Vietnam local input and explicit instants consistently across midnight', () => {
    expect(reservationInstant('2026-12-16T03:00:00').toISOString()).toBe('2026-12-15T20:00:00.000Z');
    expect(reservationInstant('2026-12-16T03:00:00+07:00')).toEqual(reservationInstant('2026-12-15T20:00:00Z'));
  });

  it.each(['PENDING', 'PAID', 'REFUNDED'])('allows the exact five-hour boundary and preserves %s deposit history', async status => {
    const time = vi.spyOn(Date, 'now').mockReturnValue(clock.getTime());
    try {
      const { prisma, cancel, row } = booking(18000000);
      row.depositStatus = status;
      row.depositAmount = new Prisma.Decimal(200000);
      await expect(cancel()).resolves.toMatchObject({ status: 'CANCELLED' });
      expect(prisma.reservation.updateMany.mock.calls[0]![0].data).toEqual({ status: 'CANCELLED' });
      expect(prisma.auditLog.create.mock.calls[0]![0].data).toMatchObject({
        entityId: 'r', userId: 'owner', action: 'RESERVATION_CANCELLED',
        newValues: { recordedDepositStatus: status, recordedDepositAmount: '200000.00' } });
      row.status = 'CANCELLED';
      prisma.auditLog.findFirst.mockResolvedValue({ id: 'history' });
      await cancel();
      expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    } finally { time.mockRestore(); }
  });

  it('checks the cutoff again after a serialization retry and does not write when a millisecond late', async () => {
    const time = vi.spyOn(Date, 'now').mockReturnValue(clock.getTime() + 1);
    try {
      const { prisma, cancel } = booking(18000000);
      prisma.$queryRaw.mockRejectedValueOnce({ code: 'P2034' });
      await expect(cancel()).rejects.toThrow(ConflictException);
      expect(prisma.$transaction).toHaveBeenCalledTimes(2);
      expect(prisma.reservation.updateMany).not.toHaveBeenCalled();
      expect(prisma.auditLog.create).not.toHaveBeenCalled();
    } finally { time.mockRestore(); }
  });

  it.each([{ status: 'CONFIRMED' }, { status: 'COMPLETED' }, { status: 'CANCELLED' }, { tableId: 't' },
    { diningSession: { id: 's' } }])('protects staff-managed or terminal reservation %j', async change => {
    const { row, cancel, prisma } = booking(18000001);
    row.reservationTime = new Date(Date.now() + 86400000);
    Object.assign(row, change);
    await expect(cancel()).rejects.toThrow(ConflictException);
    expect(prisma.reservation.updateMany).not.toHaveBeenCalled();
  });

  it('requires a Customer and scopes the lock and conditional mutation to the owner', async () => {
    const { service } = makeService();
    await expect(service.cancelReservation('r', chef)).rejects.toThrow(ForbiddenException);
    const { prisma, cancel, row } = booking(18000001);
    prisma.$queryRaw.mockResolvedValueOnce([]);
    await expect(cancel()).rejects.toMatchObject({ status: 404 });
    expect(prisma.$queryRaw.mock.calls[0]![0].values).toContain('owner');
    expect(prisma.reservation.findUnique).not.toHaveBeenCalled();
    row.reservationTime = new Date(Date.now() + 86400000);
    prisma.reservation.updateMany.mockResolvedValue({ count: 0 });
    await expect(cancel()).rejects.toThrow(ConflictException);
    expect(prisma.reservation.updateMany.mock.calls[0]![0].where).toMatchObject({ customerId: 'owner', status: 'PENDING' });
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
  });

  it.each([
    ['0', 0],
    ['30', 0],
    ['50', 0],
    ['50.01', 15],
    ['51', 15.3],
    ['86', 25.8],
  ])('calculates the USD deposit on a $%s food pre-order', (value, amount) => {
    expect(requiredDeposit(new Prisma.Decimal(value)).toNumber()).toBe(amount);
  });

  it('rejects past reservation times', async () => {
    const { service } = makeService();
    await expect(
      service.createReservation(
        { partySize: 2, reservationTime: new Date(Date.now() - 60_000).toISOString() },
        { ...chef, role: RoleName.CUSTOMER },
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects reservation times outside 08:00-22:00 or non-15-minute intervals in Asia/Ho_Chi_Minh', async () => {
    const { service, prisma } = makeService();
    const futureDate = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const actor = { ...chef, userId: 'customer-id', role: RoleName.CUSTOMER };

    await expect(
      service.createReservation({ partySize: 2, reservationTime: `${futureDate}T07:00:00+07:00` }, actor),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    await expect(
      service.createReservation({ partySize: 2, reservationTime: `${futureDate}T22:15:00+07:00` }, actor),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    await expect(
      service.createReservation({ partySize: 2, reservationTime: `${futureDate}T12:07:00+07:00` }, actor),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    expect(prisma.reservation.create).not.toHaveBeenCalled();

    prisma.user.findUnique.mockResolvedValue({ isActive: true, fullName: 'Customer', phone: '555' });
    prisma.reservation.create.mockResolvedValue({
      id: 'res-ok',
      guestName: 'Customer',
      partySize: 2,
      reservationTime: reservationInstant(`${futureDate}T08:00:00+07:00`),
      specialRequest: null,
      depositAmount: new Prisma.Decimal(0),
      depositStatus: 'PENDING',
      status: ReservationStatus.PENDING,
      createdAt: new Date(),
    });
    await expect(
      service.createReservation({ partySize: 2, reservationTime: `${futureDate}T08:00:00+07:00` }, actor),
    ).resolves.toMatchObject({ id: 'res-ok' });

    expect(service.getReservationOperatingHours()).toEqual({
      openTime: '08:00',
      closeTime: '22:00',
      openMinutes: 480,
      closeMinutes: 1320,
      stepMinutes: 15,
      timezone: 'Asia/Ho_Chi_Minh',
    });
  });

  it('sends confirmation email using the logged-in customer email and preserves reservation if email fails', async () => {
    const futureDate = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const reservationTime = reservationInstant(`${futureDate}T12:00:00+07:00`);
    const actor = { ...chef, userId: 'customer-id', role: RoleName.CUSTOMER };

    const mailSuccess = {
      sendReservationConfirmation: vi.fn().mockResolvedValue({
        status: 'SENT',
        sent: true,
        recipient: 'real.customer@example.com',
        messageId: 'msg-123',
      }),
    };
    const { service: okService, prisma: okPrisma } = makeService(mailSuccess as unknown as MailService);
    okPrisma.user.findUnique.mockResolvedValue({
      isActive: true,
      fullName: 'Real Customer',
      phone: '0942005248',
      email: 'real.customer@example.com',
    });
    okPrisma.menuItem.findMany.mockResolvedValue([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Dragon Roll', price: new Prisma.Decimal(15) },
    ]);
    okPrisma.reservation.create.mockResolvedValue({
      id: 'res-email-ok',
      guestName: 'Real Customer',
      partySize: 4,
      reservationTime,
      specialRequest: null,
      depositAmount: new Prisma.Decimal(0),
      depositStatus: 'PENDING',
      status: ReservationStatus.PENDING,
      createdAt: new Date(),
    });

    const okResult = await okService.createReservation(
      {
        partySize: 4,
        reservationTime: `${futureDate}T12:00:00+07:00`,
        preOrderItems: [{ menuItemId: '11111111-1111-4111-8111-111111111111', quantity: 2 }],
      },
      actor,
    );
    expect(mailSuccess.sendReservationConfirmation).toHaveBeenCalledWith(
      expect.objectContaining({
        recipientEmail: 'real.customer@example.com',
        customerName: 'Real Customer',
        reservationId: 'res-email-ok',
        preOrderTotal: '30.00',
        depositAmount: '0.00',
        depositStatus: 'PENDING',
        items: [
          expect.objectContaining({
            menuItemName: 'Dragon Roll',
            quantity: 2,
            unitPrice: '15.00',
          }),
        ],
      }),
    );
    expect(okResult).toMatchObject({
      id: 'res-email-ok',
      preOrderTotal: '30.00',
      remainingAmount: '30.00',
      emailNotification: { status: 'SENT', sent: true, recipient: 'real.customer@example.com' },
    });

    // > $50 pre-order ($86 -> $25.80 deposit, $60.20 remaining)
    okPrisma.menuItem.findMany.mockResolvedValue([
      { id: '11111111-1111-4111-8111-111111111111', name: 'Dragon Roll', price: new Prisma.Decimal(15) },
      { id: '22222222-2222-4222-8222-222222222222', name: 'Spicy Tuna Roll', price: new Prisma.Decimal(11) },
    ]);
    okPrisma.reservation.create.mockResolvedValue({
      id: 'res-deposit-86',
      guestName: 'Real Customer',
      partySize: 4,
      reservationTime,
      specialRequest: null,
      depositAmount: new Prisma.Decimal('25.80'),
      depositStatus: 'PENDING',
      status: ReservationStatus.PENDING,
      createdAt: new Date(),
    });
    const overThresholdResult = await okService.createReservation(
      {
        partySize: 4,
        reservationTime: `${futureDate}T12:00:00+07:00`,
        preOrderItems: [
          { menuItemId: '11111111-1111-4111-8111-111111111111', quantity: 5 },
          { menuItemId: '22222222-2222-4222-8222-222222222222', quantity: 1 },
        ],
      },
      actor,
    );
    expect(overThresholdResult).toMatchObject({
      id: 'res-deposit-86',
      preOrderTotal: '86.00',
      remainingAmount: '60.20',
    });
    expect(Number(overThresholdResult.depositAmount)).toBe(25.8);

    const mailFailing = {
      sendReservationConfirmation: vi.fn().mockRejectedValue(new Error('SMTP down')),
    };
    const { service: failService, prisma: failPrisma } = makeService(mailFailing as unknown as MailService);
    failPrisma.user.findUnique.mockResolvedValue({
      isActive: true,
      fullName: 'Real Customer',
      phone: '0942005248',
      email: 'real.customer@example.com',
    });
    failPrisma.reservation.create.mockResolvedValue({
      id: 'res-email-fail',
      guestName: 'Real Customer',
      partySize: 2,
      reservationTime,
      specialRequest: null,
      depositAmount: new Prisma.Decimal(0),
      depositStatus: 'PENDING',
      status: ReservationStatus.PENDING,
      createdAt: new Date(),
    });

    const failResult = await failService.createReservation(
      { partySize: 2, reservationTime: `${futureDate}T12:00:00+07:00` },
      actor,
    );
    expect(failResult).toMatchObject({
      id: 'res-email-fail',
      emailNotification: {
        status: 'FAILED',
        sent: false,
        recipient: 'real.customer@example.com',
        reason: 'SMTP down',
      },
    });
  });

  it('keeps reservation creation Customer-only', async () => {
    const { service, prisma } = makeService();
    await expect(
      service.createReservation(
        { partySize: 2, reservationTime: new Date(Date.now() + 60_000).toISOString() },
        chef,
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.reservation.create).not.toHaveBeenCalled();
  });
});

describe('confirmed booking allocation', () => {
  it.each(['other', 'occupied', 'capacity', 'overlap', 'eligible'])('handles %s under lock', async scenario => {
    const {service,prisma} = makeService();
    prisma.reservation.findUnique.mockResolvedValue({id:'r',tableId:null,partySize:4,status:'CONFIRMED',
      reservationTime:new Date(Date.now()+86400000)});
    Object.assign(prisma.table,{findUnique: async()=>({id:'t',capacity:scenario==='capacity'?3:4,
      status:scenario==='occupied'?'OCCUPIED':'AVAILABLE',diningSessions:[]})});
    Object.assign(prisma.reservation,{findFirst: async()=>scenario==='overlap'?{id:'other'}:null});
    prisma.reservation.updateMany.mockResolvedValue({count:1});
    const result=service.allocateTable('r','t',{...chef,role:scenario==='other'?'CHEF':'MANAGER'});
    if(scenario==='eligible') await expect(result).resolves.toEqual({id:'r',tableId:'t'});
    else await expect(result).rejects.toThrow();
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(scenario==='eligible'?1:0);
  });
});

describe('priority and pending-line rejection', () => {
  it('requires an authorized actor and a reason', async () => {
    const { service } = makeService();
    await expect(service.prioritize('line', { ...chef, role:RoleName.CUSTOMER })).rejects.toThrow(ForbiddenException);
    await expect(service.updateKitchenItem('line',{status:'REJECTED', rejectionReason:'  '},chef)).rejects.toThrow('reason');
  });
  it.each(['CANCELLED','IN_PROGRESS','SERVED'] as const)('reconciles the remaining lines to %s', async status => {
    const {service,prisma} = makeService();
    prisma.order.findUnique.mockResolvedValue({id:'o',status:'IN_PROGRESS'});
    prisma.orderItem.findUnique.mockResolvedValue({id:'line',orderId:'o',itemStatus:'PENDING'});
    prisma.orderItem.updateMany.mockResolvedValue({count:1});
    Object.assign(prisma.orderItem,{findMany: async () => status==='CANCELLED'?[]:[
      {unitPrice:new Prisma.Decimal(50),quantity:2,itemStatus:status==='SERVED'?'SERVED':'COOKING'},
    ]});
    const update=vi.fn();
    Object.assign(prisma.order,{update});
    await service.updateKitchenItem('line',{status:'REJECTED', rejectionReason:'ingredient'},chef);
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      userId: chef.userId, oldValues: {status: 'PENDING', orderStatus: 'IN_PROGRESS'},
      newValues: {role: 'CHEF', status: 'REJECTED', rejectionReason: 'ingredient', orderStatus: status},
    });
    expect(update.mock.calls[0][0].data.status).toBe(status);
    expect(update.mock.calls[0][0].data.totalAmount.toNumber()).toBe(status==='CANCELLED'?0:100);
    expect(prisma.auditLog.create).toHaveBeenCalledOnce();
  });
  it('refuses to reject a cooked line',async()=>{
    const { service,prisma } = makeService();
    prisma.order.findUnique.mockResolvedValue({id:'o',status:'IN_PROGRESS'});
    prisma.orderItem.findUnique.mockResolvedValue({id:'line',orderId:'o',itemStatus:'COOKING'});
    await expect(service.updateKitchenItem('line',{status:'REJECTED',rejectionReason:'late'},chef)).rejects.toThrow(ConflictException);
    expect(prisma.orderItem.updateMany).not.toHaveBeenCalled();
  });
});
