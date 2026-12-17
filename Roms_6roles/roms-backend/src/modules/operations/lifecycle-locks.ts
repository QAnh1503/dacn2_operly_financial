import { ConflictException } from '@nestjs/common';
import { Prisma } from '../../generated/prisma/client.js';
import type { PrismaService } from '../../prisma/prisma.service.js';

function retryable(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const { code, meta } = error as {
    code?: string;
    meta?: { code?: string; driverAdapterError?: { cause?: { originalCode?: string } } };
  };
  if (code === 'P2034') return true;
  const sqlState = code === 'P2010' ? meta?.driverAdapterError?.cause?.originalCode ?? meta?.code : code;
  return sqlState === '40001' || sqlState === '40P01';
}

export async function lifecycleTransaction<T>(
  prisma: PrismaService,
  work: (tx: Prisma.TransactionClient) => Promise<T>,
  retryOn?: (error: unknown) => boolean,
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(work, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      const conflict = retryable(error);
      if (attempt < 3 && (conflict || retryOn?.(error))) continue;
      if (conflict) throw new ConflictException('Resource state changed; reload and retry');
      throw error;
    }
  }
}

export async function lockTable(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "tables" WHERE "id" = ${id}::uuid FOR UPDATE`);
}

export async function lockSession(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "dining_sessions" WHERE "id" = ${id}::uuid FOR UPDATE`);
}
