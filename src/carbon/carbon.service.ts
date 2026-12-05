import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { User } from 'src/generated/prisma/client';
import {
  AuditAction,
  AuditEntity,
  CarbonCalculationMethod,
  CarbonEquationModelType,
  CarbonSpeciesPreset,
  TreeQuality,
} from 'src/generated/prisma/enums';
import { AuditService } from 'src/admin/audit/audit.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { HypsometricService } from 'src/processing/hypsometric.service';
import { ProcessingService } from 'src/processing/processing.service';
import {
  CARBON_MESSAGES,
  CARBON_SPECIES_PRESETS,
  CHAVE_2014_DEFAULTS,
  CO2_TO_C_RATIO,
  DEFAULT_CARBON_CONFIG,
} from './carbon.constants';
import { CalculateCarbonDto } from './dto/calculate-carbon.dto';
import { CreateCarbonEquationDto } from './dto/create-carbon-equation.dto';
import { CreateCarbonScenarioDto } from './dto/create-carbon-scenario.dto';
import { UpdateCarbonConfigDto } from './dto/update-carbon-config.dto';
import { UpdateCarbonEquationDto } from './dto/update-carbon-equation.dto';
import {
  CarbonCalculationResult,
  CarbonParameters,
  CarbonSubPlotResult,
  FarmCarbonDashboardSummary,
  PlotCarbonDashboardItem,
} from './types/carbon.types';

export interface CalculateCarbonOptions {
  enforceCompletionRules?: boolean;
}

@Injectable()
export class CarbonService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly processingService: ProcessingService,
    private readonly hypsometricService: HypsometricService,
    private readonly auditService: AuditService,
  ) {}

  // =========================================================================
  // Equações de Biomassa e Carbono (UC42)
  // =========================================================================

  async listCarbonEquations() {
    return this.prisma.carbonEquation.findMany({
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
  }

  private resolveEquationCoefficients(
    modelType: CarbonEquationModelType,
    beta0?: number | null,
    beta1?: number | null,
    beta2?: number | null,
  ) {
    if (modelType === CarbonEquationModelType.BIOMASS_CHAVE_2014) {
      return {
        beta0: beta0 ?? CHAVE_2014_DEFAULTS.beta0,
        beta1: beta1 ?? CHAVE_2014_DEFAULTS.beta1,
        beta2: null,
      };
    }

    if (beta0 == null || !Number.isFinite(beta0) || beta1 == null || !Number.isFinite(beta1)) {
      throw new BadRequestException('Informe coeficientes numéricos válidos para β₀ e β₁.');
    }

    if (modelType === CarbonEquationModelType.BIOMASS_SCHUMACHER_HALL) {
      if (beta2 == null || !Number.isFinite(beta2)) {
        throw new BadRequestException(CARBON_MESSAGES.MSG_C08);
      }
      return { beta0, beta1, beta2 };
    }

    return { beta0, beta1, beta2: null };
  }

  async createCarbonEquation(actor: User, dto: CreateCarbonEquationDto) {
    const name = dto.name?.trim();
    if (!name) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C07);
    }

    const coefs = this.resolveEquationCoefficients(dto.modelType, dto.beta0, dto.beta1, dto.beta2);

    const created = await this.prisma.carbonEquation.create({
      data: {
        name,
        modelType: dto.modelType,
        beta0: coefs.beta0,
        beta1: coefs.beta1,
        beta2: coefs.beta2,
        r2: dto.r2 ?? null,
        syx: dto.syx ?? null,
        isActive: true,
      },
    });

    await this.auditService.create(AuditAction.CREATE, AuditEntity.CARBON_EQUATION, actor.id, {
      carbonEquationId: created.id,
      name: created.name,
      modelType: created.modelType,
      beta0: created.beta0,
      beta1: created.beta1,
      beta2: created.beta2,
    });

    return created;
  }

  async findCarbonEquation(id: string) {
    const equation = await this.prisma.carbonEquation.findUnique({ where: { id } });
    if (!equation) {
      throw new NotFoundException('Equação de biomassa e carbono não encontrada.');
    }
    return equation;
  }

  async updateCarbonEquation(actor: User, id: string, dto: UpdateCarbonEquationDto) {
    const existing = await this.findCarbonEquation(id);
    const name = dto.name !== undefined ? dto.name.trim() : existing.name;
    if (!name) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C07);
    }

    const modelType = dto.modelType ?? existing.modelType;
    const coefs = this.resolveEquationCoefficients(
      modelType,
      dto.beta0 !== undefined ? dto.beta0 : existing.beta0,
      dto.beta1 !== undefined ? dto.beta1 : existing.beta1,
      dto.beta2 !== undefined ? dto.beta2 : existing.beta2,
    );

    const updated = await this.prisma.carbonEquation.update({
      where: { id },
      data: {
        name,
        modelType,
        beta0: coefs.beta0,
        beta1: coefs.beta1,
        beta2: coefs.beta2,
        r2: dto.r2 !== undefined ? dto.r2 : existing.r2,
        syx: dto.syx !== undefined ? dto.syx : existing.syx,
      },
    });

    await this.auditService.create(AuditAction.UPDATE, AuditEntity.CARBON_EQUATION, actor.id, {
      carbonEquationId: id,
      name: updated.name,
      modelType: updated.modelType,
    });

    return updated;
  }

  async updateCarbonEquationStatus(actor: User, id: string, isActive: boolean) {
    const existing = await this.findCarbonEquation(id);
    if (existing.isActive === isActive) {
      throw new ConflictException(`A equação já está ${isActive ? 'ativa' : 'inativa'}.`);
    }

    const updated = await this.prisma.carbonEquation.update({
      where: { id },
      data: { isActive },
    });

    await this.auditService.create(AuditAction.UPDATE, AuditEntity.CARBON_EQUATION, actor.id, {
      carbonEquationId: id,
      name: updated.name,
      previousStatus: existing.isActive,
      newStatus: updated.isActive,
    });

    return updated;
  }

  async deleteCarbonEquation(actor: User, id: string) {
    const existing = await this.findCarbonEquation(id);

    const deleted = await this.prisma.carbonEquation.delete({ where: { id } });

    await this.auditService.create(AuditAction.DELETE, AuditEntity.CARBON_EQUATION, actor.id, {
      carbonEquationId: id,
      name: existing.name,
      modelType: existing.modelType,
    });

    return deleted;
  }

  // =========================================================================
  // Configuração Padrão de Carbono da Fazenda (UC43)
  // =========================================================================

  private async ensureFarmExists(farmId: string) {
    const farm = await this.prisma.farm.findUnique({
      where: { id: farmId },
      select: { id: true, name: true },
    });
    if (!farm) {
      throw new NotFoundException(`Fazenda com ID ${farmId} não encontrada.`);
    }
    return farm;
  }

  async getFarmConfig(farmId: string): Promise<CarbonParameters> {
    await this.ensureFarmExists(farmId);

    const saved = await this.prisma.carbonConfig.findUnique({
      where: { farmId },
      include: { carbonEquation: true },
    });

    if (!saved) {
      return {
        ...DEFAULT_CARBON_CONFIG,
        carbonEquationName: null,
        carbonEquationModelType: null,
      };
    }

    return {
      calculationMethod: saved.calculationMethod,
      carbonEquationId: saved.carbonEquationId,
      carbonEquationName: saved.carbonEquation?.name ?? null,
      carbonEquationModelType: saved.carbonEquation?.modelType ?? null,
      speciesPreset: saved.speciesPreset,
      woodDensityTM3: saved.woodDensityTM3,
      biomassExpansionFactor: saved.biomassExpansionFactor,
      rootToShootRatio: saved.rootToShootRatio,
      carbonFraction: saved.carbonFraction,
      excludeDeadAndFailed: saved.excludeDeadAndFailed,
      bufferPercent: saved.bufferPercent,
      creditPriceBrl: saved.creditPriceBrl,
    };
  }

  validateCarbonParameters(params: {
    woodDensityTM3: number;
    biomassExpansionFactor: number;
    rootToShootRatio: number;
    carbonFraction: number;
    bufferPercent: number;
    creditPriceBrl: number;
  }) {
    if (
      !Number.isFinite(params.woodDensityTM3) ||
      params.woodDensityTM3 < 0.1 ||
      params.woodDensityTM3 > 1.5
    ) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C01);
    }
    if (
      !Number.isFinite(params.biomassExpansionFactor) ||
      params.biomassExpansionFactor < 1.0 ||
      params.biomassExpansionFactor > 3.0
    ) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C02);
    }
    if (
      !Number.isFinite(params.rootToShootRatio) ||
      params.rootToShootRatio < 0.0 ||
      params.rootToShootRatio > 1.0
    ) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C03);
    }
    if (
      !Number.isFinite(params.carbonFraction) ||
      params.carbonFraction < 0.3 ||
      params.carbonFraction > 0.6
    ) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C04);
    }
    if (
      !Number.isFinite(params.bufferPercent) ||
      params.bufferPercent < 0 ||
      params.bufferPercent > 50
    ) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C05);
    }
    if (!Number.isFinite(params.creditPriceBrl) || params.creditPriceBrl <= 0) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C06);
    }
  }

  private async resolveEffectiveParameters(
    farmId: string,
    overrides: UpdateCarbonConfigDto = {},
  ): Promise<CarbonParameters> {
    const base = await this.getFarmConfig(farmId);

    const speciesPreset = overrides.speciesPreset ?? base.speciesPreset;
    const presetDefaults =
      speciesPreset !== CarbonSpeciesPreset.CUSTOM ? CARBON_SPECIES_PRESETS[speciesPreset] : null;

    const calculationMethod = overrides.calculationMethod ?? base.calculationMethod;
    const carbonEquationId =
      calculationMethod === CarbonCalculationMethod.DIRECT_ALLOMETRIC
        ? overrides.carbonEquationId !== undefined
          ? overrides.carbonEquationId
          : base.carbonEquationId
        : null;

    let carbonEquationName: string | null = null;
    let carbonEquationModelType: CarbonEquationModelType | null = null;

    if (calculationMethod === CarbonCalculationMethod.DIRECT_ALLOMETRIC) {
      const equation = carbonEquationId
        ? await this.prisma.carbonEquation.findUnique({ where: { id: carbonEquationId } })
        : await this.prisma.carbonEquation.findFirst({
            where: { isActive: true },
            orderBy: { createdAt: 'desc' },
          });

      if (!equation || !equation.isActive) {
        throw new BadRequestException(
          'Selecione uma equação de biomassa e carbono ativa para o método alométrico direto.',
        );
      }

      carbonEquationName = equation.name;
      carbonEquationModelType = equation.modelType;
    }

    const merged: CarbonParameters = {
      calculationMethod,
      carbonEquationId:
        calculationMethod === CarbonCalculationMethod.DIRECT_ALLOMETRIC
          ? (carbonEquationId ?? base.carbonEquationId)
          : null,
      carbonEquationName,
      carbonEquationModelType,
      speciesPreset,
      woodDensityTM3:
        overrides.woodDensityTM3 ??
        (overrides.speciesPreset && presetDefaults
          ? presetDefaults.woodDensityTM3
          : base.woodDensityTM3),
      biomassExpansionFactor:
        overrides.biomassExpansionFactor ??
        (overrides.speciesPreset && presetDefaults
          ? presetDefaults.biomassExpansionFactor
          : base.biomassExpansionFactor),
      rootToShootRatio:
        overrides.rootToShootRatio ??
        (overrides.speciesPreset && presetDefaults
          ? presetDefaults.rootToShootRatio
          : base.rootToShootRatio),
      carbonFraction:
        overrides.carbonFraction ??
        (overrides.speciesPreset && presetDefaults
          ? presetDefaults.carbonFraction
          : base.carbonFraction),
      excludeDeadAndFailed: overrides.excludeDeadAndFailed ?? base.excludeDeadAndFailed,
      bufferPercent: overrides.bufferPercent ?? base.bufferPercent,
      creditPriceBrl: overrides.creditPriceBrl ?? base.creditPriceBrl,
    };

    if (
      merged.calculationMethod === CarbonCalculationMethod.DIRECT_ALLOMETRIC &&
      !merged.carbonEquationId
    ) {
      const firstActive = await this.prisma.carbonEquation.findFirst({
        where: { isActive: true },
        orderBy: { createdAt: 'desc' },
      });
      if (firstActive) {
        merged.carbonEquationId = firstActive.id;
        merged.carbonEquationName = firstActive.name;
        merged.carbonEquationModelType = firstActive.modelType;
      }
    }

    this.validateCarbonParameters(merged);
    return merged;
  }

  async upsertFarmConfig(
    actor: User,
    farmId: string,
    dto: UpdateCarbonConfigDto,
  ): Promise<CarbonParameters> {
    const resolved = await this.resolveEffectiveParameters(farmId, dto);

    const saved = await this.prisma.carbonConfig.upsert({
      where: { farmId },
      create: {
        farmId,
        calculationMethod: resolved.calculationMethod,
        carbonEquationId: resolved.carbonEquationId,
        speciesPreset: resolved.speciesPreset,
        woodDensityTM3: resolved.woodDensityTM3,
        biomassExpansionFactor: resolved.biomassExpansionFactor,
        rootToShootRatio: resolved.rootToShootRatio,
        carbonFraction: resolved.carbonFraction,
        excludeDeadAndFailed: resolved.excludeDeadAndFailed,
        bufferPercent: resolved.bufferPercent,
        creditPriceBrl: resolved.creditPriceBrl,
      },
      update: {
        calculationMethod: resolved.calculationMethod,
        carbonEquationId: resolved.carbonEquationId,
        speciesPreset: resolved.speciesPreset,
        woodDensityTM3: resolved.woodDensityTM3,
        biomassExpansionFactor: resolved.biomassExpansionFactor,
        rootToShootRatio: resolved.rootToShootRatio,
        carbonFraction: resolved.carbonFraction,
        excludeDeadAndFailed: resolved.excludeDeadAndFailed,
        bufferPercent: resolved.bufferPercent,
        creditPriceBrl: resolved.creditPriceBrl,
      },
      include: { carbonEquation: true },
    });

    await this.auditService.create(AuditAction.UPDATE, AuditEntity.CARBON_CONFIG, actor.id, {
      farmId,
      speciesPreset: saved.speciesPreset,
      calculationMethod: saved.calculationMethod,
      bufferPercent: saved.bufferPercent,
      creditPriceBrl: saved.creditPriceBrl,
    });

    return {
      calculationMethod: saved.calculationMethod,
      carbonEquationId: saved.carbonEquationId,
      carbonEquationName: saved.carbonEquation?.name ?? null,
      carbonEquationModelType: saved.carbonEquation?.modelType ?? null,
      speciesPreset: saved.speciesPreset,
      woodDensityTM3: saved.woodDensityTM3,
      biomassExpansionFactor: saved.biomassExpansionFactor,
      rootToShootRatio: saved.rootToShootRatio,
      carbonFraction: saved.carbonFraction,
      excludeDeadAndFailed: saved.excludeDeadAndFailed,
      bufferPercent: saved.bufferPercent,
      creditPriceBrl: saved.creditPriceBrl,
    };
  }

  async resetFarmConfig(actor: User, farmId: string): Promise<CarbonParameters> {
    await this.ensureFarmExists(farmId);

    await this.prisma.carbonConfig.deleteMany({ where: { farmId } });

    await this.auditService.create(AuditAction.UPDATE, AuditEntity.CARBON_CONFIG, actor.id, {
      farmId,
      action: 'RESET_IPCC_DEFAULT',
    });

    return {
      ...DEFAULT_CARBON_CONFIG,
      carbonEquationName: null,
      carbonEquationModelType: null,
    };
  }

  // =========================================================================
  // Cálculo Integrado de Estoque de Carbono e Créditos (UC43)
  // =========================================================================

  private calculateAllometricAbovegroundBiomassT(
    modelType: CarbonEquationModelType,
    beta0: number | null,
    beta1: number | null,
    beta2: number | null,
    woodDensityTM3: number,
    dapCm: number,
    heightM: number,
  ): number {
    if (dapCm <= 0 || heightM <= 0) return 0;

    let agbKg = 0;
    switch (modelType) {
      case CarbonEquationModelType.BIOMASS_SCHUMACHER_HALL: {
        if (beta0 == null || beta1 == null || beta2 == null) {
          throw new BadRequestException(CARBON_MESSAGES.MSG_C08);
        }
        agbKg = Math.exp(beta0 + beta1 * Math.log(dapCm) + beta2 * Math.log(heightM));
        break;
      }
      case CarbonEquationModelType.BIOMASS_SPURR: {
        if (beta0 == null || beta1 == null) {
          throw new BadRequestException('Coeficientes inválidos na equação de biomassa Spurr.');
        }
        agbKg = Math.max(0, beta0 + beta1 * (dapCm ** 2 * heightM));
        break;
      }
      case CarbonEquationModelType.BIOMASS_CHAVE_2014: {
        const a = beta0 ?? CHAVE_2014_DEFAULTS.beta0;
        const b = beta1 ?? CHAVE_2014_DEFAULTS.beta1;
        agbKg = a * Math.pow(woodDensityTM3 * dapCm ** 2 * heightM, b);
        break;
      }
    }

    if (!Number.isFinite(agbKg) || agbKg < 0) return 0;
    return agbKg / 1000;
  }

  async calculatePlotCarbon(
    farmId: string,
    plotId: string,
    dto: CalculateCarbonDto = {},
    options: CalculateCarbonOptions = {},
  ): Promise<CarbonCalculationResult> {
    const { enforceCompletionRules = true } = options;
    const params = await this.resolveEffectiveParameters(farmId, dto);

    // Reutiliza integralmente o ProcessingService da v1.2.0 (incluindo validação e Näslund)
    const processing = await this.processingService.processPlot(
      plotId,
      {
        equationId: dto.equationId,
        equation: dto.equation,
        includeTreesInResult: true,
      },
      farmId,
      {
        finalizePlot: false,
        enforceCompletionRules,
      },
    );

    const directEquation =
      params.calculationMethod === CarbonCalculationMethod.DIRECT_ALLOMETRIC &&
      params.carbonEquationId
        ? await this.findCarbonEquation(params.carbonEquationId)
        : null;

    // Caso a equação volumétrica usada tenha sido HUSCH (que não roda Näslund no ProcessingService)
    // mas o método alométrico direto precise de altura estimada, aplicamos Näslund como fallback.
    const allTreesRaw = processing.subPlots.flatMap((sp) => sp.trees ?? []);
    let fallbackNaslund: { a: number; b: number } | null = null;
    if (directEquation && allTreesRaw.some((t) => t.heightM == null || t.heightM <= 0)) {
      try {
        fallbackNaslund = this.hypsometricService.fitNaslundModel(
          allTreesRaw.map((t) => ({ diameterDapCm: t.diameterDapCm, height: t.heightM })),
        );
      } catch {
        fallbackNaslund = null;
      }
    }

    let totalTrees = 0;
    let eligibleTrees = 0;
    let excludedDeadOrFailedTrees = 0;
    let invalidTrees = 0;
    const measuredHeights = processing.heightSummary.measured;
    let estimatedHeights = processing.heightSummary.estimated;
    let missingHeights = processing.heightSummary.missing;

    const subPlotsResults: CarbonSubPlotResult[] = [];

    for (const sp of processing.subPlots) {
      const trees = sp.trees ?? [];
      let spEligible = 0;
      let spExcluded = 0;
      let spEstimatedHeights = 0;
      let spVolumeM3 = 0;
      let spAgbT = 0;
      let spBgbT = 0;
      let spTotalBiomassT = 0;
      let spCarbonT = 0;
      let spCo2eT = 0;

      for (const tree of trees) {
        totalTrees += 1;

        let effectiveHeightM = tree.heightM;
        let effectiveHeightSource = tree.heightSource;

        if ((effectiveHeightM == null || effectiveHeightM <= 0) && fallbackNaslund) {
          try {
            effectiveHeightM = this.hypsometricService.estimateHeight(
              tree.diameterDapCm,
              fallbackNaslund.a,
              fallbackNaslund.b,
            );
            effectiveHeightSource = 'ESTIMATED';
            estimatedHeights += 1;
            missingHeights = Math.max(0, missingHeights - 1);
          } catch {
            // Mantém sem altura caso estimativa seja inválida
          }
        }

        if (effectiveHeightSource === 'ESTIMATED') {
          spEstimatedHeights += 1;
        }

        const isDeadOrFailed =
          tree.quality === TreeQuality.MORTA || tree.quality === TreeQuality.FALHA;

        if (params.excludeDeadAndFailed && isDeadOrFailed) {
          excludedDeadOrFailedTrees += 1;
          spExcluded += 1;
          continue;
        }

        let agbT = 0;

        if (directEquation) {
          if (tree.diameterDapCm <= 0 || effectiveHeightM == null || effectiveHeightM <= 0) {
            invalidTrees += 1;
            continue;
          }
          agbT = this.calculateAllometricAbovegroundBiomassT(
            directEquation.modelType,
            directEquation.beta0,
            directEquation.beta1,
            directEquation.beta2,
            params.woodDensityTM3,
            tree.diameterDapCm,
            effectiveHeightM,
          );
          spVolumeM3 += tree.volumeM3;
        } else {
          if (!tree.isValid || tree.volumeM3 <= 0) {
            invalidTrees += 1;
            continue;
          }
          agbT = tree.volumeM3 * params.woodDensityTM3 * params.biomassExpansionFactor;
          spVolumeM3 += tree.volumeM3;
        }

        const bgbT = agbT * params.rootToShootRatio;
        const treeBiomassT = agbT + bgbT;
        const treeCarbonT = treeBiomassT * params.carbonFraction;
        const treeCo2eT = treeCarbonT * CO2_TO_C_RATIO;

        eligibleTrees += 1;
        spEligible += 1;
        spAgbT += agbT;
        spBgbT += bgbT;
        spTotalBiomassT += treeBiomassT;
        spCarbonT += treeCarbonT;
        spCo2eT += treeCo2eT;
      }

      const expansionFactor = 10000 / sp.areaM2;
      const biomassPerHaT = spTotalBiomassT * expansionFactor;
      const carbonPerHaTC = spCarbonT * expansionFactor;
      const co2EquivalentPerHaT = spCo2eT * expansionFactor;
      const eligibleCreditsPerHa = co2EquivalentPerHaT * (1 - params.bufferPercent / 100);

      subPlotsResults.push({
        id: sp.id,
        name: sp.name,
        areaM2: sp.areaM2,
        totalTrees: trees.length,
        eligibleTrees: spEligible,
        excludedTrees: spExcluded,
        estimatedHeights: spEstimatedHeights,
        volumeM3: spVolumeM3,
        abovegroundBiomassT: spAgbT,
        belowgroundBiomassT: spBgbT,
        totalBiomassT: spTotalBiomassT,
        carbonStockTC: spCarbonT,
        co2EquivalentT: spCo2eT,
        biomassPerHaT,
        carbonPerHaTC,
        co2EquivalentPerHaT,
        eligibleCreditsPerHa,
      });
    }

    const totalSubPlots = subPlotsResults.length;
    const sampleVolumeM3 = subPlotsResults.reduce((sum, sp) => sum + sp.volumeM3, 0);
    const sampleAbovegroundBiomassT = subPlotsResults.reduce(
      (sum, sp) => sum + sp.abovegroundBiomassT,
      0,
    );
    const sampleBelowgroundBiomassT = subPlotsResults.reduce(
      (sum, sp) => sum + sp.belowgroundBiomassT,
      0,
    );
    const sampleTotalBiomassT = subPlotsResults.reduce((sum, sp) => sum + sp.totalBiomassT, 0);
    const sampleCarbonStockTC = subPlotsResults.reduce((sum, sp) => sum + sp.carbonStockTC, 0);
    const sampleCo2EquivalentT = subPlotsResults.reduce((sum, sp) => sum + sp.co2EquivalentT, 0);

    const meanBiomassPerHaT =
      totalSubPlots > 0
        ? subPlotsResults.reduce((sum, sp) => sum + sp.biomassPerHaT, 0) / totalSubPlots
        : 0;
    const meanAbovegroundPerHaT =
      totalSubPlots > 0
        ? subPlotsResults.reduce(
            (sum, sp) => sum + sp.abovegroundBiomassT * (10000 / sp.areaM2),
            0,
          ) / totalSubPlots
        : 0;
    const meanBelowgroundPerHaT =
      totalSubPlots > 0
        ? subPlotsResults.reduce(
            (sum, sp) => sum + sp.belowgroundBiomassT * (10000 / sp.areaM2),
            0,
          ) / totalSubPlots
        : 0;
    const meanCarbonPerHaTC =
      totalSubPlots > 0
        ? subPlotsResults.reduce((sum, sp) => sum + sp.carbonPerHaTC, 0) / totalSubPlots
        : 0;
    const meanCo2EquivalentPerHaT =
      totalSubPlots > 0
        ? subPlotsResults.reduce((sum, sp) => sum + sp.co2EquivalentPerHaT, 0) / totalSubPlots
        : 0;

    const plotAreaHa = processing.context.plotAreaHa ?? null;
    const hasArea = plotAreaHa != null && plotAreaHa > 0;

    const estimatedTotalBiomassT = hasArea ? meanBiomassPerHaT * plotAreaHa : null;
    const estimatedTotalAbovegroundBiomassT = hasArea ? meanAbovegroundPerHaT * plotAreaHa : null;
    const estimatedTotalBelowgroundBiomassT = hasArea ? meanBelowgroundPerHaT * plotAreaHa : null;
    const estimatedTotalCarbonTC = hasArea ? meanCarbonPerHaTC * plotAreaHa : null;
    const estimatedTotalCo2eT = hasArea ? meanCo2EquivalentPerHaT * plotAreaHa : null;
    const eligibleCreditsTco2e =
      estimatedTotalCo2eT != null ? estimatedTotalCo2eT * (1 - params.bufferPercent / 100) : null;
    const estimatedRevenueBrl =
      eligibleCreditsTco2e != null ? eligibleCreditsTco2e * params.creditPriceBrl : null;

    return {
      context: {
        farmId,
        farmName: processing.context.farmName ?? '',
        plotId,
        plotName: processing.context.plotName,
        plotAreaHa,
        volumetricEquationName: processing.context.equationUsed.name,
        parameters: params,
        calculatedAt: new Date().toISOString(),
      },
      heightSummary: {
        measured: measuredHeights,
        estimated: estimatedHeights,
        missing: missingHeights,
      },
      hypsometricWarnings: processing.hypsometricWarnings ?? [],
      totals: {
        totalSubPlotsSampled: totalSubPlots,
        totalTrees,
        eligibleTrees,
        excludedDeadOrFailedTrees,
        invalidTrees,
        sampleVolumeM3,
        sampleAbovegroundBiomassT,
        sampleBelowgroundBiomassT,
        sampleTotalBiomassT,
        sampleCarbonStockTC,
        sampleCo2EquivalentT,
        meanBiomassPerHaT,
        meanCarbonPerHaTC,
        meanCo2EquivalentPerHaT,
        estimatedTotalBiomassT,
        estimatedTotalAbovegroundBiomassT,
        estimatedTotalBelowgroundBiomassT,
        estimatedTotalCarbonTC,
        estimatedTotalCo2eT,
        eligibleCreditsTco2e,
        estimatedRevenueBrl,
      },
      subPlots: subPlotsResults,
    };
  }

  // =========================================================================
  // Gestão de Cenários de Simulação de Carbono (UC44 & UC45)
  // =========================================================================

  async listScenarios(farmId: string, plotId: string) {
    await this.ensureFarmExists(farmId);

    return this.prisma.carbonScenario.findMany({
      where: { farmId, plotId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createScenario(actor: User, farmId: string, plotId: string, dto: CreateCarbonScenarioDto) {
    const name = dto.name?.trim();
    if (!name) {
      throw new BadRequestException(CARBON_MESSAGES.MSG_C09);
    }

    const existing = await this.prisma.carbonScenario.findFirst({
      where: { plotId, name },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException(CARBON_MESSAGES.MSG_C10);
    }

    const calc = await this.calculatePlotCarbon(farmId, plotId, dto, {
      enforceCompletionRules: true,
    });

    const p = calc.context.parameters;
    const t = calc.totals;

    const created = await this.prisma.carbonScenario.create({
      data: {
        name,
        notes: dto.notes?.trim() || null,
        farmId,
        plotId,
        createdById: actor.id,
        calculationMethod: p.calculationMethod,
        carbonEquationName: p.carbonEquationName,
        volumetricEquationName: calc.context.volumetricEquationName,
        speciesPreset: p.speciesPreset,
        woodDensityTM3: p.woodDensityTM3,
        biomassExpansionFactor: p.biomassExpansionFactor,
        rootToShootRatio: p.rootToShootRatio,
        carbonFraction: p.carbonFraction,
        excludeDeadAndFailed: p.excludeDeadAndFailed,
        bufferPercent: p.bufferPercent,
        creditPriceBrl: p.creditPriceBrl,
        eligibleTrees: t.eligibleTrees,
        totalTrees: t.totalTrees,
        excludedTrees: t.excludedDeadOrFailedTrees,
        measuredHeights: calc.heightSummary.measured,
        estimatedHeights: calc.heightSummary.estimated,
        missingHeights: calc.heightSummary.missing,
        totalVolumeM3: t.sampleVolumeM3,
        abovegroundBiomassT: t.estimatedTotalAbovegroundBiomassT ?? t.sampleAbovegroundBiomassT,
        belowgroundBiomassT: t.estimatedTotalBelowgroundBiomassT ?? t.sampleBelowgroundBiomassT,
        totalBiomassT: t.estimatedTotalBiomassT ?? t.sampleTotalBiomassT,
        carbonStockTC: t.estimatedTotalCarbonTC ?? t.sampleCarbonStockTC,
        co2EquivalentT: t.estimatedTotalCo2eT ?? t.sampleCo2EquivalentT,
        co2EquivalentPerHa: t.meanCo2EquivalentPerHaT,
        eligibleCreditsTco2e: t.eligibleCreditsTco2e ?? 0,
        estimatedRevenueBrl: t.estimatedRevenueBrl ?? 0,
      },
    });

    await this.auditService.create(AuditAction.CREATE, AuditEntity.CARBON_SCENARIO, actor.id, {
      scenarioId: created.id,
      name: created.name,
      farmId,
      plotId,
      eligibleCreditsTco2e: created.eligibleCreditsTco2e,
    });

    return created;
  }

  async deleteScenario(actor: User, scenarioId: string) {
    const existing = await this.prisma.carbonScenario.findUnique({
      where: { id: scenarioId },
    });

    if (!existing) {
      throw new NotFoundException('Cenário de carbono não encontrado.');
    }

    await this.prisma.carbonScenario.delete({ where: { id: scenarioId } });

    await this.auditService.create(AuditAction.DELETE, AuditEntity.CARBON_SCENARIO, actor.id, {
      scenarioId,
      name: existing.name,
      farmId: existing.farmId,
      plotId: existing.plotId,
    });

    return { message: CARBON_MESSAGES.MSG_C18 };
  }

  // =========================================================================
  // Consolidação de Carbono para o Dashboard da Fazenda (UC46)
  // =========================================================================

  async calculateFarmCarbonSummary(farmId: string): Promise<FarmCarbonDashboardSummary> {
    const config = await this.getFarmConfig(farmId);

    const farm = await this.prisma.farm.findUnique({
      where: { id: farmId },
      select: {
        id: true,
        plots: {
          orderBy: { name: 'asc' },
          select: { id: true, name: true, areaHa: true },
        },
      },
    });

    if (!farm) {
      throw new NotFoundException(`Fazenda com ID ${farmId} não encontrada.`);
    }

    const activeVolumetric = await this.prisma.volumetricEquation.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    });

    const byPlot: PlotCarbonDashboardItem[] = [];

    for (const plot of farm.plots) {
      try {
        const calc = await this.calculatePlotCarbon(
          farmId,
          plot.id,
          { equationId: activeVolumetric?.id },
          { enforceCompletionRules: false },
        );

        byPlot.push({
          plotId: plot.id,
          plotName: plot.name,
          areaHa: plot.areaHa,
          carbonStockTC: calc.totals.estimatedTotalCarbonTC,
          co2EquivalentT: calc.totals.estimatedTotalCo2eT,
          eligibleCreditsTco2e: calc.totals.eligibleCreditsTco2e,
          estimatedRevenueBrl: calc.totals.estimatedRevenueBrl,
          error: null,
        });
      } catch (err) {
        if (err instanceof BadRequestException || err instanceof NotFoundException) {
          byPlot.push({
            plotId: plot.id,
            plotName: plot.name,
            areaHa: plot.areaHa,
            carbonStockTC: null,
            co2EquivalentT: null,
            eligibleCreditsTco2e: null,
            estimatedRevenueBrl: null,
            error: err.message,
          });
        } else {
          throw err;
        }
      }
    }

    const validPlots = byPlot.filter((item) => item.co2EquivalentT !== null);
    const totalAreaWithCarbon = validPlots.reduce((sum, item) => sum + item.areaHa, 0);

    const totalCarbonStockTC = validPlots.reduce((sum, item) => sum + (item.carbonStockTC ?? 0), 0);
    const totalCo2EquivalentT = validPlots.reduce(
      (sum, item) => sum + (item.co2EquivalentT ?? 0),
      0,
    );
    const totalEligibleCreditsTco2e = validPlots.reduce(
      (sum, item) => sum + (item.eligibleCreditsTco2e ?? 0),
      0,
    );
    const totalEstimatedRevenueBrl = validPlots.reduce(
      (sum, item) => sum + (item.estimatedRevenueBrl ?? 0),
      0,
    );
    const totalBiomassT =
      config.carbonFraction > 0 ? totalCarbonStockTC / config.carbonFraction : 0;

    return {
      totalPlots: farm.plots.length,
      plotsWithCarbon: validPlots.length,
      isCarbonTotalPartial: validPlots.length < farm.plots.length,
      totalBiomassT,
      totalCarbonStockTC,
      totalCo2EquivalentT,
      meanCo2EquivalentPerHa:
        totalAreaWithCarbon > 0 ? totalCo2EquivalentT / totalAreaWithCarbon : 0,
      totalEligibleCreditsTco2e,
      totalEstimatedRevenueBrl,
      config,
      byPlot,
    };
  }
}
