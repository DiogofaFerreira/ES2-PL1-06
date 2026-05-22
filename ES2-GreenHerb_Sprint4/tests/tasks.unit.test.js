const { createTask } = require('../src/services/taskService');

describe('[UNIDADE PURA] Serviço de Tarefas - taskService', () => {

  test('TU-TASK-01 | Criar tarefa em lote ativo com sucesso (PE)', () => {
    const batch = { id: 'b1', state: 'ativo' };
    const data = { type: 'rega', description: 'Regar de manhã' };
    
    const task = createTask(data, batch, 'u_tec');
    expect(task.batchId).toBe('b1');
    expect(task.status).toBe('pendente');
    expect(task.createdBy).toBe('u_tec');
  });

  test('TU-TASK-02 | Erro ao criar tarefa em lote concluído (Regra de Negócio)', () => {
    const batch = { id: 'b1', state: 'concluído' };
    const data = { type: 'rega' };
    
    expect(() => {
      createTask(data, batch, 'u1');
    }).toThrow(/Lote não está ativo/);
  });

});
