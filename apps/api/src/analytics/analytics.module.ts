import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { AnalyticsController } from './analytics.controller.js';
import { AnalyticsService } from './analytics.service.js';

@Module({ controllers: [AnalyticsController], providers: [AnalyticsService, PrismaService, AuthGuard] })
export class AnalyticsModule {}
