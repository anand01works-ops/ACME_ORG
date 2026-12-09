import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Currency, PayFrequency, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';
import { AssignSalaryDto, SalaryQueryDto, SalaryRevisionDto } from './salary.dto.js';

@Injectable()
export class SalariesService {
  constructor(private prisma: PrismaService) {}

  async list(query: SalaryQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: Prisma.SalaryRecordWhereInput = {};
    if ((query.minSalary || query.maxSalary) && (!query.currency || !query.payFrequency)) {
      throw new BadRequestException('Select a currency and pay frequency to filter by salary amount');
    }
    if (query.minSalary && query.maxSalary && new Prisma.Decimal(query.minSalary).greaterThan(query.maxSalary)) {
      throw new BadRequestException('Minimum salary cannot exceed maximum salary');
    }
    if (query.sort === 'baseSalary' && (!query.currency || !query.payFrequency)) {
      throw new BadRequestException('Select a currency and pay frequency before sorting by salary');
    }
    if (query.currency) where.currency = query.currency;
    if (query.payFrequency) where.payFrequency = query.payFrequency;
    if (query.minSalary || query.maxSalary) {
      where.baseSalary = {};
      if (query.minSalary) where.baseSalary.gte = new Prisma.Decimal(query.minSalary);
      if (query.maxSalary) where.baseSalary.lte = new Prisma.Decimal(query.maxSalary);
    }
    const employeeWhere: Prisma.EmployeeWhereInput = {};
    if (query.search) {
      employeeWhere.OR = [
        { employeeId: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }
    if (query.countryId) employeeWhere.countryId = query.countryId;
    if (query.departmentId) employeeWhere.departmentId = query.departmentId;
    if (Object.keys(employeeWhere).length) where.employee = employeeWhere;
    const [items, total] = await Promise.all([
      this.prisma.salaryRecord.findMany({
        where,
        include: { employee: { include: { country: true, department: true } }, createdBy: { select: { name: true } } },
        orderBy: query.sort === 'baseSalary'
          ? [{ baseSalary: query.order ?? 'desc' }, { id: 'asc' }]
          : [{ effectiveStart: query.order ?? 'desc' }, { id: 'asc' }],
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

  async assign(body: AssignSalaryDto, userId: string) {
    return this.revise(body.employeeId, body, userId);
  }

  async revise(employeeId: string, body: SalaryRevisionDto, userId: string) {
    let amount: Prisma.Decimal;
    try {
      amount = new Prisma.Decimal(body.baseSalary);
    } catch {
      throw new BadRequestException('Salary must be a valid positive decimal');
    }
    if (!amount.greaterThan(0) || amount.decimalPlaces() > 2 || amount.greaterThanOrEqualTo('1000000000000')) {
      throw new BadRequestException('Salary must be positive and fit within 12 whole digits and 2 decimal places');
    }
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
      await tx.$queryRaw(Prisma.sql`SELECT "id" FROM "Employee" WHERE "id" = ${employeeId} FOR UPDATE`);
      const employee = await tx.employee.findUnique({ where: { id: employeeId } });
      if (!employee) throw new NotFoundException('Employee not found');

      const open = await tx.salaryRecord.findFirst({
        where: { employeeId, effectiveEnd: null },
        orderBy: { effectiveStart: 'desc' },
      });
      if (open && effectiveStart <= open.effectiveStart) {
        throw new BadRequestException('A revision must start after the current salary period begins');
      }

      const overlap = await tx.salaryRecord.findFirst({
        where: {
          employeeId,
          effectiveEnd: { not: null, gte: effectiveStart },
          effectiveStart: { lte: effectiveEnd ?? new Date('9999-12-31') },
        },
      });
      if (overlap) throw new BadRequestException('Salary effective period overlaps an existing record');

      if (open) {
        await tx.salaryRecord.update({
          where: { id: open.id },
          data: { effectiveEnd: new Date(effectiveStart.getTime() - 24 * 60 * 60 * 1000) },
        });
      }

      const created = await tx.salaryRecord.create({
        data: {
          employeeId,
          baseSalary: amount,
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
