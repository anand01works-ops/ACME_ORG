import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../common/prisma.service.js';
import { SalariesService } from './salaries.service.js';

describe('SalariesService validation', () => {
  it('rejects a non-positive salary before database access', async () => {
    const transaction = vi.fn();
    const prisma = { $transaction: transaction } as unknown as PrismaService;
    const service = new SalariesService(prisma);
    await expect(service.revise('employee-1', {
      baseSalary: '0',
      currency: 'USD',
      payFrequency: 'ANNUAL',
      revisionReason: 'Test',
      effectiveStart: '2026-01-01',
    }, 'user-1')).rejects.toThrow('Salary must be positive');
    expect(transaction).not.toHaveBeenCalled();
  });

  it('rejects a missing revision reason', async () => {
    const transaction = vi.fn();
    const prisma = { $transaction: transaction } as unknown as PrismaService;
    const service = new SalariesService(prisma);
    await expect(service.revise('employee-1', {
      baseSalary: '50000',
      currency: 'USD',
      payFrequency: 'ANNUAL',
      revisionReason: ' ',
      effectiveStart: '2026-01-01',
    }, 'user-1')).rejects.toThrow('Revision reason is required');
    expect(transaction).not.toHaveBeenCalled();
  });
});
