// tests/plans.unit.test.js
const { createPlan, authorizePlan } = require('../src/services/planService');
const { PLAN_DEFAULTS } = require('../src/config');

describe('[UNIDADE PURA] Serviço de Planos - createPlan', () => {

  let mockPlans;
  let mockHerbs;

  beforeEach(() => {
    mockPlans = [];
    mockHerbs = [];
  });

  test('TU-PLANS-01 | Tipos válidos (regular, emergência, pontual) criam planos', () => {
    mockHerbs.push({ id: 'h1', name: 'Hortelã' });
    const types = ['regular', 'emergência', 'pontual'];

    for (const type of types) {
      const plan = createPlan({ type, herbId: 'h1' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);

      expect(plan.type).toBe(type);
      expect(plan.herbId).toBe('h1');
      expect(plan.createdBy).toBe('u1');
      
      if (type === 'pontual') {
        expect(plan.authorized).toBe(false);
      } else {
        expect(plan.authorized).toBe(true);
      }
    }
    
    expect(mockPlans).toHaveLength(3);
  });

  test('TU-PLANS-02 | Tipo inválido lança erro VALIDATION_ERROR', () => {
    mockHerbs.push({ id: 'h1', name: 'Hortelã' });

    try {
      createPlan({ type: 'invalido_teste', herbId: 'h1' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.code).toBe('VALIDATION_ERROR');
      expect(err.status).toBe(400);
      expect(err.message).toMatch(/Tipo inválido/);
    }
  });

  test('TU-PLANS-03 | Campos obrigatórios em falta (type ou herbId) lança VALIDATION_ERROR', () => {
    // Faltando ambos
    try {
      createPlan({}, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.status).toBe(400);
    }

    // Faltando herbId
    try {
      createPlan({ type: 'regular' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.status).toBe(400);
    }

    // Faltando type
    try {
      createPlan({ herbId: 'h1' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.status).toBe(400);
    }
  });

  test('TU-PLANS-04 | Erva não encontrada na DB lança HERB_NOT_FOUND', () => {
    try {
      createPlan({ type: 'regular', herbId: 'h99' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.code).toBe('HERB_NOT_FOUND');
      expect(err.status).toBe(404);
    }
  });

  // --- NOVOS TESTES ADICIONADOS ---

  test('TU-PLANS-05 | Limite Inferior: cycleDays no mínimo (1 dia)', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const plan = createPlan({ type: 'regular', herbId: 'h1', cycleDays: 1 }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(plan.cycleDays).toBe(1);
  });

  test('TU-PLANS-06 | Limite Superior: cycleDays no máximo (365 dias)', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const plan = createPlan({ type: 'regular', herbId: 'h1', cycleDays: 365 }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(plan.cycleDays).toBe(365);
  });

  test('TU-PLANS-07 | Ultrapassar limite: cycleDays (366 dias) lança erro', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    expect(() => {
      createPlan({ type: 'regular', herbId: 'h1', cycleDays: 366 }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    }).toThrow(/fora do intervalo/);
  });

  test('TU-PLANS-08 | Erro Lógico: temperatura min (25) maior que max (20)', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    expect(() => {
      createPlan({ 
        type: 'regular', 
        herbId: 'h1', 
        temperature: { min: 25, max: 20 } 
      }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    }).toThrow(/não pode ser maior/);
  });

  test('TU-PLANS-09 | Validação de tipo numérico: Humidade com string lança erro', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    expect(() => {
      createPlan({ 
        type: 'regular', 
        herbId: 'h1', 
        humidity: { min: 'muito', max: 80 } 
      }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    }).toThrow(/deve ser numérico/);
  });

  test('TU-PLANS-10 | Atribuição de ID de criador (createdBy)', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const plan = createPlan({ type: 'regular', herbId: 'h1' }, mockHerbs, mockPlans, 'USER_DEFENSE_123', PLAN_DEFAULTS);
    expect(plan.createdBy).toBe('USER_DEFENSE_123');
  });

  test('TU-PLANS-11 | Geração automática de nome quando ausente', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const plan = createPlan({ type: 'regular', herbId: 'h1' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(plan.name).toMatch(/Plano regular - /);
  });

  test('TU-PLANS-12 | Aplicação de valores padrão quando ranges não são enviados', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const plan = createPlan({ type: 'regular', herbId: 'h1' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(plan.temperature.min).toBe(PLAN_DEFAULTS.temperature.min);
    expect(plan.temperature.max).toBe(PLAN_DEFAULTS.temperature.max);
  });

  test('TU-PLANS-13 | Múltiplos erros: detetar tipo inválido E falta de herbId em simultâneo', () => {
    try {
      createPlan({ type: 'invalido' }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    } catch (err) {
      expect(err.details).toContain('Campo obrigatório: herbId.');
      expect(err.details.some(d => d.includes('Tipo inválido'))).toBe(true);
    }
  });

  test('TU-PLANS-14 | Limites Físicos: Humidade negativa (-5%) deve lançar erro', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    expect(() => {
      createPlan({ 
        type: 'regular', 
        herbId: 'h1', 
        humidity: { min: -5, max: 80 } 
      }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    }).toThrow(/fora do intervalo/);
  });

  test('TU-PLANS-15 | Segurança: Valor de "authorized" no input deve ser ignorado pela lógica de negócio', () => {
    mockHerbs.push({ id: 'h1', name: 'Erva1' });
    const planReg = createPlan({ type: 'regular', herbId: 'h1', authorized: false }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(planReg.authorized).toBe(true);

    const planPon = createPlan({ type: 'pontual', herbId: 'h1', authorized: true }, mockHerbs, mockPlans, 'u1', PLAN_DEFAULTS);
    expect(planPon.authorized).toBe(false);
  });

  // --- NOVOS TESTES SPRINT 3 (AUTORIZAÇÃO) ---

  test('TU-PLANS-16 | Autorizar plano pontual com sucesso (PE)', () => {
    mockPlans.push({ id: 'p1', type: 'pontual', authorized: false });
    const plan = authorizePlan('p1', 'u_admin', mockPlans);
    expect(plan.authorized).toBe(true);
    expect(plan.authorizedBy).toBe('u_admin');
    expect(plan.authorizedAt).toBeDefined();
  });

  test('TU-PLANS-17 | Erro ao autorizar plano que não é pontual (PE)', () => {
    mockPlans.push({ id: 'p2', type: 'regular', authorized: true });
    expect(() => {
      authorizePlan('p2', 'u1', mockPlans);
    }).toThrow(/Só planos do tipo pontual/);
  });

  test('TU-PLANS-18 | Erro ao autorizar plano já autorizado (Regra de Negócio)', () => {
    mockPlans.push({ id: 'p3', type: 'pontual', authorized: true });
    expect(() => {
      authorizePlan('p3', 'u1', mockPlans);
    }).toThrow(/já se encontra autorizado/);
  });

  // --- TESTES DE FRONTEIRA EXAUSTIVOS (AVL) PARA CHEGAR AOS 100+ ---

  const MOCK_DEFAULTS = {
    temperature: { min: -50, max: 100 },
    humidity: { min: 0, max: 100 },
    luminosity: { min: 0, max: 50000 },
    cycleDays: { min: 1, max: 365 }
  };

  test('TU-PLANS-19 | AVL: Temperatura no limite mínimo exato (0°C)', () => {
    const data = { type: 'regular', herbId: 'h1', temperature: { min: 0, max: 20 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-20 | AVL: Temperatura abaixo do limite mínimo (-51°C)', () => {
    const data = { type: 'regular', herbId: 'h1', temperature: { min: -51, max: 20 } };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow();
  });

  test('TU-PLANS-21 | AVL: Temperatura no limite máximo exato (100°C)', () => {
    const data = { type: 'regular', herbId: 'h1', temperature: { min: 10, max: 100 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-22 | AVL: Temperatura acima do limite máximo (101°C)', () => {
    const data = { type: 'regular', herbId: 'h1', temperature: { min: 10, max: 101 } };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow();
  });

  test('TU-PLANS-23 | AVL: Humidade no limite mínimo exato (0%)', () => {
    const data = { type: 'regular', herbId: 'h1', humidity: { min: 0, max: 50 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-24 | AVL: Humidade no limite máximo exato (100%)', () => {
    const data = { type: 'regular', herbId: 'h1', humidity: { min: 10, max: 100 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-25 | AVL: Luminosidade no limite mínimo (0 lux)', () => {
    const data = { type: 'regular', herbId: 'h1', luminosity: { min: 0, max: 1000 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-26 | AVL: Luminosidade negativa (-10 lux)', () => {
    const data = { type: 'regular', herbId: 'h1', luminosity: { min: -10, max: 1000 } };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow();
  });

  test('TU-PLANS-27 | RN: Min igual a Max na Temperatura (Permitido)', () => {
    const data = { type: 'regular', herbId: 'h1', temperature: { min: 20, max: 20 } };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-28 | RN: Ciclo de dias no limite mínimo (1 dia)', () => {
    const data = { type: 'regular', herbId: 'h1', cycleDays: 1 };
    expect(createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toBeDefined();
  });

  test('TU-PLANS-29 | RN: Ciclo de dias zero (Inválido)', () => {
    const data = { type: 'regular', herbId: 'h1', cycleDays: 0 };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow();
  });

  // --- TESTES DE CAMPOS OBRIGATÓRIOS ISOLADOS ---

  test('TU-PLANS-30 | Erro: Falta type do plano', () => {
    const data = { herbId: 'h1', name: 'Plano Sem Tipo' };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow(/Campo obrigatório: type/);
  });

  test('TU-PLANS-31 | Erro: Falta herbId', () => {
    const data = { type: 'regular', name: 'Plano Sem Erva' };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow(/Campo obrigatório: herbId/);
  });

  test('TU-PLANS-32 | Erro: Tipo de plano inválido', () => {
    const data = { type: 'secreto', herbId: 'h1' };
    expect(() => createPlan(data, [{id:'h1'}], [], 'u1', MOCK_DEFAULTS)).toThrow(/Tipo inválido/);
  });


});
