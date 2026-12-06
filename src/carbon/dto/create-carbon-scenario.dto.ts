import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { CARBON_MESSAGES } from '../carbon.constants';
import { CalculateCarbonDto } from './calculate-carbon.dto';

export class CreateCarbonScenarioDto extends CalculateCarbonDto {
  @IsString()
  @IsNotEmpty({ message: CARBON_MESSAGES.MSG_C09 })
  name: string;

  @IsOptional()
  @IsString()
  notes?: string;
}
