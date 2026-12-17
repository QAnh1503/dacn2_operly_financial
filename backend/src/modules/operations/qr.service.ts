import {
  BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable,
  InternalServerErrorException, NotFoundException, ServiceUnavailableException,
} from '@nestjs/common';
import { RoleName, SessionStatus, TableStatus } from '../../generated/prisma/enums.js';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { generateQrToken } from './qr-token.js';
import { lifecycleTransaction, lockTable } from './lifecycle-locks.js';

class TokenCollision extends ServiceUnavailableException {
  constructor() {
    super('QR rotation could not be completed; retry later');
  }
}

@Injectable()
export class QrService {
  constructor(private readonly prisma: PrismaService) {}

  async resolve(qrToken: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.CUSTOMER) throw new ForbiddenException('Customer access is required');
    if (typeof qrToken !== 'string' || !qrToken.trim() || qrToken.length > 512) {
      throw new BadRequestException('QR token input is invalid');
    }
    try {
      const table = await this.prisma.table.findUnique({
        where: { qrCodeToken: qrToken },
        select: {
          id: true, tableNumber: true, status: true,
          diningSessions: {
            where: { status: { in: [SessionStatus.OPEN, SessionStatus.PAYING] } },
            select: { id: true, status: true }, take: 2,
          },
        },
      });
      if (!table) throw new NotFoundException('QR context was not found');
      const session = table.diningSessions[0];
      if (table.status !== TableStatus.OCCUPIED || table.diningSessions.length !== 1 || session?.status !== SessionStatus.OPEN) {
        throw new ConflictException('QR context has no eligible dining session');
      }
      return { table: { id: table.id, tableNumber: table.tableNumber }, session: { id: session.id, status: session.status } };
    } catch (error) {
      // Prisma errors can include bound input values. Never propagate them to Nest's error logger.
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('QR resolution could not be completed');
    }
  }

  async rotate(tableId: string, actor: AuthenticatedUser) {
    if (actor.role !== RoleName.ADMIN) throw new ForbiddenException('Admin access is required');
    try {
      return await lifecycleTransaction(this.prisma, async (tx) => {
        const currentActor = await tx.user.findUnique({ where: { id: actor.userId }, select: { isActive: true, role: { select: { name: true } } } });
        if (!currentActor?.isActive || currentActor.role.name !== RoleName.ADMIN) throw new ForbiddenException('Current active Admin access is required');
        await lockTable(tx, tableId);
        const table = await tx.table.findUnique({ where: { id: tableId }, select: { id: true, qrCodeToken: true } });
        if (!table) throw new NotFoundException('Table not found');
        const qrToken = generateQrToken();
        if (qrToken === table.qrCodeToken) throw new TokenCollision();
        try {
          await tx.table.update({ where: { id: tableId }, data: { qrCodeToken: qrToken }, select: { id: true } });
        } catch (error) {
          // The token is the only unique field this update changes.
          if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') throw new TokenCollision();
          throw error;
        }
        await tx.auditLog.create({ data: {
          userId: actor.userId, action: 'TABLE_QR_ROTATED', entityName: 'tables', entityId: tableId,
          newValues: { tokenChanged: true },
        } });
        return { tableId, qrToken };
      }, (error) => error instanceof TokenCollision);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new InternalServerErrorException('QR rotation could not be completed');
    }
  }
}
