import { BadRequestException, Controller, Get, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { EmployeeReportQueryDto, SalaryReportQueryDto } from './report.dto.js';

type AuthenticatedRequest = { user: { sub: string } };
type CsvResponse = { setHeader(name: string, value: string): void };
type CsvValue = string | number | boolean | Date | null | undefined;

@Controller()
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  @Get(['reports/employees', 'exports/employees'])
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  async employeeReport(
    @Query() query: EmployeeReportQueryDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: CsvResponse,
  ) {
    const where: Prisma.EmployeeWhereInput = {};
    const search = query.search?.trim();
    if (search) {
      where.OR = [
        { employeeId: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (query.countryId) where.countryId = query.countryId;
    if (query.departmentId) where.departmentId = query.departmentId;
    if (query.employmentStatus) where.employmentStatus = query.employmentStatus;
    if (query.designation) where.designation = { contains: query.designation, mode: 'insensitive' };
    if (query.currency || query.payFrequency) where.salaryRecords = {
      some: { effectiveEnd: null, currency: query.currency, payFrequency: query.payFrequency },
    };

    const employees = await this.prisma.employee.findMany({
      where,
      select: {
        employeeId: true,
        firstName: true,
        lastName: true,
        email: true,
        country: { select: { name: true } },
        department: { select: { name: true } },
        employmentStatus: true,
      },
      orderBy: { employeeId: 'asc' },
    });
    await this.auditExport(request.user.sub, 'EMPLOYEE_CSV_EXPORTED', employees.length);
    response.setHeader('Content-Disposition', 'attachment; filename="employees.csv"');
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return this.csv(
      ['Employee ID', 'First name', 'Last name', 'Email', 'Country', 'Department', 'Status'],
      employees.map((employee) => [
        employee.employeeId,
        employee.firstName,
        employee.lastName,
        employee.email,
        employee.country.name,
        employee.department.name,
        employee.employmentStatus,
      ]),
    );
  }

  @Get('exports/salaries')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  async salaryExport(
    @Query() query: SalaryReportQueryDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: CsvResponse,
  ) {
    const where: Prisma.SalaryRecordWhereInput = {};
    if (query.currency) where.currency = query.currency;
    if (query.payFrequency) where.payFrequency = query.payFrequency;
    if (query.minSalary || query.maxSalary) {
      if (!query.currency || !query.payFrequency) {
        throw new BadRequestException('Select a currency and pay frequency to filter by salary amount');
      }
      if (query.minSalary && query.maxSalary && new Prisma.Decimal(query.minSalary).greaterThan(query.maxSalary)) {
        throw new BadRequestException('Minimum salary cannot exceed maximum salary');
      }
      where.baseSalary = {};
      if (query.minSalary) where.baseSalary.gte = new Prisma.Decimal(query.minSalary);
      if (query.maxSalary) where.baseSalary.lte = new Prisma.Decimal(query.maxSalary);
    }
    const employeeWhere: Prisma.EmployeeWhereInput = {};
    if (query.search?.trim()) {
      const search = query.search.trim();
      employeeWhere.OR = [
        { employeeId: { contains: search, mode: 'insensitive' } },
        { firstName: { contains: search, mode: 'insensitive' } },
        { lastName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (query.countryId) employeeWhere.countryId = query.countryId;
    if (query.departmentId) employeeWhere.departmentId = query.departmentId;
    if (Object.keys(employeeWhere).length) where.employee = employeeWhere;

    const salaries = await this.prisma.salaryRecord.findMany({
      where,
      select: {
        baseSalary: true,
        currency: true,
        payFrequency: true,
        effectiveStart: true,
        effectiveEnd: true,
        employee: { select: { employeeId: true, firstName: true, lastName: true } },
      },
      orderBy: [{ effectiveStart: 'desc' }, { id: 'asc' }],
    });
    await this.auditExport(request.user.sub, 'SALARY_CSV_EXPORTED', salaries.length);
    response.setHeader('Content-Disposition', 'attachment; filename="salaries.csv"');
    response.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return this.csv(
      ['Employee ID', 'Employee name', 'Salary', 'Currency', 'Frequency', 'Effective start', 'Effective end'],
      salaries.map((salary) => [
        salary.employee.employeeId,
        `${salary.employee.firstName} ${salary.employee.lastName}`,
        salary.baseSalary.toString(),
        salary.currency,
        salary.payFrequency,
        salary.effectiveStart.toISOString(),
        salary.effectiveEnd?.toISOString() ?? '',
      ]),
    );
  }

  private auditExport(userId: string, action: string, rowCount: number) {
    return this.prisma.auditLog.create({
      data: {
        userId,
        action,
        entityType: 'Report',
        entityId: action,
        newValues: { rowCount },
      },
    });
  }

  private csv(headers: string[], rows: CsvValue[][]) {
    const escape = (value: CsvValue) => {
      let text = String(value ?? '');
      if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
  }
}
