-- Seed default literature biomass/carbon equations for production environments (idempotent)
INSERT INTO "carbon_equations" (
    "id",
    "name",
    "model_type",
    "beta0",
    "beta1",
    "beta2",
    "r2",
    "syx",
    "is_active",
    "created_at",
    "updated_at"
)
VALUES
    (
        '32000000-0000-4000-8000-000000000001',
        'Eucalyptus spp. — Schumacher & Hall Biomassa',
        'BIOMASS_SCHUMACHER_HALL',
        -2.45,
        1.92,
        0.88,
        0.96,
        7.4,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        '32000000-0000-4000-8000-000000000002',
        'Chave et al. (2014) — Pantropical',
        'BIOMASS_CHAVE_2014',
        0.0673,
        0.976,
        NULL,
        0.95,
        8.1,
        true,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON CONFLICT ("id") DO NOTHING;
