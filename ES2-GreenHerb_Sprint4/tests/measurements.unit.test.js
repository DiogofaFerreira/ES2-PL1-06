const { recordMeasurement } = require('../src/services/measurementService');

describe('[UNIDADE PURA] Serviço de Medições - measurementService', () => {
  let mockAlerts, mockMeas, mockBatch, mockPlan;

  beforeEach(() => {
    mockAlerts = [];
    mockMeas = [];
    mockBatch = { id: 'b1' };
    mockPlan = {
      temperature: { min: 10, max: 30 },
      humidity: { min: 40, max: 80 },
      luminosity: { min: 100, max: 1000 }
    };
  });

  test('TU-MEAS-01 | Registar medição → Medição adicionada ao array', () => {
    const data = { type: 'temperatura', value: 20, recordedBy: 'u1' };
    recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(mockMeas).toHaveLength(1);
  });

  test('TU-MEAS-01.1 | Registar medição dentro dos limites → Não retorna alerta', () => {
    const data = { type: 'temperatura', value: 20, recordedBy: 'u1' };
    const res = recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(res.alert).toBeNull();
  });

  test('TU-MEAS-02 | Registar medição fora dos limites → Alerta retornado', () => {
    const data = { type: 'humidade', value: 10, recordedBy: 'u1' };
    const res = recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(res.alert).not.toBeNull();
  });

  test('TU-MEAS-02.1 | Registar medição fora dos limites → Alerta adicionado ao array global', () => {
    const data = { type: 'humidade', value: 10, recordedBy: 'u1' };
    recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(mockAlerts).toHaveLength(1);
  });


  // --- NOVOS TESTES EXAUSTIVOS (SPRINT 3) ---

  test('TU-MEAS-03 | Registar Temperatura Alta → Alerta de Temperatura', () => {
    const data = { type: 'temperatura', value: 40, recordedBy: 'u1' };
    const res = recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(res.alert.parameter).toBe('temperatura');
  });

  test('TU-MEAS-04 | Registar Luminosidade Baixa → Alerta de Luminosidade', () => {
    const data = { type: 'luminosidade', value: 50, recordedBy: 'u1' };
    const res = recordMeasurement(data, mockBatch, mockPlan, mockAlerts, mockMeas);
    expect(res.alert.parameter).toBe('luminosidade');
  });

});
