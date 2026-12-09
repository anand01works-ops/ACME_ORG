import { BadRequestException, Injectable } from '@nestjs/common';
import { EmploymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async overview() {
    const [statusCounts, departmentCount, salaries] = await Promise.all([
      this.prisma.employee.groupBy({ by: ['employmentStatus'], _count: { _all: true } }),
      this.prisma.department.count(),
      this.prisma.salaryRecord.groupBy({
        by: ['currency', 'payFrequency'],
        where: { effectiveEnd: null },
        _avg: { baseSalary: true },
        _min: { baseSalary: true },
        _max: { baseSalary: true },
        _sum: { baseSalary: true },
        _count: { _all: true },
      }),
    ]);
    const statusMap = new Map(statusCounts.map((row) => [row.employmentStatus, row._count._all]));
    const activeEmployees = statusMap.get(EmploymentStatus.ACTIVE) ?? 0;
    const inactiveEmployees = statusMap.get(EmploymentStatus.INACTIVE) ?? 0;
    const terminatedEmployees = statusMap.get(EmploymentStatus.TERMINATED) ?? 0;
    const onLeaveEmployees = statusMap.get(EmploymentStatus.ON_LEAVE) ?? 0;
    return {
      totalEmployees: activeEmployees + inactiveEmployees + terminatedEmployees + onLeaveEmployees,
      activeEmployees,
      inactiveEmployees,
      terminatedEmployees,
      onLeaveEmployees,
      departmentCount,
      salarySummary: salaries.map((row) => ({
        currency: row.currency,
        payFrequency: row.payFrequency,
        average: row._avg.baseSalary?.toString(),
        minimum: row._min.baseSalary?.toString(),
        maximum: row._max.baseSalary?.toString(),
        expenditure: row._sum.baseSalary?.toString(),
        employeeCount: row._count._all,
      })) };
  }

  async byCountry() {
    const rows = await this.prisma.employee.groupBy({ by: ['countryId'], _count: { _all: true } });
    const countries = await this.prisma.country.findMany({ where: { id: { in: rows.map((row) => row.countryId) } } });
    const names = new Map(countries.map((country) => [country.id, country.name]));
    return rows.map((row) => ({ name: names.get(row.countryId) ?? row.countryId, count: row._count._all }));
  }

  async byDepartment() {
    const rows = await this.prisma.employee.groupBy({ by: ['departmentId'], _count: { _all: true } });
    const departments = await this.prisma.department.findMany({ where: { id: { in: rows.map((row) => row.departmentId) } } });
    const names = new Map(departments.map((department) => [department.id, department.name]));
    return rows.map((row) => ({ name: names.get(row.departmentId) ?? row.departmentId, count: row._count._all }));
  }

  async salaryDistribution() {
    return this.prisma.$queryRaw`
      SELECT s.currency::text AS currency,
             s."payFrequency"::text AS "payFrequency",
             CASE
               WHEN s."baseSalary" < 50000 THEN 'Under 50k'
               WHEN s."baseSalary" < 75000 THEN '50k-75k'
               WHEN s."baseSalary" < 100000 THEN '75k-100k'
               ELSE '100k+'
             END AS band,
             COUNT(*)::int AS count
      FROM "SalaryRecord" s
      WHERE s."effectiveEnd" IS NULL
      GROUP BY s.currency, s."payFrequency", band
      ORDER BY s.currency, s."payFrequency", band`;
  }

  async salaryByDepartment() {
    return this.prisma.$queryRaw`
      SELECT d.name, s.currency::text AS currency, s."payFrequency"::text AS "payFrequency",
             AVG(s."baseSalary")::text AS average,
             SUM(s."baseSalary")::text AS expenditure
      FROM "SalaryRecord" s
      JOIN "Employee" e ON e.id = s."employeeId"
      JOIN "Department" d ON d.id = e."departmentId"
      WHERE s."effectiveEnd" IS NULL
      GROUP BY d.name, s.currency, s."payFrequency"
      ORDER BY d.name`;
  }

  async salaryByCountry() {
    return this.prisma.$queryRaw`
      SELECT c.name, s.currency::text AS currency, s."payFrequency"::text AS "payFrequency",
             AVG(s."baseSalary")::text AS average,
             SUM(s."baseSalary")::text AS expenditure
      FROM "SalaryRecord" s
      JOIN "Employee" e ON e.id = s."employeeId"
      JOIN "Country" c ON c.id = e."countryId"
      WHERE s."effectiveEnd" IS NULL
      GROUP BY c.name, s.currency, s."payFrequency"
      ORDER BY c.name`;
  }

  async revisions(from?: string, to?: string) {
    const createdAt: Prisma.DateTimeFilter = {};
    if (from) createdAt.gte = new Date(from);
    if (to) {
      const endDate = new Date(to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) endDate.setUTCHours(23, 59, 59, 999);
      createdAt.lte = endDate;
    }
    if (from && to && new Date(from) > new Date(to)) {
      throw new BadRequestException('The from date must not be after the to date');
    }
    return {
      count: await this.prisma.auditLog.count({
        where: {
          action: 'SALARY_REVISED',
          createdAt: Object.keys(createdAt).length ? createdAt : undefined,
        },
      }),
    };
  }
}
