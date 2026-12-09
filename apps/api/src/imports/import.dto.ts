import { IsDateString, IsEmail, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class ImportEmployeeRowDto {
  @IsString()
  @MinLength(2)
  @MaxLength(32)
  employeeId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  firstName!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  lastName!: string;

  @IsEmail()
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(3)
  countryCode!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  department!: string;

  @IsDateString()
  dateOfJoining!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  city!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  designation!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  phone?: string;
}
