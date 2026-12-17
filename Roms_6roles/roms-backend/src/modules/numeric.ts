import { UnprocessableEntityException } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { Prisma } from '../generated/prisma/client.js';

export const MAX_MONEY = 9999999999.99;
export const MAX_STOCK = 999999999.999;

// Read the original value even when Nest enables implicit conversion.
// Numeric strings remain supported for the endpoints that already accept them.
export function Numeric(scale: number) {
  return (target: object, property: string) => {
    Type(() => Object)(target, property);
    Transform(({ obj, key }) => {
      const raw: unknown = obj[key];
      if (raw === undefined || typeof raw === 'number') return raw;
      if (typeof raw !== 'string' || raw.length > 32 || !/^-?\d+(?:\.\d+)?$/.test(raw) ||
          (raw.split('.')[1]?.length ?? 0) > scale) return NaN;
      const n = Number(raw);
      return Number.isFinite(n) && new Prisma.Decimal(raw).eq(n) ? n : NaN;
    }, { toClassOnly: true })(target, property);
  };
}

export function assertNumber(value: number, min: number, max: number, scale = 0) {
  if (!Number.isFinite(value) || value < min || value > max || new Prisma.Decimal(value).decimalPlaces() > scale) {
    throw new UnprocessableEntityException('Numeric value outside the allowed range or precision');
  }
}

export function assertMoney(value: Prisma.Decimal) {
  if (!value.isFinite() || value.lt(0) || value.gt(MAX_MONEY) || value.decimalPlaces() > 2) {
    throw new UnprocessableEntityException('Amount cannot be represented in the existing currency column');
  }
}
