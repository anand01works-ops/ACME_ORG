import { BadRequestException, Controller, Post, UploadedFile, UseGuards, UseInterceptors, Req } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { parse } from 'csv-parse/sync';
import { Roles } from '../common/auth.decorator.js';
import { AuthGuard } from '../common/auth.guard.js';
import { ImportEmployeeRowDto } from './import.dto.js';
import { ImportsService } from './imports.service.js';

@Controller('imports')
@UseGuards(AuthGuard)
export class ImportsController {
  constructor(private imports: ImportsService) {}

  @Post('employees/preview')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  async previewEmployees(@UploadedFile() file: { buffer: Buffer } | undefined) {
    return this.imports.preview(this.parseCsv(file));
  }

  @Post('employees/confirm')
  @Roles('SUPER_ADMIN', 'HR_MANAGER')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  confirmEmployees(
    @UploadedFile() file: { buffer: Buffer } | undefined,
    @Req() request: { user: { sub: string } },
  ) {
    return this.imports.confirm(this.parseCsv(file), request.user.sub);
  }

  private parseCsv(file: { buffer: Buffer } | undefined) {
    if (!file) throw new BadRequestException('CSV file is required');
    try {
      return parse(file.buffer.toString('utf8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
        bom: true,
      }) as ImportEmployeeRowDto[];
    } catch (error) {
      throw new BadRequestException(error instanceof Error ? `Invalid CSV: ${error.message}` : 'Invalid CSV file');
    }
  }
}
