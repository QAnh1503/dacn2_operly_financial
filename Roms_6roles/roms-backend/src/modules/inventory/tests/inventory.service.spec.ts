import { Prisma } from '../../../generated/prisma/client.js';
import { consumeRecipe } from '../consume-recipe.js';
import { ConflictException, UnprocessableEntityException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../../../auth/decorators/current-user.decorator.js';
import { InventoryService } from '../inventory.service.js';

function makeService() {
  const prisma = {
    inventoryItem: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      findUniqueOrThrow: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    stockReceipt: { create: vi.fn() },
    stockMovement: { create: vi.fn(), findMany: vi.fn() },
    auditLog: { findUnique: vi.fn(), create: vi.fn() },
    $transaction: vi.fn(async (callback: unknown) =>
      typeof callback === 'function' ? callback(prisma) : Promise.all(callback as Promise<unknown>[]),
    ),
  };
  return { service: new InventoryService(prisma as unknown as PrismaService), prisma };
}

const manager: AuthenticatedUser = {
  userId: 'manager-id',
  email: null,
  phone: 'n/a',
  fullName: 'Manager',
  role: 'MANAGER' as AuthenticatedUser['role'],
};

describe('InventoryService', () => {
  it('rejects receipts with duplicate inventory lines', async () => {
    const { service } = makeService();
    await expect(
      service.createReceipt(
        {
          details: [
            { inventoryItemId: 'item-id', quantity: 1, unitPrice: 3 },
            { inventoryItemId: 'item-id', quantity: 2, unitPrice: 3 },
          ],
        },
        manager,
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('rejects an adjustment that would make stock negative', async () => {
    const { service, prisma } = makeService();
    prisma.inventoryItem.findUnique.mockResolvedValue({
      id: 'item-id',
      currentStock: { toString: () => '2.000' },
      itemName: 'Rice',
    });
    prisma.inventoryItem.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.adjustStock('item-id', { quantityDelta: -3, reason: 'Correction' }, manager, 'de72fb17-12cc-4851-88a2-61b853792543'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.stockMovement.create).not.toHaveBeenCalled();
  });
});

describe('cooking consumption', () => {
  it('uses line quantity and records one positive OUT_COOKING movement with the post-debit balance', async () => {
    const tx = { recipe: { findMany: async () => [{inventoryItemId:'i',quantityRequired:new Prisma.Decimal('0.125')}] },
      inventoryItem: { updateMany: vi.fn().mockResolvedValue({ count: 1 }),
        findUniqueOrThrow: async () => ({ currentStock: new Prisma.Decimal('1.75') }) },
      stockMovement: { create: vi.fn() } };
    await consumeRecipe(tx as never, { id:'line', menuItemId:'dish', quantity:2 }, 'chef');
    expect(tx.inventoryItem.updateMany.mock.calls[0][0].where.currentStock.gte.toString()).toBe('0.25');
    expect(tx.stockMovement.create.mock.calls[0][0].data).toMatchObject({ movementType:'OUT_COOKING',
      createdById:'chef', orderItemId:'line', balanceAfter:new Prisma.Decimal('1.75'), quantity:new Prisma.Decimal('0.25') });
  });
  it('does not post a movement if the conditional decrement loses a race', async () => {
    const tx = { recipe: { findMany: async () => [{inventoryItemId:'i',quantityRequired:new Prisma.Decimal(1)}] },
      inventoryItem: { updateMany: async () => ({ count:0 }) }, stockMovement: { create: vi.fn() } };
    await expect(consumeRecipe(tx as never, { id:'line',menuItemId:'dish',quantity:1 }, 'chef')).rejects.toThrow(ConflictException);
    expect(tx.stockMovement.create).not.toHaveBeenCalled();
  });
});
