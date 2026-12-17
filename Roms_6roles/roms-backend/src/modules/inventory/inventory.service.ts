import { lifecycleTransaction } from '../operations/lifecycle-locks.js';
import { writeIntent, uniqueConflict } from '../operations/write-intent.js';
import { assertMoney, assertNumber, MAX_MONEY, MAX_STOCK } from '../numeric.js';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma, StockMovementType } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import type { CreateInventoryItemDto, CreateStockReceiptDto, StockAdjustmentDto } from './dto/inventory.dto.js';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async createItem(dto: CreateInventoryItemDto, actor: AuthenticatedUser) {
    if (actor.role !== 'MANAGER') throw new ForbiddenException();
    if (!dto.itemName.trim() || !dto.unit.trim()) throw new UnprocessableEntityException('Name and unit required');
    assertNumber(dto.minAlertThreshold ?? 0, 0, MAX_STOCK, 3);
    return this.prisma.$transaction(async tx => {
      const item = await tx.inventoryItem.create({ data: { itemName: dto.itemName.trim(), unit: dto.unit.trim(),
        minAlertThreshold: dto.minAlertThreshold ?? 0 } });
      await tx.auditLog.create({ data: { userId: actor.userId, entityName: 'inventory_items',
        entityId: item.id, action: 'INVENTORY_ITEM_CREATED', newValues: { itemName: item.itemName, unit: item.unit } } });
      return item;
    });
  }

  async reportUnavailable(id: string, reason: string, actor: AuthenticatedUser) {
    if (actor.role !== 'CHEF' && actor.role !== 'MANAGER') throw new ForbiddenException();
    if (!reason.trim()) throw new UnprocessableEntityException('A reason is required');
    const item = await this.getItem(id);
    return this.prisma.auditLog.create({ data: { entityName: 'inventory_items', entityId: id, userId: actor.userId,
      action: 'INGREDIENT_UNAVAILABLE', newValues: { reason: reason.trim(), itemName: item.itemName, unit: item.unit } },
      select: { id: true, entityId: true, createdAt: true } });
  }

  reports() {
    return this.prisma.auditLog.findMany({ where: { entityName: 'inventory_items', action: 'INGREDIENT_UNAVAILABLE' },
      orderBy: { createdAt: 'desc' }, select: { id: true, entityId: true, userId: true, newValues: true, createdAt: true } });
  }

  listItems() {
    return this.prisma.inventoryItem.findMany({
      orderBy: { itemName: 'asc' },
      select: {
        id: true,
        itemName: true,
        unit: true,
        currentStock: true,
        minAlertThreshold: true,
        updatedAt: true,
      },
    });
  }

  async getItem(id: string) {
    const item = await this.prisma.inventoryItem.findUnique({
      where: { id },
      select: {
        id: true,
        itemName: true,
        unit: true,
        currentStock: true,
        minAlertThreshold: true,
        createdAt: true,
        updatedAt: true,
      },
    });
    if (!item) throw new NotFoundException('Inventory item not found');
    return item;
  }

  async lowStockItems() {
    const items = await this.prisma.inventoryItem.findMany({
      orderBy: { itemName: 'asc' },
      select: {
        id: true,
        itemName: true,
        unit: true,
        currentStock: true,
        minAlertThreshold: true,
      },
    });
    return items.filter((item) => item.currentStock.lessThanOrEqualTo(item.minAlertThreshold));
  }

  listMovements(id: string) {
    return this.prisma.stockMovement.findMany({
      where: { inventoryItemId: id },
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        movementType: true,
        quantity: true,
        balanceAfter: true,
        note: true,
        createdAt: true,
        createdBy: { select: { id: true, fullName: true } },
      },
    });
  }

  async listReceipts() {
    const receipts = await this.prisma.stockReceipt.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true, receiptCode: true, supplierName: true, totalCost: true, createdAt: true,
        manager: { select: { fullName: true } },
        details: { select: {
          id: true, inventoryItemId: true, quantity: true, unitPrice: true,
          inventoryItem: { select: { itemName: true, unit: true } },
        } },
      },
    });
    return receipts.map(({ manager, details, ...receipt }) => ({
      ...receipt,
      managerName: manager.fullName,
      details: details.map(({ inventoryItem, ...detail }) => ({ ...detail, ...inventoryItem })),
    }));
  }

  async receipt(id: string) {
    const receipt = await this.prisma.stockReceipt.findUnique({
      where: { id }, include: { details: { include: {
        inventoryItem: { select: { itemName: true, unit: true } },
      } } },
    });
    if (!receipt) throw new NotFoundException('Receipt not found');
    return receipt;
  }

  async createReceipt(dto: CreateStockReceiptDto, actor: AuthenticatedUser, key?: string) {
    if (!dto.details.length || dto.details.length > 100) throw new UnprocessableEntityException('At least one receipt detail is required');
    for (const line of dto.details) {
      assertNumber(line.quantity, 0.001, MAX_STOCK, 3);
      assertNumber(line.unitPrice, 0, MAX_MONEY, 2);
    }
    const lines = dto.details.map(line => ({ ...line, inventoryItemId: line.inventoryItemId.toLowerCase() }))
      .sort((a,b) => a.inventoryItemId.localeCompare(b.inventoryItemId));
    const ids = lines.map((detail) => detail.inventoryItemId);
    if (new Set(ids).size !== ids.length) {
      throw new UnprocessableEntityException('Each inventory item may appear once per receipt');
    }

    const receiptCode = `RCPT-${randomUUID().replaceAll('-', '').slice(0, 20).toUpperCase()}`;
    return lifecycleTransaction(this.prisma,
      async (tx) => {
        const intent = await writeIntent(tx, key, actor.userId, 'STOCK_RECEIPT_CREATED',
          [dto.supplierName?.trim() || null, lines.map(d => [d.inventoryItemId, d.quantity, d.unitPrice])]);
        if (intent.replayId) return tx.stockReceipt.findUniqueOrThrow({
          where: { id: intent.replayId, managerId: actor.userId },
          select: { id: true, receiptCode: true, totalCost: true, createdAt: true },
        });
        const count = await tx.inventoryItem.count({ where: { id: { in: ids } } });
        if (count !== ids.length) throw new UnprocessableEntityException('Receipt includes an unknown inventory item');
        let totalCost = new Prisma.Decimal(0);
        for (const detail of lines) {
          totalCost = totalCost.plus(
            new Prisma.Decimal(detail.quantity).mul(new Prisma.Decimal(detail.unitPrice)),
          );
        }
        // Match the numeric(12,2) column once, after summing the exact line costs.
        totalCost = totalCost.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
        assertMoney(totalCost);
        const receipt = await tx.stockReceipt.create({
          data: {
            receiptCode,
            managerId: actor.userId,
            supplierName: dto.supplierName?.trim() || null,
            totalCost,
            details: {
              create: dto.details.map((detail) => ({
                inventoryItemId: detail.inventoryItemId,
                quantity: new Prisma.Decimal(detail.quantity),
                unitPrice: new Prisma.Decimal(detail.unitPrice),
              })),
            },
          },
          select: { id: true, receiptCode: true, totalCost: true, createdAt: true },
        });

        for (const detail of lines) {
          const quantity = new Prisma.Decimal(detail.quantity);
          const changed = await tx.inventoryItem.updateMany({
            where: { id: detail.inventoryItemId, currentStock: { lte: new Prisma.Decimal(MAX_STOCK).minus(quantity) } },
            data: { currentStock: { increment: quantity } },
          });
          if (changed.count !== 1) throw new ConflictException('Stock would exceed capacity');
          const updated = await tx.inventoryItem.findUniqueOrThrow({
            where: { id: detail.inventoryItemId },
            select: { currentStock: true },
          });
          await tx.stockMovement.create({
            data: {
              inventoryItemId: detail.inventoryItemId,
              createdById: actor.userId,
              movementType: StockMovementType.IN_RECEIPT,
              quantity,
              balanceAfter: updated.currentStock,
              note: `Stock receipt ${receiptCode}`,
            },
          });
        }
        await tx.auditLog.create({
          data: {
            id: intent.id, userId: actor.userId,
            action: 'STOCK_RECEIPT_CREATED',
            entityName: 'stock_receipts',
            entityId: receipt.id,
            newValues: {
              fingerprint: intent.fingerprint,
              receiptCode,
              supplierName: dto.supplierName?.trim() || null,
              totalCost: totalCost.toString(),
              lineCount: dto.details.length,
            },
          },
        });
        return receipt;
      },
      uniqueConflict,
    );
  }

  async adjustStock(id: string, dto: StockAdjustmentDto, actor: AuthenticatedUser, key?: string) {
    assertNumber(dto.quantityDelta, -MAX_STOCK, MAX_STOCK, 3);
    if (dto.quantityDelta === 0) throw new UnprocessableEntityException('Adjustment cannot be zero');
    id = id.toLowerCase();
    const delta = new Prisma.Decimal(dto.quantityDelta);
    const reason = dto.reason.trim();
    if (!reason) throw new UnprocessableEntityException('A reason is required for stock adjustment');
    return lifecycleTransaction(this.prisma,
      async (tx) => {
        const intent = await writeIntent(tx, key, actor.userId, 'INVENTORY_STOCK_ADJUSTED', [id, dto.quantityDelta, reason]);
        const item = await tx.inventoryItem.findUnique({
          where: { id },
          select: { id: true, currentStock: true, itemName: true },
        });
        if (!item) throw new NotFoundException('Inventory item not found');
        if (intent.replayId) {
          if (intent.replayId !== id || !intent.movementId) throw new ConflictException('Missing adjustment history');
          const movement = await tx.stockMovement.findUniqueOrThrow({
            where: { id: intent.movementId, inventoryItemId: id },
            select: { id: true, movementType: true, quantity: true, balanceAfter: true, note: true, createdAt: true },
          });
          return { itemId: id, itemName: item.itemName, movement };
        }
        const adjusted = await tx.inventoryItem.updateMany({
          where: {
            id,
            currentStock: delta.isNegative() ? { gte: delta.abs() } : { lte: new Prisma.Decimal(MAX_STOCK).minus(delta) },
          },
          data: { currentStock: { increment: delta } },
        });
        if (adjusted.count !== 1) {
          throw new ConflictException('Adjustment would make stock negative or item state changed');
        }
        const after = await tx.inventoryItem.findUniqueOrThrow({
          where: { id },
          select: { currentStock: true },
        });
        const movement = await tx.stockMovement.create({
          data: {
            inventoryItemId: id,
            createdById: actor.userId,
            movementType: StockMovementType.ADJUSTMENT,
            quantity: delta,
            balanceAfter: after.currentStock,
            note: reason,
          },
          select: { id: true, movementType: true, quantity: true, balanceAfter: true, note: true, createdAt: true },
        });
        await tx.auditLog.create({
          data: {
            id: intent.id, userId: actor.userId,
            action: 'INVENTORY_STOCK_ADJUSTED',
            entityName: 'inventory_items',
            entityId: id,
            oldValues: { currentStock: item.currentStock.toString() },
            newValues: {
              fingerprint: intent.fingerprint,
              currentStock: after.currentStock.toString(),
              delta: delta.toString(),
              reason,
              movementId: movement.id,
            },
          },
        });
        return { itemId: id, itemName: item.itemName, movement };
      },
      uniqueConflict,
    );
  }
}
