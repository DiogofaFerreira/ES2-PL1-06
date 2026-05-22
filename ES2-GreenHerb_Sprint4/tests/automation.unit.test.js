const { decideAction } = require('../src/services/automationService');

describe('[UNIDADE PURA] Serviço de Automação - automationService', () => {

  test('TU-AUTO-01 | Modo Manual → Não deve executar ação automaticamente (PE)', () => {
    const rule = { mode: 'Manual', active: true };
    const res = decideAction(rule, { value: 25 });
    expect(res.shouldExecute).toBe(false);
    expect(res.reason).toBe('Modo Manual');
  });

  test('TU-AUTO-02 | Modo Automático + Regra Ativa + Medição → Deve executar (PE)', () => {
    const rule = { mode: 'Automático', active: true };
    const res = decideAction(rule, { value: 25 });
    expect(res.shouldExecute).toBe(true);
  });

  test('TU-AUTO-03 | Modo Automático mas Regra Inativa → Não executa (PE)', () => {
    const rule = { mode: 'Automático', active: false };
    const res = decideAction(rule, { value: 25 });
    expect(res.shouldExecute).toBe(false);
    expect(res.reason).toBe('Regra inativa');
  });

  test('TU-AUTO-04 | Modo Automático mas sem Medição recente → Não executa (PE)', () => {
    const rule = { mode: 'Automático', active: true };
    const res = decideAction(rule, null);
    expect(res.shouldExecute).toBe(false);
    expect(res.reason).toBe('Sem medição');
  });

});
