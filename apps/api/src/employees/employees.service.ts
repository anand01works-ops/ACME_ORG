import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { EmploymentStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../common/prisma.service.js';

@Injectable()
export class EmployeesService {
  constructor(private prisma: PrismaService) {}

  async list(query: Record<string, string>) {
    const page = Math.max(1, Number(query.page ?? 1));
    const requestedSize = Number(query.pageSize ?? 20);
    const pageSize = [10, 20, 50, 100].includes(requestedSize) ? requestedSize : 20;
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

    let orderBy: Prisma.EmployeeOrderByWithRelationInput = { createdAt: 'desc' };
    if (query.sort === 'joiningDate') orderBy = { dateOfJoining: query.order === 'asc' ? 'asc' : 'desc' };
    if (query.sort === 'name') orderBy = { lastName: query.order === 'desc' ? 'desc' : 'asc' };

    const [items, total] = await Promise.all([
      this.prisma.employee.findMany({
        where,
        include: { country: true, department: true, salaryRecords: { where: { effectiveEnd: null }, take: 1 } },
        orderBy,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.employee.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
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

  async create(body: any, userId: string) {
    if (!body.employeeId || !body.firstName || !body.lastName || !body.email || !body.countryId || !body.departmentId) {
      throw new BadRequestException('Required employee fields are missing');
    }
    const employee = await this.prisma.employee.create({
      data: {
        ...body,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : null,
        dateOfJoining: new Date(body.dateOfJoining),
        employmentStatus: body.employmentStatus ?? 'ACTIVE',
      },
    });
    await this.audit(userId, 'EMPLOYEE_CREATED', 'Employee', employee.id, null, employee);
    return employee;
  }

  async update(id: string, body: any, userId: string) {
    const previous = await this.prisma.employee.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException('Employee not found');
    const employee = await this.prisma.employee.update({
      where: { id },
      data: {
        ...body,
        dateOfBirth: body.dateOfBirth ? new Date(body.dateOfBirth) : undefined,
        dateOfJoining: body.dateOfJoining ? new Date(body.dateOfJoining) : undefined,
      },
    });
    await this.audit(userId, 'EMPLOYEE_UPDATED', 'Employee', id, previous, employee);
    return employee;
  }

  async updateStatus(id: string, employmentStatus: EmploymentStatus, userId: string) {
    if (!Object.values(EmploymentStatus).includes(employmentStatus)) throw new BadRequestException('Invalid employment status');
    const previous = await this.prisma.employee.findUnique({ where: { id } });
    if (!previous) throw new NotFoundException('Employee not found');
    const employee = await this.prisma.employee.update({ where: { id }, data: { employmentStatus } });
    await this.audit(userId, 'EMPLOYEE_STATUS_CHANGED', 'Employee', id,
      { employmentStatus: previous.employmentStatus }, { employmentStatus });
    return employee;
  }

  private async audit(userId: string, action: string, entityType: string, entityId: string, previousValues: any, newValues: any) {
    await this.prisma.auditLog.create({
      data: { userId, action, entityType, entityId, previousValues: previousValues as any, newValues: newValues as any },
    });
  }
}
