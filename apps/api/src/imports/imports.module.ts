import { Module } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard.js';
import { PrismaService } from '../common/prisma.service.js';
import { ImportsController } from './imports.controller.js';

@Module({ controllers: [ImportsController], providers: [PrismaService, AuthGuard] })
export class ImportsModule {}
