-- CreateEnum
CREATE TYPE "CarbonEquationModelType" AS ENUM ('BIOMASS_SCHUMACHER_HALL', 'BIOMASS_SPURR', 'BIOMASS_CHAVE_2014');

-- CreateEnum
CREATE TYPE "CarbonCalculationMethod" AS ENUM ('VOLUME_IPCC', 'DIRECT_ALLOMETRIC');

-- CreateEnum
CREATE TYPE "CarbonSpeciesPreset" AS ENUM ('EUCALYPTUS_IPCC', 'EUCALYPTUS_GRANDIS', 'EUCALYPTUS_UROPHYLLA', 'CUSTOM');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditEntity" ADD VALUE 'CARBON_EQUATION';
ALTER TYPE "AuditEntity" ADD VALUE 'CARBON_CONFIG';
ALTER TYPE "AuditEntity" ADD VALUE 'CARBON_SCENARIO';

-- CreateTable
CREATE TABLE "carbon_equations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "model_type" "CarbonEquationModelType" NOT NULL,
    "beta0" DOUBLE PRECISION,
    "beta1" DOUBLE PRECISION,
    "beta2" DOUBLE PRECISION,
    "r2" DOUBLE PRECISION,
    "syx" DOUBLE PRECISION,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carbon_equations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carbon_configs" (
    "id" TEXT NOT NULL,
    "farm_id" TEXT NOT NULL,
    "calculation_method" "CarbonCalculationMethod" NOT NULL DEFAULT 'VOLUME_IPCC',
    "carbon_equation_id" TEXT,
    "species_preset" "CarbonSpeciesPreset" NOT NULL DEFAULT 'EUCALYPTUS_IPCC',
    "wood_density_t_m3" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "biomass_expansion_factor" DOUBLE PRECISION NOT NULL DEFAULT 1.2,
    "root_to_shoot_ratio" DOUBLE PRECISION NOT NULL DEFAULT 0.24,
    "carbon_fraction" DOUBLE PRECISION NOT NULL DEFAULT 0.47,
    "exclude_dead_and_failed" BOOLEAN NOT NULL DEFAULT true,
    "buffer_percent" DOUBLE PRECISION NOT NULL DEFAULT 20,
    "credit_price_brl" DOUBLE PRECISION NOT NULL DEFAULT 50,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "carbon_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "carbon_scenarios" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "notes" TEXT,
    "farm_id" TEXT NOT NULL,
    "plot_id" TEXT NOT NULL,
    "created_by_id" TEXT,
    "calculation_method" "CarbonCalculationMethod" NOT NULL,
    "carbon_equation_name" TEXT,
    "volumetric_equation_name" TEXT,
    "species_preset" "CarbonSpeciesPreset" NOT NULL,
    "wood_density_t_m3" DOUBLE PRECISION NOT NULL,
    "biomass_expansion_factor" DOUBLE PRECISION NOT NULL,
    "root_to_shoot_ratio" DOUBLE PRECISION NOT NULL,
    "carbon_fraction" DOUBLE PRECISION NOT NULL,
    "exclude_dead_and_failed" BOOLEAN NOT NULL,
    "buffer_percent" DOUBLE PRECISION NOT NULL,
    "credit_price_brl" DOUBLE PRECISION NOT NULL,
    "eligible_trees" INTEGER NOT NULL,
    "total_trees" INTEGER NOT NULL,
    "excluded_trees" INTEGER NOT NULL,
    "measured_heights" INTEGER NOT NULL,
    "estimated_heights" INTEGER NOT NULL,
    "missing_heights" INTEGER NOT NULL,
    "total_volume_m3" DOUBLE PRECISION NOT NULL,
    "aboveground_biomass_t" DOUBLE PRECISION NOT NULL,
    "belowground_biomass_t" DOUBLE PRECISION NOT NULL,
    "total_biomass_t" DOUBLE PRECISION NOT NULL,
    "carbon_stock_tc" DOUBLE PRECISION NOT NULL,
    "co2_equivalent_t" DOUBLE PRECISION NOT NULL,
    "co2_equivalent_per_ha" DOUBLE PRECISION NOT NULL,
    "eligible_credits_tco2e" DOUBLE PRECISION NOT NULL,
    "estimated_revenue_brl" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "carbon_scenarios_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "carbon_configs_farm_id_key" ON "carbon_configs"("farm_id");

-- CreateIndex
CREATE INDEX "carbon_scenarios_farm_id_plot_id_idx" ON "carbon_scenarios"("farm_id", "plot_id");

-- CreateIndex
CREATE UNIQUE INDEX "carbon_scenarios_plot_id_name_key" ON "carbon_scenarios"("plot_id", "name");

-- AddForeignKey
ALTER TABLE "carbon_configs" ADD CONSTRAINT "carbon_configs_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carbon_configs" ADD CONSTRAINT "carbon_configs_carbon_equation_id_fkey" FOREIGN KEY ("carbon_equation_id") REFERENCES "carbon_equations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carbon_scenarios" ADD CONSTRAINT "carbon_scenarios_farm_id_fkey" FOREIGN KEY ("farm_id") REFERENCES "farms"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carbon_scenarios" ADD CONSTRAINT "carbon_scenarios_plot_id_fkey" FOREIGN KEY ("plot_id") REFERENCES "plots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "carbon_scenarios" ADD CONSTRAINT "carbon_scenarios_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

