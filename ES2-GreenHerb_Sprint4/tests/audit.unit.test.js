const { searchLogs } = require('../src/services/auditService');

describe('[UNIDADE PURA] Serviço de Auditoria - searchLogs', () => {
  let mockLogs;

  beforeEach(() => {
    mockLogs = [
      { id: '1', userId: 'u1', action: 'LOGIN', timestamp: '2026-05-01T10:00:00Z' },
      { id: '2', userId: 'u2', action: 'CREATE_PLAN', timestamp: '2026-05-02T12:00:00Z' },
      { id: '3', userId: 'u1', action: 'DELETE_HERB', timestamp: '2026-05-03T15:00:00Z' }
    ];
  });

  test('TU-AUDIT-01 | Filtrar por utilizador (u1)', () => {
    const result = searchLogs({ userId: 'u1' }, mockLogs);
    expect(result).toHaveLength(2);
    expect(result.every(e => e.userId === 'u1')).toBe(true);
  });

  test('TU-AUDIT-02 | Filtrar por ação (CREATE_PLAN)', () => {
    const result = searchLogs({ action: 'CREATE_PLAN' }, mockLogs);
    expect(result).toHaveLength(1);
    expect(result[0].action).toBe('CREATE_PLAN');
  });

  test('TU-AUDIT-03 | Filtrar por intervalo de datas (from/to)', () => {
    const filters = {
      from: '2026-05-02T00:00:00Z',
      to: '2026-05-02T23:59:59Z'
    };
    const result = searchLogs(filters, mockLogs);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('2');
  });

  test('TU-AUDIT-04 | Ordenação descendente (mais recente primeiro)', () => {
    const result = searchLogs({}, mockLogs);
    expect(result[0].id).toBe('3'); // O log do dia 03 deve vir primeiro
    expect(result[2].id).toBe('1'); // O log do dia 01 deve vir em último
  });

  test('TU-AUDIT-05 | Filtros combinados (userId + data)', () => {
    const result = searchLogs({ userId: 'u1', from: '2026-05-02T00:00:00Z' }, mockLogs);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('3');
  });

  // --- NOVOS TESTES EXAUSTIVOS (SPRINT 3) ---

  test('TU-AUDIT-06 | Filtro por ação inexistente → Lista vazia', () => {
    const result = searchLogs({ action: 'PURGE' }, mockLogs);
    expect(result).toHaveLength(0);
  });

  test('TU-AUDIT-07 | Filtro por data futura → Lista vazia', () => {
    const result = searchLogs({ from: '2099-01-01T00:00:00Z' }, mockLogs);
    expect(result).toHaveLength(0);
  });

  test('TU-AUDIT-08 | Filtro combinando userId + ação', () => {
    const result = searchLogs({ userId: 'u1', action: 'LOGIN' }, mockLogs);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

  test('TU-AUDIT-09 | Filtro apenas com limite superior (to)', () => {
    const result = searchLogs({ to: '2026-05-01T23:59:59Z' }, mockLogs);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('1');
  });

});
