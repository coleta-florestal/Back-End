import { IsBoolean } from 'class-validator';

export class UpdateCarbonEquationStatusDto {
  @IsBoolean()
  isActive: boolean;
}
