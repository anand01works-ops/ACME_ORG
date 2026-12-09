import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';

@Controller('api')
@UseGuards(AuthGuard)
export class ReportsController {
  constructor(private prisma: PrismaService) {}

  @Get('reports/employees')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  async employeeReport(@Query() query: any, @Res({ passthrough: true }) response: any) {
    const employees = await this.prisma.employee.findMany({
      take: 100,
      include: { country: true, department: true },
    });
    response.setHeader('Content-Disposition', 'attachment; filename="employees.csv"');
    response.setHeader('Content-Type', 'text/csv');
    return this.csv(['Employee ID', 'Name', 'Email', 'Country', 'Department', 'Status'], employees.map((e) =>
      [e.employeeId, `${e.firstName} ${e.lastName}`, e.email, e.country.name, e.department.name, e.employmentStatus]));
  }

  @Get('exports/employees')
  employeeExport(@Query() query: any, @Res({ passthrough: true }) response: any) {
    return this.employeeReport(query, response);
  }

  @Get('exports/salaries')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  async salaryExport(@Res({ passthrough: true }) response: any) {
    const salaries = await this.prisma.salaryRecord.findMany({
      take: 100,
      include: { employee: true },
      orderBy: { effectiveStart: 'desc' },
    });
    response.setHeader('Content-Disposition', 'attachment; filename="salaries.csv"');
    response.setHeader('Content-Type', 'text/csv');
    return this.csv(['Employee ID', 'Salary', 'Currency', 'Frequency', 'Effective Start'],
      salaries.map((s) => [s.employee.employeeId, s.baseSalary.toString(), s.currency, s.payFrequency, s.effectiveStart.toISOString()]));
  }

  private csv(headers: string[], rows: any[][]) {
    const escape = (value: any) => {
      let text = String(value ?? '');
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replaceAll('"', '""')}"`;
    };
    return [headers, ...rows].map((row) => row.map(escape).join(',')).join('\n');
  }
}
