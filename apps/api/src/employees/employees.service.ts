import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EmploymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';
import { CreateEmployeeDto, EmployeeQueryDto, UpdateEmployeeDto } from './employee.dto.js';

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  async options() {
    const [countries, departments] = await Promise.all([
      this.prisma.country.findMany({ select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),
      this.prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    ]);
    return { countries, departments };
  }

  async list(query: EmployeeQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    if (query.sort === 'salary' && (!query.currency || !query.payFrequency)) {
      throw new BadRequestException('Select a currency and pay frequency before sorting by salary');
    }
    const search = (query.search ?? '').trim();
    const where: Prisma.EmployeeWhereInput = {};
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
    if (query.employmentStatus) where.employmentStatus = query.employmentStatus as EmploymentStatus;
    if (query.designation) where.designation = { contains: query.designation, mode: 'insensitive' };
    if (query.currency || query.payFrequency) {
      where.salaryRecords = { some: { effectiveEnd: null, currency: query.currency, payFrequency: query.payFrequency } };
    }

    let orderBy: Prisma.EmployeeOrderByWithRelationInput[] = [{ createdAt: 'desc' }, { id: 'asc' }];
    if (query.sort === 'joiningDate') orderBy = [{ dateOfJoining: query.order ?? 'desc' }, { employeeId: 'asc' }];
    if (query.sort === 'name') orderBy = [{ lastName: query.order ?? 'asc' }, { firstName: 'asc' }, { employeeId: 'asc' }];
    const countPromise = this.prisma.employee.count({ where });
    const itemsPromise = query.sort === 'salary'
      ? this.listByCurrentSalary(query, where, page, pageSize)
      : this.prisma.employee.findMany({
          where,
          select: {
            id: true,
            employeeId: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
            city: true,
            designation: true,
            employmentStatus: true,
            dateOfJoining: true,
            countryId: true,
            departmentId: true,
            country: { select: { id: true, name: true, code: true } },
            department: { select: { id: true, name: true } },
            salaryRecords: {
              where: { effectiveEnd: null },
              select: { baseSalary: true, currency: true, payFrequency: true },
              take: 1,
            },
          },
          orderBy,
          skip: (page - 1) * pageSize,
          take: pageSize,
        });
    const [items, total] = await Promise.all([itemsPromise, countPromise]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  private async listByCurrentSalary(query: EmployeeQueryDto, where: Prisma.EmployeeWhereInput, page: number, pageSize: number) {
    const conditions: Prisma.Sql[] = [];
    const search = query.search?.trim();
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(Prisma.sql`(
        e."employeeId" ILIKE ${pattern}
        OR e."firstName" ILIKE ${pattern}
        OR e."lastName" ILIKE ${pattern}
        OR e."email" ILIKE ${pattern}
      )`);
    }
    if (query.countryId) conditions.push(Prisma.sql`e."countryId" = ${query.countryId}`);
    if (query.departmentId) conditions.push(Prisma.sql`e."departmentId" = ${query.departmentId}`);
    if (query.employmentStatus) conditions.push(Prisma.sql`e."employmentStatus" = ${query.employmentStatus}::"EmploymentStatus"`);
    if (query.designation) conditions.push(Prisma.sql`e."designation" ILIKE ${`%${query.designation}%`}`);
    if (query.currency) conditions.push(Prisma.sql`s."currency" = ${query.currency}::"Currency"`);
    if (query.payFrequency) conditions.push(Prisma.sql`s."payFrequency" = ${query.payFrequency}::"PayFrequency"`);

    const direction = Prisma.raw(query.order === 'asc' ? 'ASC' : 'DESC');
    const ids = await this.prisma.$queryRaw<Array<{ id: string }>>(Prisma.sql`
      SELECT e."id"
      FROM "Employee" e
      LEFT JOIN "SalaryRecord" s ON s."employeeId" = e."id" AND s."effectiveEnd" IS NULL
      WHERE ${conditions.length ? Prisma.join(conditions, ' AND ') : Prisma.sql`TRUE`}
      ORDER BY s."baseSalary" ${direction} NULLS LAST, e."employeeId" ASC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
    `);
    if (ids.length === 0) return [];
    const records = await this.prisma.employee.findMany({
      where: { ...where, id: { in: ids.map(({ id }) => id) } },
      select: {
        id: true,
        employeeId: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        city: true,
        designation: true,
        employmentStatus: true,
        dateOfJoining: true,
        countryId: true,
        departmentId: true,
        country: { select: { id: true, name: true, code: true } },
        department: { select: { id: true, name: true } },
        salaryRecords: {
          where: { effectiveEnd: null },
          select: { baseSalary: true, currency: true, payFrequency: true },
          take: 1,
        },
      },
    });
    const byId = new Map(records.map((record) => [record.id, record]));
    return ids.map(({ id }) => byId.get(id)).filter((record) => record !== undefined);
  }

  async detail(id: string) {
    const employee = await this.prisma.employee.findUnique({
      where: { id },
      include: {
        country: true,
        department: true,
        manager: { select: { id: true, employeeId: true, firstName: true, lastName: true } },
        salaryRecords: { orderBy: { effectiveStart: 'desc' } },
      },
    });
    if (!employee) throw new NotFoundException('Employee not found');
    return employee;
  }

  async create(body: CreateEmployeeDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const employee = await tx.employee.create({
        data: {
          employeeId: body.employeeId.trim(),
          firstName: body.firstName.trim(),
          lastName: body.lastName.trim(),
          email: body.email.trim().toLowerCase(),
          phone: body.phone?.trim() || null,
          gender: body.gender ?? null,
          dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null,
          dateOfJoining: new Date(body.dateOfJoining),
          countryId: body.countryId,
          city: body.city.trim(),
          departmentId: body.departmentId,
          designation: body.designation.trim(),
          employmentStatus: body.employmentStatus ?? 'ACTIVE',
          managerId: body.managerId ?? null,
        },
      });
      await tx.auditLog.create({
        data: {
          userId,
          action: 'EMPLOYEE_CREATED',
          entityType: 'Employee',
          entityId: employee.id,
          newValues: { employeeId: employee.employeeId, countryId: employee.countryId, departmentId: employee.departmentId },
        },
      });
      return employee;
    });
  }

  async update(id: string, body: UpdateEmployeeDto, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const previous = await tx.employee.findUnique({ where: { id } });
      if (!previous) throw new NotFoundException('Employee not found');
      const data: Prisma.EmployeeUpdateInput = {};
      if (body.employeeId !== undefined) data.employeeId = body.employeeId.trim();
      if (body.firstName !== undefined) data.firstName = body.firstName.trim();
      if (body.lastName !== undefined) data.lastName = body.lastName.trim();
      if (body.email !== undefined) data.email = body.email.trim().toLowerCase();
      if (body.phone !== undefined) data.phone = body.phone?.trim() || null;
      if (body.gender !== undefined) data.gender = body.gender;
      if (body.dateOfBirth !== undefined) data.dateOfBirth = body.dateOfBirth ? new Date(body.dateOfBirth) : null;
      if (body.dateOfJoining !== undefined) data.dateOfJoining = new Date(body.dateOfJoining);
      if (body.countryId !== undefined) data.country = { connect: { id: body.countryId } };
      if (body.city !== undefined) data.city = body.city.trim();
      if (body.departmentId !== undefined) data.department = { connect: { id: body.departmentId } };
      if (body.designation !== undefined) data.designation = body.designation.trim();
      if (body.employmentStatus !== undefined) data.employmentStatus = body.employmentStatus;
      if (body.managerId !== undefined) data.manager = body.managerId ? { connect: { id: body.managerId } } : { disconnect: true };

      const employee = await tx.employee.update({ where: { id }, data });
      const changedFields = Object.keys(body);
      await tx.auditLog.create({
        data: {
          userId,
          action: 'EMPLOYEE_UPDATED',
          entityType: 'Employee',
          entityId: id,
          previousValues: { changedFields },
          newValues: {
            changedFields,
            ...(body.employmentStatus !== undefined ? { employmentStatus: employee.employmentStatus } : {}),
            ...(body.countryId !== undefined ? { countryId: employee.countryId } : {}),
            ...(body.departmentId !== undefined ? { departmentId: employee.departmentId } : {}),
          },
        },
      });
      return employee;
    });
  }

  async updateStatus(id: string, employmentStatus: EmploymentStatus, userId: string) {
    if (!Object.values(EmploymentStatus).includes(employmentStatus)) throw new BadRequestException('Invalid employment status');
    return this.prisma.$transaction(async (tx) => {
      const previous = await tx.employee.findUnique({ where: { id } });
      if (!previous) throw new NotFoundException('Employee not found');
      const employee = await tx.employee.update({ where: { id }, data: { employmentStatus } });
      await tx.auditLog.create({
        data: {
          userId,
          action: 'EMPLOYEE_STATUS_CHANGED',
          entityType: 'Employee',
          entityId: id,
          previousValues: { employmentStatus: previous.employmentStatus },
          newValues: { employmentStatus },
        },
      });
      return employee;
    });
  }
}
