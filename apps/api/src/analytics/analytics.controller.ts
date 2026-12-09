import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { AnalyticsRangeDto } from './analytics.dto.js';
import { AnalyticsService } from './analytics.service.js';

@Controller('analytics')
@UseGuards(AuthGuard)
export class AnalyticsController {
  constructor(private analytics: AnalyticsService) {}

  @Get('overview')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  overview() { return this.analytics.overview(); }

  @Get('employees-by-country')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  byCountry() { return this.analytics.byCountry(); }

  @Get('employees-by-department')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  byDepartment() { return this.analytics.byDepartment(); }

  @Get('salary-distribution')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  salaryDistribution() { return this.analytics.salaryDistribution(); }

  @Get('salary-by-department')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  salaryByDepartment() { return this.analytics.salaryByDepartment(); }

  @Get('salary-by-country')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  salaryByCountry() { return this.analytics.salaryByCountry(); }

  @Get('revisions')
  @Roles('SUPER_ADMIN', 'HR_MANAGER', 'HR_VIEWER')
  revisions(@Query() query: AnalyticsRangeDto) { return this.analytics.revisions(query.from, query.to); }
}
