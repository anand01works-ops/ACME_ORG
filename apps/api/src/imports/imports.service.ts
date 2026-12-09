import { BadRequestException, Injectable } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { Prisma } from '@prisma/client';
import { validateSync } from 'class-validator';
import { PrismaService } from '../common/prisma.service.js';
import { ImportEmployeeRowDto } from './import.dto.js';

type PreviewRow = { row: number; data: ImportEmployeeRowDto; valid: boolean; errors: string[] };

@Injectable()
export class ImportsService {
  constructor(private prisma: PrismaService) {}

  async preview(rows: ImportEmployeeRowDto[]) {
    const preview = await this.validateRows(rows);
    return {
      preview,
      validCount: preview.filter((row) => row.valid).length,
      invalidCount: preview.filter((row) => !row.valid).length,
    };
  }

  async confirm(rows: ImportEmployeeRowDto[], userId: string) {
    const preview = await this.validateRows(rows);
    const invalid = preview.filter((row) => !row.valid);
    if (invalid.length) {
      throw new BadRequestException({ message: 'Correct invalid rows before confirming the import', rows: invalid });
    }

    const [countries, departments] = await Promise.all([
      this.prisma.country.findMany({ select: { id: true, code: true } }),
      this.prisma.department.findMany({ select: { id: true, name: true } }),
    ]);
    const countryIds = new Map(countries.map((country) => [country.code.toUpperCase(), country.id]));
    const departmentIds = new Map(departments.map((department) => [department.name.toLowerCase(), department.id]));
    const data: Prisma.EmployeeCreateManyInput[] = rows.map((row) => ({
      employeeId: row.employeeId.trim(),
      firstName: row.firstName.trim(),
      lastName: row.lastName.trim(),
      email: row.email.trim().toLowerCase(),
      countryId: countryIds.get(row.countryCode.trim().toUpperCase())!,
      departmentId: departmentIds.get(row.department.trim().toLowerCase())!,
      dateOfJoining: new Date(row.dateOfJoining),
      city: row.city.trim(),
      designation: row.designation.trim(),
      phone: row.phone?.trim() || null,
      employmentStatus: 'ACTIVE',
    }));

    await this.prisma.$transaction(async (tx) => {
      await tx.employee.createMany({ data });
      await tx.auditLog.create({
        data: {
          userId,
          action: 'CSV_EMPLOYEES_IMPORTED',
          entityType: 'Employee',
          entityId: 'bulk',
          newValues: { importedCount: data.length },
        },
      });
    });
    return { imported: data.length };
  }

  private async validateRows(rows: ImportEmployeeRowDto[]): Promise<PreviewRow[]> {
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 10000) {
      throw new BadRequestException('Import must contain between 1 and 10,000 employee rows');
    }

    const preview: PreviewRow[] = [];
    const employeeIdCounts = new Map<string, number>();
    const emailCounts = new Map<string, number>();
    for (let index = 0; index < rows.length; index += 1) {
      const data = plainToInstance(ImportEmployeeRowDto, rows[index] ?? {});
      const errors = validateSync(data).flatMap((error) => Object.values(error.constraints ?? {}));
      const employeeId = String(data.employeeId ?? '').trim().toLowerCase();
      const email = String(data.email ?? '').trim().toLowerCase();
      employeeIdCounts.set(employeeId, (employeeIdCounts.get(employeeId) ?? 0) + 1);
      emailCounts.set(email, (emailCounts.get(email) ?? 0) + 1);
      preview.push({ row: index + 2, data, valid: errors.length === 0, errors });
    }

    const [existing, countries, departments] = await Promise.all([
      this.prisma.employee.findMany({
        where: {
          OR: [
            { employeeId: { in: rows.map((row) => String(row?.employeeId ?? '').trim()).filter(Boolean) } },
            { email: { in: rows.map((row) => String(row?.email ?? '').trim().toLowerCase()).filter(Boolean), mode: 'insensitive' } },
          ],
        },
        select: { employeeId: true, email: true },
      }),
      this.prisma.country.findMany({ select: { code: true } }),
      this.prisma.department.findMany({ select: { name: true } }),
    ]);
    const existingIds = new Set(existing.map((employee) => employee.employeeId.toLowerCase()));
    const existingEmails = new Set(existing.map((employee) => employee.email.toLowerCase()));
    const countryCodes = new Set(countries.map((country) => country.code.toUpperCase()));
    const departmentNames = new Set(departments.map((department) => department.name.toLowerCase()));

    for (const item of preview) {
      const row = item.data;
      const employeeId = String(row.employeeId ?? '').trim().toLowerCase();
      const email = String(row.email ?? '').trim().toLowerCase();
      if ((employeeIdCounts.get(employeeId) ?? 0) > 1) item.errors.push('duplicate employee ID in this file');
      if ((emailCounts.get(email) ?? 0) > 1) item.errors.push('duplicate email in this file');
      if (existingIds.has(employeeId)) item.errors.push('employee ID already exists');
      if (existingEmails.has(email)) item.errors.push('email already exists');
      if (!countryCodes.has(String(row.countryCode ?? '').trim().toUpperCase())) item.errors.push('country code not found');
      if (!departmentNames.has(String(row.department ?? '').trim().toLowerCase())) item.errors.push('department not found');
      item.valid = item.errors.length === 0;
    }
    return preview;
  }
}
