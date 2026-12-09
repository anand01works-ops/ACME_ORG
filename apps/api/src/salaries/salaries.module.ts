import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { SalariesController } from './salaries.controller.js';
import { SalariesService } from './salaries.service.js';

@Module({ controllers: [SalariesController], providers: [SalariesService, PrismaService, AuthGuard] })
export class SalariesModule {}
