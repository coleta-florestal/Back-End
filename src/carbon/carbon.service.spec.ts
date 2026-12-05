import { BadRequestException, ConflictException } from '@nestjs/common';
import type { AuditService } from 'src/admin/audit/audit.service';
import type { User } from 'src/generated/prisma/client';
import {
  CarbonCalculationMethod,
  CarbonEquationModelType,
  EquationType,
  Role,
  TreeQuality,
} from 'src/generated/prisma/enums';
import type { PrismaService } from 'src/prisma/prisma.service';
import { HypsometricService } from 'src/processing/hypsometric.service';
import type { ProcessingService } from 'src/processing/processing.service';
import { CARBON_MESSAGES, CO2_TO_C_RATIO } from './carbon.constants';
import { CarbonService } from './carbon.service';

describe('CarbonService', () => {
  const actor = { id: 'user-1', role: Role.ADMIN } as User;

  function buildService(overrides?: {
    farmConfig?: Record<string, unknown> | null;
    carbonEquation?: Record<string, unknown> | null;
    existingScenario?: Record<string, unknown> | null;
    processingResult?: Record<string, unknown>;
    farmForDashboard?: Record<string, unknown>;
  }) {
    const prisma = {
      farm: {
        findUnique: jest.fn().mockResolvedValue(
          overrides?.farmForDashboard ?? {
            id: 'farm-1',
            name: 'Fazenda Eucalipto Verde',
            plots: [{ id: 'plot-1', name: 'Talhão T01', areaHa: 10 }],
          },
        ),
      },
      carbonConfig: {
        findUnique: jest.fn().mockResolvedValue(overrides?.farmConfig ?? null),
        upsert: jest.fn().mockImplementation(({ create }: { create: Record<string, unknown> }) =>
          Promise.resolve({
            ...create,
            carbonEquation: null,
          }),
        ),
        deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
      },
      carbonEquation: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn().mockResolvedValue(overrides?.carbonEquation ?? null),
        findFirst: jest.fn().mockResolvedValue(overrides?.carbonEquation ?? null),
        create: jest
          .fn()
          .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: 'ceq-1', ...data }),
          ),
        update: jest
          .fn()
          .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: 'ceq-1', ...data }),
          ),
        delete: jest.fn().mockResolvedValue({ id: 'ceq-1' }),
      },
      carbonScenario: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn().mockResolvedValue(overrides?.existingScenario ?? null),
        findUnique: jest.fn().mockResolvedValue(overrides?.existingScenario ?? null),
        create: jest
          .fn()
          .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
            Promise.resolve({ id: 'scen-1', ...data }),
          ),
        delete: jest.fn().mockResolvedValue({ id: 'scen-1' }),
      },
      volumetricEquation: {
        findFirst: jest.fn().mockResolvedValue({ id: 'veq-1' }),
      },
    };

    const defaultProcessingResult: Record<string, unknown> = overrides?.processingResult ?? {
      stage: 'COMPLETED',
      context: {
        farmId: 'farm-1',
        farmName: 'Fazenda Eucalipto Verde',
        plotId: 'plot-1',
        plotName: 'Talhão T01',
        plotAreaHa: 10,
        equationUsed: {
          id: 'veq-1',
          name: 'Schumacher & Hall',
          modelType: EquationType.SCHUMACHER_HALL,
          beta0: -9.5,
          beta1: 1.85,
          beta2: 1.05,
        },
        processedAt: new Date(),
      },
      heightSummary: { measured: 2, estimated: 1, missing: 0 },
      hypsometricWarnings: [],
      subPlots: [
        {
          id: 'sp-1',
          name: 'P01',
          areaM2: 400,
          treeCount: 3,
          validTreeCount: 3,
          totalVolumeM3: 0.4,
          volumePerHa: 10,
          totalBasalAreaM2: 0.05,
          basalAreaPerHa: 1.25,
          treesPerHa: 75,
          meanDapCm: 15,
          meanHeightM: 20,
          trees: [
            {
              id: 't1',
              name: 'A01',
              diameterDapCm: 15,
              heightM: 20,
              heightSource: 'MEASURED',
              quality: TreeQuality.NORMAL,
              volumeM3: 0.15,
              basalAreaM2: 0.017,
              isValid: true,
            },
            {
              id: 't2',
              name: 'A02',
              diameterDapCm: 14,
              heightM: 19.2,
              heightSource: 'ESTIMATED',
              quality: TreeQuality.NORMAL,
              volumeM3: 0.12,
              basalAreaM2: 0.015,
              isValid: true,
            },
            {
              id: 't3',
              name: 'A03',
              diameterDapCm: 14,
              heightM: 20,
              heightSource: 'MEASURED',
              quality: TreeQuality.MORTA,
              volumeM3: 0.13,
              basalAreaM2: 0.015,
              isValid: true,
            },
          ],
        },
      ],
    };

    const processingService = {
      processPlot: jest.fn().mockResolvedValue(defaultProcessingResult),
    };

    const auditService = {
      create: jest.fn().mockResolvedValue({}),
    };

    const hypsometricService = new HypsometricService();
    const service = new CarbonService(
      prisma as unknown as PrismaService,
      processingService as unknown as ProcessingService,
      hypsometricService,
      auditService as unknown as AuditService,
    );

    return { service, prisma, processingService, auditService };
  }

  it('calcula biomassa, tC, tCO2e, créditos pós-buffer e receita pelo método IPCC excluindo MORTA', async () => {
    const { service } = buildService();

    const res = await service.calculatePlotCarbon('farm-1', 'plot-1', {
      woodDensityTM3: 0.5,
      biomassExpansionFactor: 1.2,
      rootToShootRatio: 0.24,
      carbonFraction: 0.47,
      excludeDeadAndFailed: true,
      bufferPercent: 20,
      creditPriceBrl: 50,
    });

    // Volume elegível = 0.15 + 0.12 = 0.27 m³ (A03 MORTA excluída)
    expect(res.totals.eligibleTrees).toBe(2);
    expect(res.totals.excludedDeadOrFailedTrees).toBe(1);
    expect(res.heightSummary.estimated).toBe(1);

    const expectedAgb = 0.27 * 0.5 * 1.2; // 0.162 t
    const expectedBgb = expectedAgb * 0.24; // 0.03888 t
    const expectedTotalB = expectedAgb + expectedBgb; // 0.20088 t
    const expectedC = expectedTotalB * 0.47;
    const expectedCo2e = expectedC * CO2_TO_C_RATIO;

    expect(res.totals.sampleAbovegroundBiomassT).toBeCloseTo(expectedAgb, 6);
    expect(res.totals.sampleBelowgroundBiomassT).toBeCloseTo(expectedBgb, 6);
    expect(res.totals.sampleCarbonStockTC).toBeCloseTo(expectedC, 6);
    expect(res.totals.sampleCo2EquivalentT).toBeCloseTo(expectedCo2e, 6);

    // 400 m² => fator 25; plotAreaHa = 10 => x250 da amostra
    const expectedTotalCo2e = expectedCo2e * 25 * 10;
    const expectedCredits = expectedTotalCo2e * 0.8;
    expect(res.totals.estimatedTotalCo2eT).toBeCloseTo(expectedTotalCo2e, 5);
    expect(res.totals.eligibleCreditsTco2e).toBeCloseTo(expectedCredits, 5);
    expect(res.totals.estimatedRevenueBrl).toBeCloseTo(expectedCredits * 50, 4);
  });

  it('inclui árvore MORTA quando excludeDeadAndFailed=false', async () => {
    const { service } = buildService();
    const res = await service.calculatePlotCarbon('farm-1', 'plot-1', {
      excludeDeadAndFailed: false,
    });

    expect(res.totals.eligibleTrees).toBe(3);
    expect(res.totals.excludedDeadOrFailedTrees).toBe(0);
    expect(res.totals.sampleVolumeM3).toBeCloseTo(0.4, 6);
  });

  it('calcula via equação alométrica direta Chave (2014)', async () => {
    const { service } = buildService({
      carbonEquation: {
        id: 'ceq-chave',
        name: 'Chave 2014',
        modelType: CarbonEquationModelType.BIOMASS_CHAVE_2014,
        beta0: 0.0673,
        beta1: 0.976,
        beta2: null,
        isActive: true,
      },
    });

    const res = await service.calculatePlotCarbon('farm-1', 'plot-1', {
      calculationMethod: CarbonCalculationMethod.DIRECT_ALLOMETRIC,
      carbonEquationId: 'ceq-chave',
      woodDensityTM3: 0.5,
      rootToShootRatio: 0.24,
      carbonFraction: 0.47,
    });

    const agb1 = (0.0673 * Math.pow(0.5 * 15 ** 2 * 20, 0.976)) / 1000;
    const agb2 = (0.0673 * Math.pow(0.5 * 14 ** 2 * 19.2, 0.976)) / 1000;
    expect(res.totals.sampleAbovegroundBiomassT).toBeCloseTo(agb1 + agb2, 6);
  });

  it('valida limites biométricos e financeiros retornando mensagens literais exatas', async () => {
    const { service } = buildService();

    await expect(
      service.calculatePlotCarbon('farm-1', 'plot-1', { woodDensityTM3: 0 }),
    ).rejects.toThrow(CARBON_MESSAGES.MSG_C01);

    await expect(
      service.calculatePlotCarbon('farm-1', 'plot-1', { carbonFraction: 0.85 }),
    ).rejects.toThrow(CARBON_MESSAGES.MSG_C04);

    await expect(
      service.calculatePlotCarbon('farm-1', 'plot-1', { bufferPercent: 60 }),
    ).rejects.toThrow(CARBON_MESSAGES.MSG_C05);

    await expect(
      service.calculatePlotCarbon('farm-1', 'plot-1', { creditPriceBrl: 0 }),
    ).rejects.toThrow(CARBON_MESSAGES.MSG_C06);
  });

  it('exige nome e beta2 em equação Schumacher & Hall de Biomassa', async () => {
    const { service } = buildService();

    await expect(
      service.createCarbonEquation(actor, {
        name: '   ',
        modelType: CarbonEquationModelType.BIOMASS_SPURR,
        beta0: 1,
        beta1: 0.02,
      }),
    ).rejects.toThrow(new BadRequestException(CARBON_MESSAGES.MSG_C07));

    await expect(
      service.createCarbonEquation(actor, {
        name: 'Sem beta2',
        modelType: CarbonEquationModelType.BIOMASS_SCHUMACHER_HALL,
        beta0: -2.4,
        beta1: 1.9,
      }),
    ).rejects.toThrow(new BadRequestException(CARBON_MESSAGES.MSG_C08));
  });

  it('bloqueia cenário com nome vazio ou duplicado no mesmo talhão', async () => {
    const { service } = buildService({ existingScenario: { id: 'dup-1' } });

    await expect(service.createScenario(actor, 'farm-1', 'plot-1', { name: '' })).rejects.toThrow(
      new BadRequestException(CARBON_MESSAGES.MSG_C09),
    );

    await expect(
      service.createScenario(actor, 'farm-1', 'plot-1', { name: 'Cenário Base 2026' }),
    ).rejects.toThrow(new ConflictException(CARBON_MESSAGES.MSG_C10));
  });

  it('consolida resumo de carbono no Dashboard sem falhar quando talhão não tem parcela concluída', async () => {
    const { service, processingService } = buildService({
      farmForDashboard: {
        id: 'farm-1',
        name: 'Fazenda Eucalipto Verde',
        plots: [
          { id: 'plot-1', name: 'T01', areaHa: 10 },
          { id: 'plot-2', name: 'T02', areaHa: 8 },
        ],
      },
    });

    processingService.processPlot
      .mockResolvedValueOnce({
        stage: 'COMPLETED',
        context: {
          farmId: 'farm-1',
          farmName: 'Fazenda',
          plotId: 'plot-1',
          plotName: 'T01',
          plotAreaHa: 10,
          equationUsed: { name: 'Eq', modelType: EquationType.HUSCH, beta0: -8, beta1: 2 },
          processedAt: new Date(),
        },
        heightSummary: { measured: 1, estimated: 0, missing: 0 },
        hypsometricWarnings: [],
        subPlots: [
          {
            name: 'P01',
            areaM2: 400,
            trees: [
              {
                diameterDapCm: 15,
                heightM: 20,
                heightSource: 'MEASURED',
                quality: TreeQuality.NORMAL,
                volumeM3: 0.2,
                isValid: true,
              },
            ],
          },
        ],
      })
      .mockRejectedValueOnce(new BadRequestException('O talhão não possui parcelas concluídas.'));

    const summary = await service.calculateFarmCarbonSummary('farm-1');
    expect(summary.totalPlots).toBe(2);
    expect(summary.plotsWithCarbon).toBe(1);
    expect(summary.isCarbonTotalPartial).toBe(true);
    expect(summary.totalCo2EquivalentT).toBeGreaterThan(0);
    expect(summary.byPlot[1].error).toContain('parcelas concluídas');
  });
});
