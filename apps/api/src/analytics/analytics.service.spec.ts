import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../common/prisma.service.js';
import { AnalyticsService } from './analytics.service.js';

describe('AnalyticsService revision ranges', () => {
  it('includes the full end date in a date-only range', async () => {
    const count = vi.fn().mockResolvedValue(0);
    const service = new AnalyticsService({ auditLog: { count } } as unknown as PrismaService);

    await service.revisions('2026-01-01', '2026-01-31');

    expect(count).toHaveBeenCalledWith({
      where: {
        action: 'SALARY_REVISED',
        createdAt: {
          gte: new Date('2026-01-01'),
          lte: new Date('2026-01-31T23:59:59.999Z'),
        },
      },
    });
  });

  it('rejects reversed date ranges before querying audit data', async () => {
    const count = vi.fn();
    const service = new AnalyticsService({ auditLog: { count } } as unknown as PrismaService);

    await expect(service.revisions('2026-02-01', '2026-01-31')).rejects.toThrow('from date must not be after');
    expect(count).not.toHaveBeenCalled();
  });
});
