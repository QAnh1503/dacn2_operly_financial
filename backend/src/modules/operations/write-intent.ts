import { BadRequestException, ConflictException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import { isUUID } from 'class-validator';
import type { Prisma } from '../../generated/prisma/client.js';

export type WriteIntent = { id: string; fingerprint: string; replayId: string | null; movementId?: string };

// The existing audit primary key is also the commit fence. A competing
// insert must roll back the entire transaction, including its business writes.
export async function writeIntent(
  tx: Prisma.TransactionClient, key: string | undefined, actor: string, action: string,
  fields: readonly unknown[],
): Promise<WriteIntent> {
  if (!key || !isUUID(key)) throw new BadRequestException('A UUID Idempotency-Key is required');
  const id = key.toLowerCase();
  const fingerprint = createHash('sha256').update(JSON.stringify(fields)).digest('hex');
  const prior = await tx.auditLog.findUnique({
    where: { id }, select: { userId: true, action: true, entityId: true, newValues: true },
  });
  if (prior) {
    const values = prior.newValues;
    if (prior.userId !== actor || prior.action !== action || !prior.entityId ||
        !values || typeof values !== 'object' || Array.isArray(values) || values.fingerprint !== fingerprint) {
      throw new ConflictException('Idempotency-Key already used for another operation');
    }
    return { id, fingerprint, replayId: prior.entityId,
      movementId: typeof values.movementId === 'string' ? values.movementId : undefined };
  }
  return { id, fingerprint, replayId: null };
}

export function uniqueConflict(error: unknown): boolean {
  return !!error && typeof error === 'object' && 'code' in error && error.code === 'P2002';
}
