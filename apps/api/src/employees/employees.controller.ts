import { Body, Controller, Get, Param, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { CreateEmployeeDto, EmployeeQueryDto, EmployeeStatusDto, UpdateEmployeeDto } from './employee.dto.js';
import { EmployeesService } from './employees.service.js';

@Controller('employees')
@UseGuards(AuthGuard)
export class EmployeesController {
  constructor(private employees: EmployeesService) {}

  @Get('options')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  options() {
    return this.employees.options();
  }

  @Get()
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  list(@Query() query: EmployeeQueryDto) {
    return this.employees.list(query);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  detail(@Param('id') id: string) {
    return this.employees.detail(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  create(@Body() body: CreateEmployeeDto, @Req() request: any) {
    return this.employees.create(body, request.user.sub);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  update(@Param('id') id: string, @Body() body: UpdateEmployeeDto, @Req() request: any) {
    return this.employees.update(id, body, request.user.sub);
  }

  @Patch(':id/status')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  status(@Param('id') id: string, @Body() body: EmployeeStatusDto, @Req() request: any) {
    return this.employees.updateStatus(id, body.employmentStatus, request.user.sub);
  }
}
