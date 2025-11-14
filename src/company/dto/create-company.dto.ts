import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  ValidateNested,
  IsOptional,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsObject,
  IsArray,
  Matches,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { IsDateFormat } from 'src/common/validators/date-format.decorator';
import {
  CompanyStatus,
  SalaryFieldCategory,
  SalaryFieldType,
  SalaryFieldPurpose,
  SalaryPaidStatus,
} from '../enum/company.enum';

export class SalaryFieldRuleDto {
  @ApiPropertyOptional()
  @IsOptional()
  defaultValue?: string;

  @ApiPropertyOptional({ enum: SalaryPaidStatus, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(SalaryPaidStatus, { each: true })
  allowedValues?: SalaryPaidStatus[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  requireRemarks?: boolean;
}

export class SalaryTemplateFieldDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ enum: SalaryFieldType })
  @IsEnum(SalaryFieldType)
  type: SalaryFieldType;

  @ApiProperty({ enum: SalaryFieldCategory })
  @IsEnum(SalaryFieldCategory)
  category: SalaryFieldCategory;

  @ApiProperty({ enum: SalaryFieldPurpose })
  @IsEnum(SalaryFieldPurpose)
  purpose: SalaryFieldPurpose;

  @ApiProperty()
  @IsBoolean()
  enabled: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => SalaryFieldRuleDto)
  rules?: SalaryFieldRuleDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  defaultValue?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({
    description: 'If true, admin must fill this field for each employee each month',
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  requiresAdminInput?: boolean = false;
}

export class SalaryTemplateConfigDto {
  @ApiProperty({ type: [SalaryTemplateFieldDto] })
  @ValidateNested({ each: true })
  @Type(() => SalaryTemplateFieldDto)
  @IsArray()
  mandatoryFields: SalaryTemplateFieldDto[];

  @ApiProperty({ type: [SalaryTemplateFieldDto] })
  @ValidateNested({ each: true })
  @Type(() => SalaryTemplateFieldDto)
  @IsArray()
  optionalFields: SalaryTemplateFieldDto[];

  @ApiProperty({ type: [SalaryTemplateFieldDto], required: false })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => SalaryTemplateFieldDto)
  @IsArray()
  customFields?: SalaryTemplateFieldDto[];
}

export class CreateCompanyDto {
  @ApiProperty({
    required: true,
    description: 'Company name',
    example: 'ACME SECURITY',
  })
  @Transform(({ value }) => value?.trim().toUpperCase())
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-zA-Z0-9\s\-&.]+$/, {
    message:
      'Company name can only contain alphanumeric characters, spaces, hyphens, ampersands, and periods',
  })
  name: string;

  @ApiProperty({
    required: true,
    description: 'Company address',
    example: '123 SECURE AVENUE, CITY',
  })
  @Transform(({ value }) => value?.trim().toUpperCase())
  @IsString()
  @IsNotEmpty()
  address: string;

  @ApiProperty({
    required: true,
    description: 'Contact person name',
    example: 'JOHN DOE',
  })
  @Transform(({ value }) => value?.trim().toUpperCase())
  @IsString()
  @IsNotEmpty()
  contactPersonName: string;

  @ApiProperty({
    required: true,
    description: 'Contact person number',
    example: '9876543210',
  })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[0-9]{10}$/, {
    message: 'Contact person number must be a 10-digit number',
  })
  contactPersonNumber: string;

  @ApiProperty({
    required: true,
    enum: CompanyStatus,
    description: 'Company status',
    example: 'ACTIVE',
  })
  @IsEnum(CompanyStatus)
  status: CompanyStatus;

  @ApiProperty({
    required: true,
    description: 'Company onboarding date in DD-MM-YYYY format',
    example: '15-05-2023',
  })
  @IsDateFormat({
    message: 'companyOnboardingDate must be in the format DD-MM-YYYY',
  })
  companyOnboardingDate: string;

  @ApiProperty({
    required: true,
    type: SalaryTemplateConfigDto,
    description: 'Salary template configuration',
  })
  @ValidateNested()
  @Type(() => SalaryTemplateConfigDto)
  salaryTemplates: SalaryTemplateConfigDto;
}
