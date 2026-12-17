import { assertNumber, MAX_MONEY } from '../numeric.js';
import { ConflictException, ForbiddenException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import type { AuthenticatedUser } from '../../auth/decorators/current-user.decorator.js';
import { Prisma, RoleName } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { lifecycleTransaction } from '../operations/lifecycle-locks.js';
import type { LeaveReviewDto, PromotionDto } from './manager.controller.js';

const restaurantStaff = [RoleName.MANAGER, RoleName.CASHIER, RoleName.WAITER, RoleName.CHEF];

function requireManager(actor: AuthenticatedUser) {
  if (actor.role !== RoleName.MANAGER) throw new ForbiddenException('Manager access required');
}

@Injectable()
export class ManagerService {
  constructor(private readonly prisma: PrismaService) {}

  staff(actor: AuthenticatedUser) {
    requireManager(actor);
    return this.prisma.user.findMany({ where: { role: { name: { in: restaurantStaff } } },
      orderBy: [{ fullName: 'asc' }, { id: 'asc' }],
      select: { id: true, fullName: true, isActive: true, role: { select: { name: true } } } });
  }

  leaveRequests(actor: AuthenticatedUser) {
    requireManager(actor);
    return this.prisma.leaveRequest.findMany({ where: { user: { role: { name: { in: restaurantStaff } } } },
      orderBy: { createdAt: 'desc' } });
  }

  async decideLeave(id: string, dto: LeaveReviewDto, actor: AuthenticatedUser) {
    requireManager(actor);
    return lifecycleTransaction(this.prisma, async tx => {
      const review = { status: dto.decision, reviewedById: actor.userId, reviewedAt: new Date(), reviewNote: dto.note?.trim() || null };
      const changed = await tx.leaveRequest.updateMany({ where: { id, status: 'PENDING', userId: { not: actor.userId },
        user: { role: { name: { in: restaurantStaff } } } }, data: review });
      if (!changed.count) throw new ConflictException('Requires a pending staff leave request from another employee');
      await tx.auditLog.create({ data: { userId: actor.userId, entityName: 'leave_requests', entityId: id,
        action: 'LEAVE_REVIEWED', oldValues: { status: 'PENDING' }, newValues: { status: dto.decision, note: review.reviewNote } } });
      return tx.leaveRequest.findUniqueOrThrow({ where: { id } });
    });
  }

  promotions(actor: AuthenticatedUser) {
    requireManager(actor);
    return this.prisma.promotion.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async createPromotion(dto: PromotionDto, actor: AuthenticatedUser) {
    requireManager(actor);
    if (dto.discountPercent !== undefined) assertNumber(dto.discountPercent, 0.01, 100, 2);
    if (dto.minOrderAmount !== undefined) assertNumber(dto.minOrderAmount, 0, MAX_MONEY, 2);
    for (const value of [dto.discountAmount, dto.maxDiscount]) {
      if (value !== undefined) assertNumber(value, 0.01, MAX_MONEY, 2);
    }
    const startDate = new Date(dto.startDate), endDate = new Date(dto.endDate);
    if (!(startDate < endDate) || (dto.discountAmount == null) === (dto.discountPercent == null)) {
      throw new UnprocessableEntityException('Provide a valid time range and exactly one discount');
    }
    try {
      return await lifecycleTransaction(this.prisma, async tx => {
        const promotion = await tx.promotion.create({ data: {
          code: dto.code.trim(), description: dto.description, startDate, endDate, discountPercent: dto.discountPercent,
          discountAmount: dto.discountAmount, maxDiscount: dto.maxDiscount, minOrderAmount: dto.minOrderAmount,
        } });
        await tx.auditLog.create({ data: { userId: actor.userId, entityName: 'promotions', entityId: promotion.id,
          action: 'PROMOTION_CREATED', newValues: { isActive: promotion.isActive } } });
        return promotion;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Promotion code already exists');
      }
      throw error;
    }
  }

  async activatePromotion(id: string, isActive: boolean, actor: AuthenticatedUser) {
    requireManager(actor);
    return lifecycleTransaction(this.prisma, async tx => {
      const result = await tx.promotion.updateMany({ where: { id, isActive: !isActive }, data: { isActive } });
      if (!result.count) throw new ConflictException('Promotion absent or already in requested state');
      await tx.auditLog.create({ data: { userId: actor.userId, entityName: 'promotions', entityId: id,
        action: 'PROMOTION_STATUS_CHANGED', oldValues: { isActive: !isActive }, newValues: { isActive } } });
      return tx.promotion.findUniqueOrThrow({ where: { id } });
    });
  }
}
