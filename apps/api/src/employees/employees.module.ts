import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { EmployeesController } from './employees.controller.js';
import { EmployeesService } from './employees.service.js';

@Module({ controllers: [EmployeesController], providers: [EmployeesService, PrismaService, AuthGuard] })
export class EmployeesModule {}
