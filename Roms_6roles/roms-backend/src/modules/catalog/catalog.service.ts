import { assertNumber, MAX_MONEY, MAX_STOCK } from '../numeric.js';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type {
  CatalogQueryDto,
  CreateCategoryDto,
  CreateMenuItemDto,
  UpdateCategoryDto,
  UpdateMenuItemDto,
} from './dto/catalog.dto.js';

const publicMenuItemSelect = {
  id: true,
  name: true,
  description: true,
  price: true,
  imageUrl: true,
  isAvailable: true,
  category: { select: { id: true, name: true } },
} satisfies Prisma.MenuItemSelect;

const staffMenuItemSelect = {
  id: true,
  categoryId: true,
  name: true,
  description: true,
  price: true,
  costPrice: true,
  imageUrl: true,
  isAvailable: true,
  isRecommendable: true,
  createdAt: true,
  updatedAt: true,
  category: { select: { id: true, name: true, isActive: true } },
  recipes: {
    select: {
      inventoryItemId: true,
      quantityRequired: true,
      inventoryItem: { select: { itemName: true, unit: true } },
    },
    orderBy: { inventoryItemId: 'asc' },
  },
} satisfies Prisma.MenuItemSelect;

const kitchenMenuItemSelect = {
  id: true,
  name: true,
  description: true,
  price: true,
  imageUrl: true,
  isAvailable: true,
  updatedAt: true,
  category: { select: { id: true, name: true, isActive: true } },
} satisfies Prisma.MenuItemSelect;

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async listPublicCategories() {
    return this.prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, displayOrder: true },
    });
  }

  async listPublicMenu(query: CatalogQueryDto) {
    const where: Prisma.MenuItemWhereInput = {
      isAvailable: true,
      category: { isActive: true },
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search?.trim()
        ? { name: { contains: query.search.trim(), mode: 'insensitive' } }
        : {}),
    };
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.menuItem.findMany({
        where,
        orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: publicMenuItemSelect,
      }),
      this.prisma.menuItem.count({ where }),
    ]);
    return {
      data: items,
      pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) },
    };
  }

  async getPublicMenuItem(id: string) {
    const item = await this.prisma.menuItem.findFirst({
      where: { id, isAvailable: true, category: { isActive: true } },
      select: publicMenuItemSelect,
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  listStaffCategories() {
    return this.prisma.category.findMany({
      orderBy: [{ displayOrder: 'asc' }, { name: 'asc' }],
    });
  }

  createCategory(dto: CreateCategoryDto) {
    if (dto.displayOrder !== undefined) assertNumber(dto.displayOrder, 0, 2147483647);
    return this.prisma.category.create({
      data: {
        name: dto.name.trim(),
        displayOrder: dto.displayOrder ?? 0,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    if (dto.displayOrder !== undefined) assertNumber(dto.displayOrder, 0, 2147483647);
    await this.ensureCategory(id);
    return this.prisma.category.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.displayOrder !== undefined ? { displayOrder: dto.displayOrder } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async listStaffMenu(query: CatalogQueryDto) {
    return this.prisma.menuItem.findMany({
      where: {
        ...(query.categoryId ? { categoryId: query.categoryId } : {}),
        ...(query.search?.trim()
          ? { name: { contains: query.search.trim(), mode: 'insensitive' } }
          : {}),
      },
      orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
      skip: ((query.page || 1) - 1) * (query.pageSize || 20),
      take: query.pageSize || 20,
      select: staffMenuItemSelect,
    });
  }

  async listKitchenMenu(query: CatalogQueryDto) {
    const where: Prisma.MenuItemWhereInput = {
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search?.trim() ? { name: { contains: query.search.trim(), mode: 'insensitive' } } : {}),
    };
    const page = query.page || 1;
    const pageSize = query.pageSize || 20;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.menuItem.findMany({
        where,
        orderBy: [{ category: { displayOrder: 'asc' } }, { name: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: kitchenMenuItemSelect,
      }),
      this.prisma.menuItem.count({ where }),
    ]);
    return { data, pagination: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } };
  }

  async createMenuItem(dto: CreateMenuItemDto) {
    assertNumber(dto.price, 0, MAX_MONEY, 2);
    if (dto.costPrice !== undefined) assertNumber(dto.costPrice, 0, MAX_MONEY, 2);
    await this.ensureCategory(dto.categoryId);
    await this.ensureRecipeItems(dto.recipeItems);
    return this.prisma.menuItem.create({
      data: {
        categoryId: dto.categoryId,
        name: dto.name.trim(),
        description: dto.description,
        price: dto.price,
        costPrice: dto.costPrice,
        imageUrl: dto.imageUrl,
        isRecommendable: dto.isRecommendable ?? true,
        ...(dto.recipeItems?.length
          ? {
              recipes: {
                create: dto.recipeItems.map((recipe) => ({
                  inventoryItemId: recipe.inventoryItemId,
                  quantityRequired: recipe.quantityRequired,
                })),
              },
            }
          : {}),
      },
      select: staffMenuItemSelect,
    });
  }

  async updateMenuItem(id: string, dto: UpdateMenuItemDto) {
    if (dto.price !== undefined) assertNumber(dto.price, 0, MAX_MONEY, 2);
    if (dto.costPrice !== undefined) assertNumber(dto.costPrice, 0, MAX_MONEY, 2);
    await this.ensureMenuItem(id);
    if (dto.categoryId) await this.ensureCategory(dto.categoryId);
    await this.ensureRecipeItems(dto.recipeItems);

    return this.prisma.$transaction(async (tx) => {
      const data: Prisma.MenuItemUpdateInput = {
        ...(dto.categoryId ? { category: { connect: { id: dto.categoryId } } } : {}),
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.price !== undefined ? { price: dto.price } : {}),
        ...(dto.costPrice !== undefined ? { costPrice: dto.costPrice } : {}),
        ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
        ...(dto.isRecommendable !== undefined
          ? { isRecommendable: dto.isRecommendable }
          : {}),
      };
      if (Object.keys(data).length) {
        await tx.menuItem.update({ where: { id }, data });
      }
      // Recipe edits are additive/upserts; existing recipe rows are never deleted.
      for (const recipe of dto.recipeItems ?? []) {
        await tx.recipe.upsert({
          where: {
            menuItemId_inventoryItemId: {
              menuItemId: id,
              inventoryItemId: recipe.inventoryItemId,
            },
          },
          create: {
            menuItemId: id,
            inventoryItemId: recipe.inventoryItemId,
            quantityRequired: recipe.quantityRequired,
          },
          update: { quantityRequired: recipe.quantityRequired },
        });
      }
      return tx.menuItem.findUniqueOrThrow({
        where: { id },
        select: staffMenuItemSelect,
      });
    });
  }

  async setAvailability(id: string, isAvailable: boolean) {
    await this.ensureMenuItem(id);
    return this.prisma.menuItem.update({
      where: { id },
      data: { isAvailable },
      select: staffMenuItemSelect,
    });
  }

  async deleteMenuItem(id: string) {
    await this.ensureMenuItem(id);
    const orderCount = await this.prisma.orderItem.count({ where: { menuItemId: id } });
    if (orderCount > 0) {
      throw new ConflictException('Cannot delete a dish with existing order history; disable availability instead.');
    }
    return this.prisma.$transaction(async (tx) => {
      await tx.recipe.deleteMany({ where: { menuItemId: id } });
      await tx.dishProfitability.deleteMany({ where: { menuItemId: id } });
      await tx.menuItem.delete({ where: { id } });
      return { id, deleted: true };
    });
  }

  private async ensureCategory(id: string) {
    const category = await this.prisma.category.findUnique({ where: { id }, select: { id: true } });
    if (!category) throw new NotFoundException('Category not found');
  }

  private async ensureMenuItem(id: string) {
    const item = await this.prisma.menuItem.findUnique({ where: { id }, select: { id: true } });
    if (!item) throw new NotFoundException('Menu item not found');
  }

  private async ensureRecipeItems(
    recipes?: Array<{ inventoryItemId: string; quantityRequired: number }>,
  ) {
    if (!recipes?.length) return;
    for (const recipe of recipes) assertNumber(recipe.quantityRequired, 0.001, MAX_STOCK, 3);
    const uniqueIds = new Set(recipes.map((recipe) => recipe.inventoryItemId));
    if (uniqueIds.size !== recipes.length) {
      throw new UnprocessableEntityException('A recipe can include an inventory item only once');
    }
    const count = await this.prisma.inventoryItem.count({
      where: { id: { in: [...uniqueIds] } },
    });
    if (count !== uniqueIds.size) {
      throw new UnprocessableEntityException('One or more inventory items do not exist');
    }
  }
}
