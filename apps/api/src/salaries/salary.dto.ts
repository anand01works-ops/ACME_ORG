import { Transform, Type } from 'class-transformer';
import { Currency, PayFrequency } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const decimalInput = ({ value }: { value: unknown }) =>
  typeof value === 'number' || typeof value === 'string' ? String(value) : value;

export class SalaryRevisionDto {
  @Transform(decimalInput)
  @IsString()
  @Matches(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/)
  baseSalary!: string;

  @IsEnum(Currency)
  currency!: Currency;

  @IsEnum(PayFrequency)
  payFrequency!: PayFrequency;

  @IsDateString()
  effectiveStart!: string;

  @IsOptional()
  @IsDateString()
  effectiveEnd?: string | null;

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  revisionReason!: string;
}

export class AssignSalaryDto extends SalaryRevisionDto {
  @IsString()
  employeeId!: string;
}

export class SalaryQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsIn([10, 20, 50, 100])
  pageSize = 20;

  @IsOptional()
  @IsEnum(Currency)
  currency?: Currency;

  @IsOptional()
  @IsEnum(PayFrequency)
  payFrequency?: PayFrequency;

  @IsOptional()
  @Matches(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/)
  minSalary?: string;

  @IsOptional()
  @Matches(/^(?:0|[1-9]\d*)(?:\.\d{1,2})?$/)
  maxSalary?: string;

  @IsOptional()
  @IsString()
  countryId?: string;

  @IsOptional()
  @IsString()
  departmentId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @IsIn(['effectiveStart', 'baseSalary'])
  sort?: 'effectiveStart' | 'baseSalary';

  @IsOptional()
  @IsIn(['asc', 'desc'])
  order?: 'asc' | 'desc';
}
