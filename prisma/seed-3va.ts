import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';
import { PrismaClient } from '../src/generated/prisma/client';
import {
  AccountStatus,
  CarbonEquationModelType,
  EquationType,
  PlotStatus,
  Role,
  SubPlotStatus,
  TreeQuality,
  UserStatus,
} from '../src/generated/prisma/enums';

export const SEED_3VA_IDS = {
  adminId: '30000000-0000-4000-8000-000000000001',
  userId: '30000000-0000-4000-8000-000000000002',
  superAdminId: '30000000-0000-4000-8000-000000000003',
  volSchumacherId: '31000000-0000-4000-8000-000000000001',
  volHuschId: '31000000-0000-4000-8000-000000000002',
  carbSchumacherId: '32000000-0000-4000-8000-000000000001',
  carbChaveId: '32000000-0000-4000-8000-000000000002',
  farmEucaliptoId: '33000000-0000-4000-8000-000000000001',
  farmSerraAltaId: '33000000-0000-4000-8000-000000000002',
  farmNovaId: '33000000-0000-4000-8000-000000000003',
  plotT01ClonalId: '34000000-0000-4000-8000-000000000001',
  plotT02PendenteId: '34000000-0000-4000-8000-000000000002',
  plotSerraT01Id: '34000000-0000-4000-8000-000000000003',
  plotNovaT01Id: '34000000-0000-4000-8000-000000000004',
};

async function main() {
  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await bcrypt.hash('Glupta3VA@2026', 8);

    const admin = await prisma.user.upsert({
      where: { email: 'admin.3va@glupta.local' },
      update: {
        name: 'Eng. João Victor (Admin 3VA)',
        role: Role.ADMIN,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
      create: {
        id: SEED_3VA_IDS.adminId,
        email: 'admin.3va@glupta.local',
        name: 'Eng. João Victor (Admin 3VA)',
        role: Role.ADMIN,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
    });

    const superAdmin = await prisma.user.upsert({
      where: { email: 'superadmin.3va@glupta.local' },
      update: {
        name: 'Super Admin Glupta (3VA)',
        role: Role.SUPER_ADMIN,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
      create: {
        id: SEED_3VA_IDS.superAdminId,
        email: 'superadmin.3va@glupta.local',
        name: 'Super Admin Glupta (3VA)',
        role: Role.SUPER_ADMIN,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
    });

    const user = await prisma.user.upsert({
      where: { email: 'coletor.3va@glupta.local' },
      update: {
        name: 'Coletor Campo (3VA)',
        role: Role.USER,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
      create: {
        id: SEED_3VA_IDS.userId,
        email: 'coletor.3va@glupta.local',
        name: 'Coletor Campo (3VA)',
        role: Role.USER,
        status: UserStatus.APPROVED,
        accountStatus: AccountStatus.ACTIVE,
        password: passwordHash,
      },
    });

    await prisma.validationSettings.upsert({
      where: { id: 1 },
      update: {
        minDapCm: 5,
        maxDapCm: 100,
        minHeightM: 2,
        maxHeightM: 60,
      },
      create: {
        id: 1,
        minDapCm: 5,
        maxDapCm: 100,
        minHeightM: 2,
        maxHeightM: 60,
      },
    });

    const huschDate = new Date('2026-11-01T10:00:00Z');
    const schumacherDate = new Date('2026-11-02T10:00:00Z');

    await prisma.volumetricEquation.upsert({
      where: { id: SEED_3VA_IDS.volHuschId },
      update: {
        name: 'Eucalyptus spp. — Husch (DAP)',
        modelType: EquationType.HUSCH,
        beta0: -8.9,
        beta1: 2.35,
        beta2: null,
        r2: 0.92,
        syx: 9.8,
        isActive: true,
        createdAt: huschDate,
      },
      create: {
        id: SEED_3VA_IDS.volHuschId,
        name: 'Eucalyptus spp. — Husch (DAP)',
        modelType: EquationType.HUSCH,
        beta0: -8.9,
        beta1: 2.35,
        beta2: null,
        r2: 0.92,
        syx: 9.8,
        isActive: true,
        createdAt: huschDate,
      },
    });

    await prisma.volumetricEquation.upsert({
      where: { id: SEED_3VA_IDS.volSchumacherId },
      update: {
        name: 'Eucalyptus spp. — Schumacher & Hall (Padrão)',
        modelType: EquationType.SCHUMACHER_HALL,
        beta0: -9.5,
        beta1: 1.85,
        beta2: 1.05,
        r2: 0.97,
        syx: 6.2,
        isActive: true,
        createdAt: schumacherDate,
      },
      create: {
        id: SEED_3VA_IDS.volSchumacherId,
        name: 'Eucalyptus spp. — Schumacher & Hall (Padrão)',
        modelType: EquationType.SCHUMACHER_HALL,
        beta0: -9.5,
        beta1: 1.85,
        beta2: 1.05,
        r2: 0.97,
        syx: 6.2,
        isActive: true,
        createdAt: schumacherDate,
      },
    });

    await prisma.carbonEquation.upsert({
      where: { id: SEED_3VA_IDS.carbSchumacherId },
      update: {
        name: 'Eucalyptus spp. — Schumacher & Hall Biomassa',
        modelType: CarbonEquationModelType.BIOMASS_SCHUMACHER_HALL,
        beta0: -2.45,
        beta1: 1.92,
        beta2: 0.88,
        r2: 0.96,
        syx: 7.4,
        isActive: true,
      },
      create: {
        id: SEED_3VA_IDS.carbSchumacherId,
        name: 'Eucalyptus spp. — Schumacher & Hall Biomassa',
        modelType: CarbonEquationModelType.BIOMASS_SCHUMACHER_HALL,
        beta0: -2.45,
        beta1: 1.92,
        beta2: 0.88,
        r2: 0.96,
        syx: 7.4,
        isActive: true,
      },
    });

    await prisma.carbonEquation.upsert({
      where: { id: SEED_3VA_IDS.carbChaveId },
      update: {
        name: 'Chave et al. (2014) — Pantropical',
        modelType: CarbonEquationModelType.BIOMASS_CHAVE_2014,
        beta0: 0.0673,
        beta1: 0.976,
        beta2: null,
        r2: 0.95,
        syx: 8.1,
        isActive: true,
      },
      create: {
        id: SEED_3VA_IDS.carbChaveId,
        name: 'Chave et al. (2014) — Pantropical',
        modelType: CarbonEquationModelType.BIOMASS_CHAVE_2014,
        beta0: 0.0673,
        beta1: 0.976,
        beta2: null,
        r2: 0.95,
        syx: 8.1,
        isActive: true,
      },
    });

    // Limpa fazendas 3VA anteriores para recriar em estado determinístico
    await prisma.farm.deleteMany({
      where: {
        id: {
          in: [SEED_3VA_IDS.farmEucaliptoId, SEED_3VA_IDS.farmSerraAltaId, SEED_3VA_IDS.farmNovaId],
        },
      },
    });

    // 1. Fazenda Eucalipto Verde
    await prisma.farm.create({
      data: {
        id: SEED_3VA_IDS.farmEucaliptoId,
        name: 'Fazenda Eucalipto Verde',
        address: 'Garanhuns, PE',
        description: 'Plantio clonal de Eucalyptus grandis x urophylla — base 3ª V.A.',
        ownerId: admin.id,
        userAccesses: {
          create: [{ userId: superAdmin.id }, { userId: admin.id }, { userId: user.id }],
        },
        plots: {
          create: [
            {
              id: SEED_3VA_IDS.plotT01ClonalId,
              name: 'Talhão T01 - Clonal Completo',
              areaHa: 12.5,
              description: '2 parcelas concluídas, 11 árvores medidas + 2 sem altura + 1 MORTA',
              status: PlotStatus.IN_PROGRESS,
              subPlots: {
                create: [
                  {
                    name: 'P01',
                    areaM2: 400,
                    targetTrees: 6,
                    status: SubPlotStatus.COMPLETED,
                    trees: {
                      create: [
                        {
                          name: 'A01',
                          diameterDapCm: 12.5,
                          height: 18.2,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A02',
                          diameterDapCm: 14.0,
                          height: 20.1,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A03',
                          diameterDapCm: 15.2,
                          height: 21.5,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A04',
                          diameterDapCm: 16.5,
                          height: 22.8,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A05',
                          diameterDapCm: 13.8,
                          height: 19.4,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A06',
                          diameterDapCm: 14.5,
                          height: null,
                          quality: TreeQuality.NORMAL,
                        },
                      ],
                    },
                  },
                  {
                    name: 'P02',
                    areaM2: 400,
                    targetTrees: 7,
                    status: SubPlotStatus.COMPLETED,
                    trees: {
                      create: [
                        {
                          name: 'A07',
                          diameterDapCm: 13.2,
                          height: 19.0,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A08',
                          diameterDapCm: 15.0,
                          height: 21.0,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A09',
                          diameterDapCm: 16.8,
                          height: 23.1,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A10',
                          diameterDapCm: 17.5,
                          height: 24.0,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A11',
                          diameterDapCm: 14.6,
                          height: 20.5,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A12',
                          diameterDapCm: 15.5,
                          height: null,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A13',
                          diameterDapCm: 14.0,
                          height: 20.0,
                          quality: TreeQuality.MORTA,
                        },
                      ],
                    },
                  },
                ],
              },
            },
            {
              id: SEED_3VA_IDS.plotT02PendenteId,
              name: 'Talhão T02 - Pendente',
              areaHa: 8.0,
              description: 'Talhão com coleta em aberto para validação de bloqueio',
              status: PlotStatus.IN_PROGRESS,
              subPlots: {
                create: [
                  {
                    name: 'P01',
                    areaM2: 400,
                    targetTrees: 5,
                    status: SubPlotStatus.OPEN,
                    trees: {
                      create: [
                        {
                          name: 'A01',
                          diameterDapCm: 11.8,
                          height: 16.5,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A02',
                          diameterDapCm: 12.4,
                          height: 17.2,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'A03',
                          diameterDapCm: 13.0,
                          height: 18.0,
                          quality: TreeQuality.NORMAL,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // 2. Fazenda Serra Alta
    await prisma.farm.create({
      data: {
        id: SEED_3VA_IDS.farmSerraAltaId,
        name: 'Fazenda Serra Alta',
        address: 'Vitória de Santo Antão, PE',
        description: 'Talhão maduro de Eucalyptus urophylla para comparação no Dashboard',
        ownerId: admin.id,
        userAccesses: {
          create: [{ userId: superAdmin.id }, { userId: admin.id }, { userId: user.id }],
        },
        plots: {
          create: [
            {
              id: SEED_3VA_IDS.plotSerraT01Id,
              name: 'Talhão T01 - Maduro',
              areaHa: 20.0,
              status: PlotStatus.IN_PROGRESS,
              subPlots: {
                create: [
                  {
                    name: 'P01',
                    areaM2: 500,
                    targetTrees: 6,
                    status: SubPlotStatus.COMPLETED,
                    trees: {
                      create: [
                        {
                          name: 'S01',
                          diameterDapCm: 18.0,
                          height: 24.5,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S02',
                          diameterDapCm: 19.2,
                          height: 25.8,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S03',
                          diameterDapCm: 20.1,
                          height: 26.4,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S04',
                          diameterDapCm: 17.5,
                          height: 23.9,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S05',
                          diameterDapCm: 21.0,
                          height: 27.5,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S06',
                          diameterDapCm: 18.8,
                          height: 25.0,
                          quality: TreeQuality.NORMAL,
                        },
                      ],
                    },
                  },
                  {
                    name: 'P02',
                    areaM2: 500,
                    targetTrees: 6,
                    status: SubPlotStatus.COMPLETED,
                    trees: {
                      create: [
                        {
                          name: 'S07',
                          diameterDapCm: 19.5,
                          height: 26.0,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S08',
                          diameterDapCm: 20.4,
                          height: 26.9,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S09',
                          diameterDapCm: 21.6,
                          height: 28.0,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S10',
                          diameterDapCm: 18.3,
                          height: 24.8,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S11',
                          diameterDapCm: 19.0,
                          height: 25.2,
                          quality: TreeQuality.NORMAL,
                        },
                        {
                          name: 'S12',
                          diameterDapCm: 20.8,
                          height: 27.1,
                          quality: TreeQuality.NORMAL,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    });

    // 3. Fazenda Nova Implantação
    await prisma.farm.create({
      data: {
        id: SEED_3VA_IDS.farmNovaId,
        name: 'Fazenda Nova Implantação',
        address: 'Caruaru, PE',
        description: 'Área recém-implantada sem parcelas concluídas',
        ownerId: admin.id,
        userAccesses: {
          create: [{ userId: superAdmin.id }, { userId: admin.id }, { userId: user.id }],
        },
        plots: {
          create: [
            {
              id: SEED_3VA_IDS.plotNovaT01Id,
              name: 'Talhão T01 - Sem Coleta',
              areaHa: 5.0,
              status: PlotStatus.NOT_STARTED,
              subPlots: {
                create: [
                  {
                    name: 'P01',
                    areaM2: 400,
                    targetTrees: 5,
                    status: SubPlotStatus.OPEN,
                  },
                ],
              },
            },
          ],
        },
      },
    });

    console.log('Seed 3VA concluído com sucesso.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('Erro no seed-3va:', err);
  process.exit(1);
});
