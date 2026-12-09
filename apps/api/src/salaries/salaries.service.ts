import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Currency, PayFrequency, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class SalariesService {
  constructor(private prisma: PrismaService) {}

  async list(query: Record<string, string>) {
    const page = Math.max(1, Number(query.page ?? 1));
    const pageSize = [10, 20, 50, 100].includes(Number(query.pageSize)) ? Number(query.pageSize) : 20;
    const where: Prisma.SalaryRecordWhereInput = {};
    if (query.currency) where.currency = query.currency as Currency;
    if (query.minSalary || query.maxSalary) {
      where.baseSalary = {};
      if (query.minSalary) where.baseSalary.gte = new Prisma.Decimal(query.minSalary);
      if (query.maxSalary) where.baseSalary.lte = new Prisma.Decimal(query.maxSalary);
    }
    if (query.countryId || query.departmentId) {
      where.employee = {};
      if (query.countryId) where.employee.countryId = query.countryId;
      if (query.departmentId) where.employee.departmentId = query.departmentId;
    }
    const [items, total] = await Promise.all([
      this.prisma.salaryRecord.findMany({
        where,
        include: { employee: { include: { country: true, department: true } }, createdBy: { select: { name: true } } },
        orderBy: { effectiveStart: query.order === 'asc' ? 'asc' : 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.salaryRecord.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async detail(id: string) {
    const salary = await this.prisma.salaryRecord.findUnique({
      where: { id },
      include: { employee: true, createdBy: { select: { name: true, email: true } } },
    });
    if (!salary) throw new NotFoundException('Salary record not found');
    return salary;
  }

  async history(employeeId: string) {
    return this.prisma.salaryRecord.findMany({
      where: { employeeId },
      include: { createdBy: { select: { name: true } } },
      orderBy: { effectiveStart: 'desc' },
    });
  }

  async assign(body: any, userId: string) {
    return this.revise(body.employeeId, body, userId);
  }

  async revise(employeeId: string, body: any, userId: string) {
    const amount = Number(body.baseSalary);
    if (!Number.isFinite(amount) || amount <= 0) throw new BadRequestException('Salary must be a positive number');
    if (!Object.values(Currency).includes(body.currency)) throw new BadRequestException('Invalid currency');
    if (!Object.values(PayFrequency).includes(body.payFrequency)) throw new BadRequestException('Invalid pay frequency');
    if (!body.revisionReason?.trim()) throw new BadRequestException('Revision reason is required');
    const effectiveStart = new Date(body.effectiveStart);
    if (Number.isNaN(effectiveStart.getTime())) throw new BadRequestException('Invalid effective start date');
    const effectiveEnd = body.effectiveEnd ? new Date(body.effectiveEnd) : null;
    if (effectiveEnd && (Number.isNaN(effectiveEnd.getTime()) || effectiveEnd < effectiveStart)) {
      throw new BadRequestException('Effective end date must be after effective start date');
    }

    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({ where: { id: employeeId } });
      if (!employee) throw new NotFoundException('Employee not found');

      const overlap = await tx.salaryRecord.findFirst({
        where: {
          employeeId,
          effectiveEnd: { not: null, gte: effectiveStart },
          effectiveStart: { lte: effectiveEnd ?? new Date('9999-12-31') },
        },
      });
      if (overlap) throw new BadRequestException('Salary effective period overlaps an existing record');

      const open = await tx.salaryRecord.findFirst({
        where: { employeeId, effectiveEnd: null },
        orderBy: { effectiveStart: 'desc' },
      });
      if (open) {
        await tx.salaryRecord.update({
          where: { id: open.id },
          data: { effectiveEnd: new Date(effectiveStart.getTime() - 24 * 60 * 60 * 1000) },
        });
      }

      const created = await tx.salaryRecord.create({
        data: {
          employeeId,
          baseSalary: new Prisma.Decimal(amount.toFixed(2)),
          currency: body.currency,
          payFrequency: body.payFrequency,
          effectiveStart,
          effectiveEnd: body.effectiveEnd ? new Date(body.effectiveEnd) : null,
          revisionReason: body.revisionReason.trim(),
          createdById: userId,
        },
      });
      await tx.auditLog.create({
        data: {
          userId,
          action: 'SALARY_REVISED',
          entityType: 'SalaryRecord',
          entityId: created.id,
          previousValues: open ? { baseSalary: open.baseSalary.toString(), currency: open.currency } : undefined,
          newValues: { baseSalary: created.baseSalary, currency: created.currency, effectiveStart },
        },
      });
      return created;
    });
  }
}
