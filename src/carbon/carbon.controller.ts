import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { GetUser } from 'src/auth/decorator/currentUser.decorator';
import { Roles } from 'src/auth/decorator/roles.decorator';
import type { User } from 'src/generated/prisma/client';
import { Role } from 'src/generated/prisma/enums';
import { CarbonService } from './carbon.service';
import { CalculateCarbonDto } from './dto/calculate-carbon.dto';
import { CreateCarbonEquationDto } from './dto/create-carbon-equation.dto';
import { CreateCarbonScenarioDto } from './dto/create-carbon-scenario.dto';
import { UpdateCarbonConfigDto } from './dto/update-carbon-config.dto';
import { UpdateCarbonEquationStatusDto } from './dto/update-carbon-equation-status.dto';
import { UpdateCarbonEquationDto } from './dto/update-carbon-equation.dto';

@Controller('carbon')
export class CarbonController {
  constructor(private readonly carbonService: CarbonService) {}

  // Equações de biomassa e carbono (UC42)
  @Get('equations')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  listEquations() {
    return this.carbonService.listCarbonEquations();
  }

  @Post('equations')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  createEquation(@GetUser() user: User, @Body() dto: CreateCarbonEquationDto) {
    return this.carbonService.createCarbonEquation(user, dto);
  }

  @Patch('equations/:id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  updateEquation(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCarbonEquationDto,
  ) {
    return this.carbonService.updateCarbonEquation(user, id, dto);
  }

  @Patch('equations/:id/status')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  updateEquationStatus(
    @GetUser() user: User,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCarbonEquationStatusDto,
  ) {
    return this.carbonService.updateCarbonEquationStatus(user, id, dto.isActive);
  }

  @Delete('equations/:id')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  deleteEquation(@GetUser() user: User, @Param('id', ParseUUIDPipe) id: string) {
    return this.carbonService.deleteCarbonEquation(user, id);
  }

  // Configuração padrão de carbono da fazenda (UC43)
  @Get('farms/:farmId/config')
  getFarmConfig(@Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.carbonService.getFarmConfig(farmId);
  }

  @Put('farms/:farmId/config')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  upsertFarmConfig(
    @GetUser() user: User,
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Body() dto: UpdateCarbonConfigDto,
  ) {
    return this.carbonService.upsertFarmConfig(user, farmId, dto);
  }

  @Post('farms/:farmId/config/reset')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  resetFarmConfig(@GetUser() user: User, @Param('farmId', ParseUUIDPipe) farmId: string) {
    return this.carbonService.resetFarmConfig(user, farmId);
  }

  // Cálculo de estoque de carbono e créditos (UC43)
  @Post('farms/:farmId/plots/:plotId/calculate')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  calculatePlotCarbon(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('plotId', ParseUUIDPipe) plotId: string,
    @Body() dto: CalculateCarbonDto,
  ) {
    return this.carbonService.calculatePlotCarbon(farmId, plotId, dto, {
      enforceCompletionRules: true,
    });
  }

  // Cenários de simulação de carbono (UC44 / UC45)
  @Get('farms/:farmId/plots/:plotId/scenarios')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  listScenarios(
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('plotId', ParseUUIDPipe) plotId: string,
  ) {
    return this.carbonService.listScenarios(farmId, plotId);
  }

  @Post('farms/:farmId/plots/:plotId/scenarios')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  createScenario(
    @GetUser() user: User,
    @Param('farmId', ParseUUIDPipe) farmId: string,
    @Param('plotId', ParseUUIDPipe) plotId: string,
    @Body() dto: CreateCarbonScenarioDto,
  ) {
    return this.carbonService.createScenario(user, farmId, plotId, dto);
  }

  @Delete('scenarios/:scenarioId')
  @Roles(Role.ADMIN, Role.SUPER_ADMIN)
  deleteScenario(@GetUser() user: User, @Param('scenarioId', ParseUUIDPipe) scenarioId: string) {
    return this.carbonService.deleteScenario(user, scenarioId);
  }
}
