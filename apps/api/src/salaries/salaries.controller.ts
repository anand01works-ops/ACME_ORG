import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { AssignSalaryDto, SalaryQueryDto, SalaryRevisionDto } from './salary.dto.js';
import { SalariesService } from './salaries.service.js';

@Controller()
@UseGuards(AuthGuard)
export class SalariesController {
  constructor(private salaries: SalariesService) {}

  @Get('salaries')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  list(@Query() query: SalaryQueryDto) {
    return this.salaries.list(query);
  }

  @Get('salaries/:id')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  detail(@Param('id') id: string) {
    return this.salaries.detail(id);
  }

  @Get('employees/:id/salaries')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  history(@Param('id') id: string) {
    return this.salaries.history(id);
  }

  @Post('employees/:id/salaries/revisions')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  revise(@Param('id') id: string, @Body() body: SalaryRevisionDto, @Req() request: any) {
    return this.salaries.revise(id, body, request.user.sub);
  }

  @Post('salaries')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  assign(@Body() body: AssignSalaryDto, @Req() request: any) {
    return this.salaries.assign(body, request.user.sub);
  }
}
