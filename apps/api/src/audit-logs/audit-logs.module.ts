import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { AuditLogsController } from './audit-logs.controller.js';
import { AuditLogsService } from './audit-logs.service.js';

@Module({ controllers: [AuditLogsController], providers: [AuditLogsService, PrismaService, AuthGuard] })
export class AuditLogsModule {}
