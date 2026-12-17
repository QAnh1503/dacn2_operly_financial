import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { RoleName } from '../../generated/prisma/enums.js';

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
  phone: string;
  fullName: string;
  role: RoleName;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
    const request = ctx.switchToHttp().getRequest<{ user: AuthenticatedUser }>();
    return request.user;
  },
);
