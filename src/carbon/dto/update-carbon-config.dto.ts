import { IsBoolean, IsEnum, IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { CarbonCalculationMethod, CarbonSpeciesPreset } from 'src/generated/prisma/enums';
import { CARBON_MESSAGES } from '../carbon.constants';

export class UpdateCarbonConfigDto {
  @IsOptional()
  @IsEnum(CarbonCalculationMethod)
  calculationMethod?: CarbonCalculationMethod;

  @IsOptional()
  @IsUUID()
  carbonEquationId?: string | null;

  @IsOptional()
  @IsEnum(CarbonSpeciesPreset)
  speciesPreset?: CarbonSpeciesPreset;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C01 })
  @Min(0.1, { message: CARBON_MESSAGES.MSG_C01 })
  @Max(1.5, { message: CARBON_MESSAGES.MSG_C01 })
  woodDensityTM3?: number;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C02 })
  @Min(1.0, { message: CARBON_MESSAGES.MSG_C02 })
  @Max(3.0, { message: CARBON_MESSAGES.MSG_C02 })
  biomassExpansionFactor?: number;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C03 })
  @Min(0.0, { message: CARBON_MESSAGES.MSG_C03 })
  @Max(1.0, { message: CARBON_MESSAGES.MSG_C03 })
  rootToShootRatio?: number;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C04 })
  @Min(0.3, { message: CARBON_MESSAGES.MSG_C04 })
  @Max(0.6, { message: CARBON_MESSAGES.MSG_C04 })
  carbonFraction?: number;

  @IsOptional()
  @IsBoolean()
  excludeDeadAndFailed?: boolean;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C05 })
  @Min(0, { message: CARBON_MESSAGES.MSG_C05 })
  @Max(50, { message: CARBON_MESSAGES.MSG_C05 })
  bufferPercent?: number;

  @IsOptional()
  @IsNumber({}, { message: CARBON_MESSAGES.MSG_C06 })
  @Min(0.0001, { message: CARBON_MESSAGES.MSG_C06 })
  creditPriceBrl?: number;
}
