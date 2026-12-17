import 'reflect-metadata';
import { ValidationPipe, type Type } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { CreateMenuItemDto, UpdateMenuItemDto, RecipeInputDto } from './catalog/dto/catalog.dto.js';
import { OrderItemInputDto } from './operations/dto/operations.dto.js';
import { CreateReservationDto, ReservationDishDto } from './workflows/dto/workflows.dto.js';
import { StockReceiptLineDto, StockAdjustmentDto } from './inventory/dto/inventory.dto.js';
import { CreatePaymentDto, CreateRefundRequestDto, DiscountRequestDto, SplitPartDto } from './finance/dto/finance.dto.js';
import { MAX_MONEY, MAX_STOCK, assertNumber } from './numeric.js';

const pipe = new ValidationPipe({ whitelist: true, transform: true, transformOptions: { enableImplicitConversion: true } });
const id = '11111111-1111-4111-8111-111111111111';
const read = (metatype: Type, body: object) => pipe.transform(body, { type: 'body', metatype });

describe('numeric boundaries through the application validation pipe', () => {
  it.each([false, true, '', ' ', '0x10', '1e1', '+1', '1.', '1.999', '00.000000000001', [], [1],
    NaN, Infinity, -Infinity, -1, 1.234, 1e10])('rejects invalid currency %j', async amount => {
    await expect(read(UpdateMenuItemDto, { price: amount })).rejects.toThrow();
    await expect(read(CreatePaymentDto, { paymentMethod: 'CASH', amountPaid: amount })).rejects.toThrow();
    await expect(read(CreateRefundRequestDto, { paymentId: id, reason: 'r', amount })).rejects.toThrow();
  });
  it.each([true, false, 0, -1, 0.1, '1x', Infinity, 2147483648])('checks quantities %j', async quantity => {
    await expect(read(OrderItemInputDto, { menuItemId: id, quantity })).rejects.toThrow();
    await expect(read(ReservationDishDto, { menuItemId: id, quantity })).rejects.toThrow();
    await expect(read(CreateReservationDto, { partySize: quantity, reservationTime: '2030-01-01' })).rejects.toThrow();
  });
  it('retains valid decimal strings, zero prices and stock precision', async () => {
    expect((await read(CreateMenuItemDto, { categoryId: id, name: 'dish', price: '0' })).price).toBe(0);
    expect((await read(CreatePaymentDto, { paymentMethod: 'CASH', amountPaid: '9999999999.99' })).amountPaid).toBe(MAX_MONEY);
    expect((await read(StockReceiptLineDto, { inventoryItemId: id, quantity: '0.001', unitPrice: '0.01' })).quantity).toBe(0.001);
    await expect(read(RecipeInputDto, { inventoryItemId: id, quantityRequired: MAX_STOCK })).resolves.toBeDefined();
    await expect(read(StockAdjustmentDto, { reason: 'count', quantityDelta: '-0.001' })).resolves.toBeDefined();
  });
  it.each([true, ' ', 0, 0.0001, 1e9])('guards stock writes %j', async quantity => {
    await expect(read(StockAdjustmentDto, { reason: 'count', quantityDelta: quantity })).rejects.toThrow();
    await expect(read(StockReceiptLineDto, { inventoryItemId: id, quantity, unitPrice: 2 })).rejects.toThrow();
  });
  it('bounds percentages and split amounts at both layers', async () => {
    await expect(read(DiscountRequestDto, { reason: 'r', percentage: 100 })).resolves.toBeDefined();
    for (const p of [0, 100.01, NaN, Infinity, 0.001]) {
      await expect(read(DiscountRequestDto, { reason: 'r', percentage: p })).rejects.toThrow();
      expect(() => assertNumber(p, 0.01, 100, 2)).toThrow();
    }
    await expect(read(SplitPartDto, { amount: 1e10 })).rejects.toThrow();
  });
});
