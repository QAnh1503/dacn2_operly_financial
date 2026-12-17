import { randomBytes } from 'node:crypto';
import type { TableStatus } from '../../generated/prisma/enums.js';

export function generateQrToken(): string {
  return randomBytes(32).toString('base64url');
}

type SeedTable = { tableNumber: string; floor: number; capacity: number; status: TableStatus };

/** Only the create branch receives a new secret; an upsert never rotates an existing table. */
export function tableSeedArgs(table: SeedTable) {
  return {
    where: { tableNumber: table.tableNumber },
    update: { floor: table.floor, capacity: table.capacity },
    create: { ...table, qrCodeToken: generateQrToken() },
  };
}
