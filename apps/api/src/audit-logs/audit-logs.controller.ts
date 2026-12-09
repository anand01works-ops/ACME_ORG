import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { AuditLogsService } from './audit-logs.service.js';

@Controller('api/audit-logs')
@UseGuards(AuthGuard)
export class AuditLogsController {
  constructor(private audit: AuditLogsService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  list(@Query() query: any) { return this.audit.list(query); }
}
