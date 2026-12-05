import { Type } from 'class-transformer';
import { IsOptional, IsUUID, ValidateNested } from 'class-validator';
import { CustomEquationDto } from 'src/processing/dto/custom-equation.dto';
import { UpdateCarbonConfigDto } from './update-carbon-config.dto';

export class CalculateCarbonDto extends UpdateCarbonConfigDto {
  @IsOptional()
  @IsUUID()
  equationId?: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => CustomEquationDto)
  equation?: CustomEquationDto;
}
