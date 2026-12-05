import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { CarbonEquationModelType } from 'src/generated/prisma/enums';
import { CARBON_MESSAGES } from '../carbon.constants';

export class CreateCarbonEquationDto {
  @IsString()
  @IsNotEmpty({ message: CARBON_MESSAGES.MSG_C07 })
  name: string;

  @IsEnum(CarbonEquationModelType)
  modelType: CarbonEquationModelType;

  @IsOptional()
  @IsNumber()
  beta0?: number | null;

  @IsOptional()
  @IsNumber()
  beta1?: number | null;

  @IsOptional()
  @IsNumber()
  beta2?: number | null;

  @IsOptional()
  @IsNumber()
  r2?: number | null;

  @IsOptional()
  @IsNumber()
  syx?: number | null;
}
