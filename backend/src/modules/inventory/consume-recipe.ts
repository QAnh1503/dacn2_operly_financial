import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import { assertNumber, MAX_STOCK } from '../numeric.js';

// The order lock and PENDING -> COOKING comparison belong to the caller's
// transaction. The existing line/ingredient/type unique index is a second fence.
export async function consumeRecipe(tx: Prisma.TransactionClient,
  line: { id: string; menuItemId: string; quantity: number }, actorId: string) {
  assertNumber(line.quantity, 1, 100);
  const recipe = await tx.recipe.findMany({
    where: { menuItemId: line.menuItemId }, orderBy: { inventoryItemId: 'asc' },
    select: { inventoryItemId: true, quantityRequired: true },
  });
  for (const ingredient of recipe) {
    const quantity = ingredient.quantityRequired.mul(line.quantity);
    if (!quantity.isFinite() || quantity.lte(0) || quantity.gt(MAX_STOCK) || quantity.decimalPlaces() > 3) {
      throw new ConflictException('Invalid recipe quantity');
    }
    const id = ingredient.inventoryItemId;
    const result = await tx.inventoryItem.updateMany({
      where: { id, currentStock: { gte: quantity } }, data: { currentStock: { decrement: quantity } },
    });
    if (result.count !== 1) throw new ConflictException('Insufficient ingredient stock to start cooking');
    const { currentStock } = await tx.inventoryItem.findUniqueOrThrow({ where: { id }, select: { currentStock: true } });
    await tx.stockMovement.create({ data: {
      inventoryItemId: id, orderItemId: line.id, createdById: actorId,
      movementType: 'OUT_COOKING', quantity, balanceAfter: currentStock,
    } });
  }
}
