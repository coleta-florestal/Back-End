import {
  CarbonCalculationMethod,
  CarbonEquationModelType,
  CarbonSpeciesPreset,
} from 'src/generated/prisma/enums';
import { HeightSummary } from 'src/processing/types/processing.types';

export interface CarbonParameters {
  calculationMethod: CarbonCalculationMethod;
  carbonEquationId: string | null;
  carbonEquationName: string | null;
  carbonEquationModelType: CarbonEquationModelType | null;
  speciesPreset: CarbonSpeciesPreset;
  woodDensityTM3: number;
  biomassExpansionFactor: number;
  rootToShootRatio: number;
  carbonFraction: number;
  excludeDeadAndFailed: boolean;
  bufferPercent: number;
  creditPriceBrl: number;
}

export interface CarbonSubPlotResult {
  id?: string;
  name: string;
  areaM2: number;
  totalTrees: number;
  eligibleTrees: number;
  excludedTrees: number;
  estimatedHeights: number;
  volumeM3: number;
  abovegroundBiomassT: number;
  belowgroundBiomassT: number;
  totalBiomassT: number;
  carbonStockTC: number;
  co2EquivalentT: number;
  biomassPerHaT: number;
  carbonPerHaTC: number;
  co2EquivalentPerHaT: number;
  eligibleCreditsPerHa: number;
}

export interface CarbonCalculationTotals {
  totalSubPlotsSampled: number;
  totalTrees: number;
  eligibleTrees: number;
  excludedDeadOrFailedTrees: number;
  invalidTrees: number;
  sampleVolumeM3: number;
  sampleAbovegroundBiomassT: number;
  sampleBelowgroundBiomassT: number;
  sampleTotalBiomassT: number;
  sampleCarbonStockTC: number;
  sampleCo2EquivalentT: number;
  meanBiomassPerHaT: number;
  meanCarbonPerHaTC: number;
  meanCo2EquivalentPerHaT: number;
  estimatedTotalBiomassT: number | null;
  estimatedTotalAbovegroundBiomassT: number | null;
  estimatedTotalBelowgroundBiomassT: number | null;
  estimatedTotalCarbonTC: number | null;
  estimatedTotalCo2eT: number | null;
  eligibleCreditsTco2e: number | null;
  estimatedRevenueBrl: number | null;
}

export interface CarbonCalculationResult {
  context: {
    farmId: string;
    farmName: string;
    plotId: string;
    plotName: string;
    plotAreaHa: number | null;
    volumetricEquationName: string;
    parameters: CarbonParameters;
    calculatedAt: string;
  };
  heightSummary: HeightSummary;
  hypsometricWarnings: string[];
  totals: CarbonCalculationTotals;
  subPlots: CarbonSubPlotResult[];
}

export interface PlotCarbonDashboardItem {
  plotId: string;
  plotName: string;
  areaHa: number;
  carbonStockTC: number | null;
  co2EquivalentT: number | null;
  eligibleCreditsTco2e: number | null;
  estimatedRevenueBrl: number | null;
  error: string | null;
}

export interface FarmCarbonDashboardSummary {
  totalPlots: number;
  plotsWithCarbon: number;
  isCarbonTotalPartial: boolean;
  totalBiomassT: number;
  totalCarbonStockTC: number;
  totalCo2EquivalentT: number;
  meanCo2EquivalentPerHa: number;
  totalEligibleCreditsTco2e: number;
  totalEstimatedRevenueBrl: number;
  config: CarbonParameters;
  byPlot: PlotCarbonDashboardItem[];
}
