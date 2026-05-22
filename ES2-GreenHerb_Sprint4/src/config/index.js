module.exports = {
    JWT_SECRET: 'segredo-testes',
    JWT_EXPIRES_IN: '1h',
    PLAN_DEFAULTS: {
        cycleDays: { min: 1, max: 365 },
        temperature: { min: 15, max: 35 },
        humidity: { min: 30, max: 90 },
        luminosity: { min: 1000, max: 50000 }
    },
    IGNORE_JUSTIFICATION: { min: 10, max: 100 },
    BATCH_TRANSITIONS: {
        'ativo': ['concluído', 'comprometido']
    }
};

