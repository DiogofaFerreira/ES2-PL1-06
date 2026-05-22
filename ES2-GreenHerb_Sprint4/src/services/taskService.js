const { v4: uuidv4 } = require('uuid');

/**
 * Cria uma nova tarefa com as validações necessárias
 */
function createTask(data, batch, userId) {
  if (batch.state !== 'ativo') {
    const err = new Error('Lote não está ativo.');
    err.status = 422;
    throw err;
  }

  const { type, description, scheduledAt } = data;

  return {
    id: uuidv4(),
    batchId: batch.id,
    type,
    description: description || null,
    status: 'pendente',
    scheduledAt: scheduledAt || null,
    completedAt: null,
    completedBy: null,
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };
}

module.exports = {
  createTask
};
