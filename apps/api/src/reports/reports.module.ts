import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { ReportsController } from './reports.controller.js';

@Module({ controllers: [ReportsController], providers: [PrismaService, AuthGuard] })
export class ReportsModule {}
