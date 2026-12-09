import { describe, expect, it } from 'vitest';
import { SalariesService } from './salaries.service.js';

describe('SalariesService validation', () => {
  it('rejects a non-positive salary before database access', async () => {
    const prisma = { $transaction: () => { throw new Error('transaction should not start'); } } as any;
    const service = new SalariesService(prisma);
    await expect(service.revise('employee-1', {
      baseSalary: 0,
      currency: 'USD',
      payFrequency: 'ANNUAL',
      revisionReason: 'Test',
      effectiveStart: '2026-01-01',
    }, 'user-1')).rejects.toThrow('Salary must be a positive number');
  });

  it('rejects a missing revision reason', async () => {
    const prisma = { $transaction: () => { throw new Error('transaction should not start'); } } as any;
    const service = new SalariesService(prisma);
    await expect(service.revise('employee-1', {
      baseSalary: 50000,
      currency: 'USD',
      payFrequency: 'ANNUAL',
      revisionReason: ' ',
      effectiveStart: '2026-01-01',
    }, 'user-1')).rejects.toThrow('Revision reason is required');
  });
});
