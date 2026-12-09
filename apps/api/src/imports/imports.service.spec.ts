import { describe, expect, it, vi } from 'vitest';
import { PrismaService } from '../common/prisma.service.js';
import { ImportsService } from './imports.service.js';

const validEmployee = {
  employeeId: 'ACME-001',
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.test',
  countryCode: 'US',
  department: 'Engineering',
  dateOfJoining: '2026-01-15',
  city: 'New York',
  designation: 'Engineer',
};

function createService() {
  const createMany = vi.fn();
  const createAudit = vi.fn();
  const transactionClient = {
    employee: { createMany },
    auditLog: { create: createAudit },
  };
  const transaction = vi.fn(async (work: (client: typeof transactionClient) => Promise<unknown>) => work(transactionClient));
  const prisma = {
    employee: { findMany: vi.fn().mockResolvedValue([]), createMany },
    country: { findMany: vi.fn().mockResolvedValue([{ code: 'US', id: 'country-1' }]) },
    department: { findMany: vi.fn().mockResolvedValue([{ name: 'Engineering', id: 'department-1' }]) },
    $transaction: transaction,
  } as unknown as PrismaService;
  return { service: new ImportsService(prisma), createMany, createAudit, transaction };
}

describe('ImportsService', () => {
  it('previews valid records without creating employees', async () => {
    const { service, createMany } = createService();
    const result = await service.preview([validEmployee]);

    expect(result).toMatchObject({ validCount: 1, invalidCount: 0 });
    expect(result.preview[0].valid).toBe(true);
    expect(createMany).not.toHaveBeenCalled();
  });

  it('marks duplicate employee IDs in the uploaded file and blocks confirmation', async () => {
    const { service, createMany } = createService();
    const result = await service.preview([
      validEmployee,
      { ...validEmployee, email: 'ada2@example.test' },
    ]);

    expect(result.invalidCount).toBe(2);
    expect(result.preview.every((row) => row.errors.includes('duplicate employee ID in this file'))).toBe(true);
    await expect(service.confirm([validEmployee, { ...validEmployee, email: 'ada2@example.test' }], 'user-1'))
      .rejects.toThrow('Correct invalid rows before confirming the import');
    expect(createMany).not.toHaveBeenCalled();
  });

  it('bulk inserts validated rows and audits them in the same transaction', async () => {
    const { service, createMany, createAudit, transaction } = createService();
    const result = await service.confirm([validEmployee], 'user-1');

    expect(result).toEqual({ imported: 1 });
    expect(transaction).toHaveBeenCalledOnce();
    expect(createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ employeeId: 'ACME-001', countryId: 'country-1', departmentId: 'department-1' })],
    });
    expect(createAudit).toHaveBeenCalledOnce();
  });
});
