const { calculateProductivity, transitionState } = require('../src/services/batchService');

describe('[UNIDADE PURA] Serviço de Lotes - batchService', () => {

  test('TU-BATCH-01 | Produtividade: Unidades líquidas calculadas corretamente', () => {
    const batch = { startDate: '2026-05-01', endDate: '2026-05-11', totalUnits: 100, losses: [{ quantity: 15 }] };
    const res = calculateProductivity(batch);
    expect(res.netUnits).toBe(85);
  });

  test('TU-BATCH-01.1 | Produtividade: Taxa de rendimento (yieldRate) calculada corretamente', () => {
    const batch = { startDate: '2026-05-01', endDate: '2026-05-11', totalUnits: 100, losses: [{ quantity: 15 }] };
    const res = calculateProductivity(batch);
    expect(res.yieldRate).toBe(85.00);
  });

  test('TU-BATCH-01.2 | Produtividade: Desvio temporal calculado corretamente', () => {
    const batch = { startDate: '2026-05-01', endDate: '2026-05-11', plannedDays: 10 };
    const res = calculateProductivity(batch);
    expect(res.timeDeviation).toBe(0);
  });


  test('TU-BATCH-02 | Erro ao calcular produtividade de lote não encerrado (Regra de Negócio)', () => {
    const batch = { startDate: '2026-05-01T10:00:00Z', endDate: null };
    expect(() => {
      calculateProductivity(batch);
    }).toThrow(/não foi encerrado/);
  });

  test('TU-BATCH-03 | Transição de estado válida: ativo -> concluído (PE)', () => {
    const batch = { state: 'ativo' };
    const transitions = { 'ativo': ['concluído', 'comprometido'] };
    
    const res = transitionState(batch, 'concluído', transitions);
    expect(res.state).toBe('concluído');
    expect(res.endDate).toBeDefined();
  });

  test('TU-BATCH-04 | Transição de estado inválida: concluído -> ativo (PE)', () => {
    const batch = { state: 'concluído' };
    const transitions = { 'ativo': ['concluído'] };
    
    expect(() => {
      transitionState(batch, 'ativo', transitions);
    }).toThrow(/Transição inválida/);
  });

  // --- NOVOS TESTES EXAUSTIVOS (SPRINT 3) ---

  test('TU-BATCH-05 | Produtividade: Lote com 100% de perdas → yieldRate = 0', () => {
    const batch = {
      startDate: '2026-05-01T10:00:00Z', endDate: '2026-05-02T10:00:00Z',
      totalUnits: 100, losses: [{ quantity: 100 }]
    };
    const res = calculateProductivity(batch);
    expect(res.yieldRate).toBe(0);
  });

  test('TU-BATCH-06 | Produtividade: Lote sem perdas → yieldRate = 100', () => {
    const batch = {
      startDate: '2026-05-01T10:00:00Z', endDate: '2026-05-02T10:00:00Z',
      totalUnits: 50, losses: []
    };
    const res = calculateProductivity(batch);
    expect(res.yieldRate).toBe(100);
  });

  test('TU-BATCH-07 | Transição: ativo -> comprometido (PE)', () => {
    const batch = { state: 'ativo' };
    const transitions = { 'ativo': ['comprometido'] };
    const res = transitionState(batch, 'comprometido', transitions);
    expect(res.state).toBe('comprometido');
  });

});
