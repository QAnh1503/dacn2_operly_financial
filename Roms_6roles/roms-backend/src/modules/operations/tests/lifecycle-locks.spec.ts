import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../prisma/prisma.service.js';
import { lifecycleTransaction } from '../lifecycle-locks.js';

describe('Lifecycle transaction retry boundary', () => {
  it.each([
    { code: 'P2034' }, { code: '40001' }, { code: '40P01' },
    { code: 'P2010', meta: { code: '40001' } },
    { code: 'P2010', meta: { driverAdapterError: { cause: { originalCode: '40P01' } } } },
  ])('restarts the entire transaction for %j', async (error) => {
    const work = vi.fn().mockRejectedValueOnce(error).mockResolvedValue('done');
    let attempt = 0;
    const db = { $transaction: vi.fn((callback) => callback({ attempt: ++attempt })) };
    await expect(lifecycleTransaction(db as unknown as PrismaService, work)).resolves.toBe('done');
    expect(work.mock.calls).toEqual([[{ attempt: 1 }], [{ attempt: 2 }]]);
    expect(db.$transaction).toHaveBeenCalledTimes(2);
    expect(db.$transaction).toHaveBeenCalledWith(work, { isolationLevel: 'Serializable' });
  });
  it('bounds retries and reports a safe conflict', async () => {
    const db = { $transaction: vi.fn().mockRejectedValue({ code: 'P2034' }) };
    await expect(lifecycleTransaction(db as unknown as PrismaService, vi.fn())).rejects.toBeInstanceOf(ConflictException);
    expect(db.$transaction).toHaveBeenCalledTimes(3);
  });
  it.each([new ConflictException('Not eligible'), { code: 'P2010', meta: { code: '23503' } }])('does not retry other failures', async (error) => {
    const db = { $transaction: vi.fn().mockRejectedValue(error) };
    await expect(lifecycleTransaction(db as unknown as PrismaService, vi.fn())).rejects.toBe(error);
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });
});
