import { BadRequestException, NotFoundException, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import { CreateCategoryDto, SetAvailabilityDto } from '../dto/catalog.dto.js';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { CatalogService } from '../catalog.service.js';

function makeService() {
  const prisma = {
    category: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    menuItem: {
      findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), findUniqueOrThrow: vi.fn(),
      create: vi.fn(), update: vi.fn(), count: vi.fn(),
    },
    inventoryItem: { count: vi.fn() },
    recipe: { upsert: vi.fn() },
    $transaction: vi.fn(async (arg: unknown) => {
      if (typeof arg === 'function') return (arg as (tx: unknown) => unknown)(prisma);
      return Promise.all(arg as Promise<unknown>[]);
    }),
  };
  return { service: new CatalogService(prisma as unknown as PrismaService), prisma };
}

describe('CatalogService', () => {
  it('rejects whitespace names and prevents string false from enabling a menu item', async () => {
    const pipe = new ValidationPipe({ transform: true, transformOptions: { enableImplicitConversion: true } });
    const body = { type: 'body' as const, metatype: SetAvailabilityDto };
    await expect(pipe.transform({ name: '  ' }, { ...body, metatype: CreateCategoryDto })).rejects.toBeInstanceOf(BadRequestException);
    await expect(pipe.transform({ isAvailable: 'false' }, body)).rejects.toBeInstanceOf(BadRequestException);
    await expect(pipe.transform({ isAvailable: false }, body)).resolves.toMatchObject({ isAvailable: false });
  });

  it('only lists active public categories', async () => {
    const { service, prisma } = makeService();
    prisma.category.findMany.mockResolvedValue([]);
    await service.listPublicCategories();
    expect(prisma.category.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { isActive: true } }),
    );
  });

  it('filters public menu items to available items in active categories', async () => {
    const { service, prisma } = makeService();
    prisma.menuItem.findMany.mockResolvedValue([]);
    prisma.menuItem.count.mockResolvedValue(0);
    await service.listPublicMenu({ page: 1, pageSize: 20, search: 'tea' });
    expect(prisma.menuItem.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          isAvailable: true,
          category: { isActive: true },
          name: { contains: 'tea', mode: 'insensitive' },
        }),
      }),
    );
  });

  it('does not expose hidden items through public item details', async () => {
    const { service, prisma } = makeService();
    prisma.menuItem.findFirst.mockResolvedValue(null);
    await expect(service.getPublicMenuItem('item-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('rejects a menu item linked to a missing category', async () => {
    const { service, prisma } = makeService();
    prisma.category.findUnique.mockResolvedValue(null);
    await expect(
      service.createMenuItem({ categoryId: 'missing', name: 'Soup', price: 5 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.menuItem.create).not.toHaveBeenCalled();
  });

  it('validates recipe inventory relations before creating the menu item', async () => {
    const { service, prisma } = makeService();
    prisma.category.findUnique.mockResolvedValue({ id: 'cat-1' });
    prisma.inventoryItem.count.mockResolvedValue(0);
    await expect(
      service.createMenuItem({
        categoryId: 'cat-1',
        name: 'Soup',
        price: 5,
        recipeItems: [{ inventoryItemId: 'missing', quantityRequired: 1 }],
      }),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    expect(prisma.menuItem.create).not.toHaveBeenCalled();
  });
});
