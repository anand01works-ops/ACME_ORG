import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class AnalyticsService {
  constructor(private prisma: PrismaService) {}

  async overview() {
    const [totalEmployees, activeEmployees, terminatedEmployees, departmentCount, salaries] = await Promise.all([
      this.prisma.employee.count(),
      this.prisma.employee.count({ where: { employmentStatus: 'ACTIVE' } }),
      this.prisma.employee.count({ where: { employmentStatus: 'TERMINATED' } }),
      this.prisma.department.count(),
      this.prisma.salaryRecord.groupBy({
        by: ['currency'],
        where: { effectiveEnd: null },
        _avg: { baseSalary: true },
        _min: { baseSalary: true },
        _max: { baseSalary: true },
        _count: { _all: true },
      }),
    ]);
    return { totalEmployees, activeEmployees, inactiveEmployees: terminatedEmployees, departmentCount,
      salarySummary: salaries.map((row) => ({
        currency: row.currency,
        average: row._avg.baseSalary?.toString(),
        minimum: row._min.baseSalary?.toString(),
        maximum: row._max.baseSalary?.toString(),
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
    const bands = [
      { name: 'Under 50k', gte: 0, lte: 49999 },
      { name: '50k-75k', gte: 50000, lte: 74999 },
      { name: '75k-100k', gte: 75000, lte: 99999 },
      { name: '100k+', gte: 100000, lte: null },
    ];
    return Promise.all(bands.map(async (band) => ({
      name: band.name,
      count: await this.prisma.salaryRecord.count({
        where: {
          effectiveEnd: null,
          baseSalary: {
            gte: new Prisma.Decimal(band.gte),
            ...(band.lte ? { lte: new Prisma.Decimal(band.lte) } : {}),
          },
        },
      }),
    })));
  }

  async salaryByDepartment() {
    return this.prisma.$queryRaw`
      SELECT d.name, s.currency::text AS currency,
             AVG(s."baseSalary")::text AS average,
             SUM(s."baseSalary")::text AS expenditure
      FROM "SalaryRecord" s
      JOIN "Employee" e ON e.id = s."employeeId"
      JOIN "Department" d ON d.id = e."departmentId"
      WHERE s."effectiveEnd" IS NULL
      GROUP BY d.name, s.currency
      ORDER BY d.name`;
  }

  async salaryByCountry() {
    return this.prisma.$queryRaw`
      SELECT c.name, s.currency::text AS currency,
             AVG(s."baseSalary")::text AS average,
             SUM(s."baseSalary")::text AS expenditure
      FROM "SalaryRecord" s
      JOIN "Employee" e ON e.id = s."employeeId"
      JOIN "Country" c ON c.id = e."countryId"
      WHERE s."effectiveEnd" IS NULL
      GROUP BY c.name, s.currency
      ORDER BY c.name`;
  }

  async revisions(from?: string, to?: string) {
    const createdAt: any = {};
    if (from) createdAt.gte = new Date(from);
    if (to) createdAt.lte = new Date(to);
    return { count: await this.prisma.salaryRecord.count({ where: { createdAt: Object.keys(createdAt).length ? createdAt : undefined } }) };
  }
}
