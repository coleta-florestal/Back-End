import { PartialType } from '@nestjs/mapped-types';
import { CreateCarbonEquationDto } from './create-carbon-equation.dto';

export class UpdateCarbonEquationDto extends PartialType(CreateCarbonEquationDto) {}
