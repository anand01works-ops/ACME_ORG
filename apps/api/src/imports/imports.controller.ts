import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors, Req } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { parse } from 'csv-parse/sync';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';

@Controller('api/imports')
@UseGuards(AuthGuard)
export class ImportsController {
  constructor(private prisma: PrismaService) {}

  @Post('employees')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  @UseInterceptors(FileInterceptor('file'))
  async importEmployees(@UploadedFile() file: any, @Req() request: any) {
    if (!file) throw new BadRequestException('CSV file is required');
    const records = parse(file.buffer.toString('utf8'), { columns: true, skip_empty_lines: true }) as any[];
    const preview: any[] = [];
    for (let index = 0; index < records.length; index++) {
      const row = records[index];
      const errors: string[] = [];
      if (!row.employeeId) errors.push('employeeId is required');
      if (!row.email?.includes('@')) errors.push('valid email is required');
      if (!row.firstName) errors.push('firstName is required');
      if (!row.lastName) errors.push('lastName is required');
      const duplicate = await this.prisma.employee.findFirst({
        where: { OR: [{ employeeId: row.employeeId }, { email: row.email }] },
        select: { id: true },
      });
      if (duplicate) errors.push('duplicate employee ID or email');
      preview.push({ row: index + 2, data: row, valid: errors.length === 0, errors });
    }
    let imported = 0;
    await this.prisma.$transaction(async (tx) => {
      for (const item of preview.filter((row) => row.valid)) {
        const row = item.data;
        const country = row.countryCode
          ? await tx.country.findUnique({ where: { code: row.countryCode } })
          : await tx.country.findFirst();
        const department = row.department
          ? await tx.department.findUnique({ where: { name: row.department } })
          : await tx.department.findFirst();
        if (!country || !department) {
          item.valid = false;
          item.errors.push('country or department not found');
          continue;
        }
        await tx.employee.create({
          data: {
            employeeId: row.employeeId,
            firstName: row.firstName,
            lastName: row.lastName,
            email: row.email,
            phone: row.phone || null,
            city: row.city || 'Unknown',
            dateOfJoining: row.dateOfJoining ? new Date(row.dateOfJoining) : new Date(),
            countryId: country.id,
            departmentId: department.id,
            designation: row.designation || 'Employee',
            employmentStatus: 'ACTIVE',
          },
        });
        imported++;
      }
    });
    await this.prisma.auditLog.create({
      data: { userId: request.user.sub, action: 'CSV_IMPORT_PREVIEW', entityType: 'CSVImport', entityId: 'preview',
        newValues: { rowCount: preview.length, validCount: preview.filter((row) => row.valid).length } },
    });
    return { preview, imported, validCount: preview.filter((row) => row.valid).length, invalidCount: preview.filter((row) => !row.valid).length };
  }
}
