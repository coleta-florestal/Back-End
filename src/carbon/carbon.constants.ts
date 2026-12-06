import { CarbonCalculationMethod, CarbonSpeciesPreset } from 'src/generated/prisma/enums';

export const CO2_TO_C_RATIO = 44 / 12;

export const CARBON_MESSAGES = {
  MSG_C01: 'A densidade básica da madeira deve estar entre 0,10 e 1,50 t/m³.',
  MSG_C02: 'O fator de expansão de biomassa (BEF) deve estar entre 1,00 e 3,00.',
  MSG_C03: 'A razão raiz/parte aérea (R) deve estar entre 0,00 e 1,00.',
  MSG_C04: 'A fração de carbono deve estar entre 0,30 e 0,60.',
  MSG_C05: 'A reserva técnica (buffer) deve estar entre 0% e 50%.',
  MSG_C06: 'O preço unitário do crédito de carbono deve ser maior que zero.',
  MSG_C07: 'Informe o nome da equação de biomassa e carbono.',
  MSG_C08: 'O modelo Schumacher & Hall (Biomassa) exige o coeficiente β₂.',
  MSG_C09: 'Informe um nome para o cenário de carbono.',
  MSG_C10: 'Já existe um cenário salvo com este nome neste talhão.',
  MSG_C11: 'Selecione dois cenários diferentes para comparar.',
  MSG_C12: 'Salve ao menos dois cenários neste talhão para habilitar a comparação.',
  MSG_C13: 'Nenhuma parcela concluída para estimativa de carbono nesta fazenda.',
  MSG_C14: 'Não foi possível carregar os indicadores de carbono desta fazenda.',
  MSG_C15: 'Apenas administradores podem gerenciar equações e parâmetros padrão de carbono.',
  MSG_C16: 'Parâmetros padrão de carbono salvos com sucesso.',
  MSG_C17: 'Cenário de carbono salvo com sucesso.',
  MSG_C18: 'Cenário de carbono excluído com sucesso.',
  MSG_C19: 'Equação de biomassa e carbono cadastrada com sucesso.',
  MSG_C20: 'Equação de biomassa e carbono removida com sucesso.',
} as const;

export interface CarbonPresetValues {
  label: string;
  woodDensityTM3: number;
  biomassExpansionFactor: number;
  rootToShootRatio: number;
  carbonFraction: number;
}

export const CARBON_SPECIES_PRESETS: Record<CarbonSpeciesPreset, CarbonPresetValues> = {
  [CarbonSpeciesPreset.EUCALYPTUS_IPCC]: {
    label: 'Eucalyptus spp. (Padrão IPCC)',
    woodDensityTM3: 0.5,
    biomassExpansionFactor: 1.2,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
  [CarbonSpeciesPreset.EUCALYPTUS_GRANDIS]: {
    label: 'Eucalyptus grandis',
    woodDensityTM3: 0.48,
    biomassExpansionFactor: 1.22,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
  [CarbonSpeciesPreset.EUCALYPTUS_UROPHYLLA]: {
    label: 'Eucalyptus urophylla',
    woodDensityTM3: 0.55,
    biomassExpansionFactor: 1.18,
    rootToShootRatio: 0.22,
    carbonFraction: 0.47,
  },
  [CarbonSpeciesPreset.CUSTOM]: {
    label: 'Personalizado',
    woodDensityTM3: 0.5,
    biomassExpansionFactor: 1.2,
    rootToShootRatio: 0.24,
    carbonFraction: 0.47,
  },
};

export const DEFAULT_CARBON_CONFIG = {
  calculationMethod: CarbonCalculationMethod.VOLUME_IPCC,
  carbonEquationId: null as string | null,
  speciesPreset: CarbonSpeciesPreset.EUCALYPTUS_IPCC,
  woodDensityTM3: 0.5,
  biomassExpansionFactor: 1.2,
  rootToShootRatio: 0.24,
  carbonFraction: 0.47,
  excludeDeadAndFailed: true,
  bufferPercent: 20,
  creditPriceBrl: 50,
};

export const CHAVE_2014_DEFAULTS = {
  beta0: 0.0673,
  beta1: 0.976,
};
