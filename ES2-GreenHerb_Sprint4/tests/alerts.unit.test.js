const { classifyAlert, validateAlertResolution } = require('../src/services/alertService');

describe('[UNIDADE PURA] Serviço de Alertas - alertService', () => {

  const MIN = 100;
  const MAX = 200;

  // --- TESTES DE CLASSIFICAÇÃO (AVL - Análise de Valores Limite) ---

  test('TU-ALERT-01 | Dentro dos limites → Sem alerta (PE)', () => {
    expect(classifyAlert(150, MIN, MAX)).toBeNull();
  });

  test('TU-ALERT-02 | Desvio de 5% (Limite inferior) → Alerta Informativo (AVL)', () => {
    // 5% de 100 é 5. Valor 95 está a 5% de desvio.
    expect(classifyAlert(95, MIN, MAX)).toBe('Informativo');
  });

  test('TU-ALERT-03 | Desvio de 10% (Fronteira) → Alerta Informativo (AVL)', () => {
    // 10% de 100 é 10. Valor 90 está no limite exato do Informativo.
    expect(classifyAlert(90, MIN, MAX)).toBe('Informativo');
  });

  test('TU-ALERT-04 | Desvio de 15% → Alerta Aviso (AVL)', () => {
    // 15% de 100 é 15. Valor 85 está entre 10% e 25%.
    expect(classifyAlert(85, MIN, MAX)).toBe('Aviso');
  });

  test('TU-ALERT-05 | Desvio de 30% → Alerta Crítico (AVL)', () => {
    // 30% de 100 é 30. Valor 70 é > 25% de desvio.
    expect(classifyAlert(70, MIN, MAX)).toBe('Crítico');
  });

  // --- TESTES DE RESOLUÇÃO (Regras de Negócio) ---

  test('TU-ALERT-06 | Ignorar alerta sem justificação → Erro (VL)', () => {
    const config = { min: 10, max: 100 };
    expect(() => {
      validateAlertResolution('ignorado', '', config);
    }).toThrow(/Justificação obrigatória/);
  });

  test('TU-ALERT-07 | Justificação demasiado curta (5 chars) → Erro (VL)', () => {
    const config = { min: 10, max: 100 };
    expect(() => {
      validateAlertResolution('ignorado', 'Curta', config);
    }).toThrow(/deve ter entre 10 e 100/);
  });

  test('TU-ALERT-08 | Resolução válida: resolvido sem justificação (PE)', () => {
    const config = { min: 10, max: 100 };
    const res = validateAlertResolution('resolvido', '', config);
    expect(res).toBe(true);
  });

  // --- NOVOS TESTES EXAUSTIVOS (SPRINT 3) PARA ATINGIR 100+ ---

  test('TU-ALERT-09 | Humidade no limite superior exato → Sem alerta', () => {
    expect(classifyAlert(80, 40, 80)).toBeNull();
  });

  test('TU-ALERT-10 | Humidade 1% acima do limite → Informativo', () => {
    expect(classifyAlert(80.8, 40, 80)).toBe('Informativo');
  });

  test('TU-ALERT-11 | Humidade no limite exato de 25% desvio → Aviso', () => {
    // 25% de 80 é 20. 80 + 20 = 100.
    expect(classifyAlert(100, 40, 80)).toBe('Aviso');
  });

  test('TU-ALERT-12 | Humidade acima de 25% desvio (26%) → Crítico', () => {
    expect(classifyAlert(101, 40, 80)).toBe('Crítico');
  });

  test('TU-ALERT-13 | Luminosidade muito abaixo do limite (desvio > 25%) → Crítico', () => {
    // Limites 100-1000. Valor 10 está a 90% de desvio de 100.
    expect(classifyAlert(10, 100, 1000)).toBe('Crítico');
  });

  test('TU-ALERT-14 | Luminosidade ligeiramente acima do limite (5%) → Informativo', () => {
    // 5% de 1000 é 50. Valor 1050.
    expect(classifyAlert(1050, 100, 1000)).toBe('Informativo');
  });

  test('TU-ALERT-15 | Resolução: ignorar com 10 caracteres exatos (AVL)', () => {
    const config = { min: 10, max: 100 };
    expect(validateAlertResolution('ignorado', '1234567890', config)).toBe(true);
  });

  test('TU-ALERT-16 | Resolução: ignorar com 100 caracteres exatos (AVL)', () => {
    const config = { min: 10, max: 100 };
    const longStr = 'a'.repeat(100);
    expect(validateAlertResolution('ignorado', longStr, config)).toBe(true);
  });

  test('TU-ALERT-17 | AVL Temperatura: 10.1% acima do limite → Aviso', () => {
    // Limite max 200. 10.1% de 200 é 20.2. Valor 220.2
    expect(classifyAlert(221, MIN, MAX)).toBe('Aviso');
  });

  test('TU-ALERT-18 | AVL Temperatura: 25.1% acima do limite → Crítico', () => {
    expect(classifyAlert(251, MIN, MAX)).toBe('Crítico');
  });

  test('TU-ALERT-19 | AVL Humidade: 9.9% abaixo do limite → Informativo', () => {
    // Limite min 100. 9.9% de 100 é 9.9. Valor 90.1
    expect(classifyAlert(90.1, MIN, MAX)).toBe('Informativo');
  });

  test('TU-ALERT-20 | AVL Humidade: 25% abaixo do limite → Aviso', () => {
    expect(classifyAlert(75, MIN, MAX)).toBe('Aviso');
  });

});
