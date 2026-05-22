const { v4: uuidv4 } = require('uuid');

/**
 * Calcula a produtividade de um lote encerrado
 */
function calculateProductivity(batch) {
  if (!batch.endDate) {
    const err = new Error('Lote ainda não foi encerrado.');
    err.status = 422;
    throw err;
  }

  const plannedDays = batch.plannedDays || 1;
  const startDate = new Date(batch.startDate);
  const endDate   = new Date(batch.endDate);
  const realDays  = Math.ceil((endDate - startDate) / 86400000);
  
  const totalUnits = batch.totalUnits || 0;
  const losses     = (batch.losses || []).reduce((sum, l) => sum + (l.quantity || 0), 0);
  const netUnits   = totalUnits - losses;

  return {
    plannedDays,
    realDays,
    totalUnits,
    losses,
    netUnits,
    yieldRate: totalUnits > 0 ? +(netUnits / totalUnits * 100).toFixed(2) : 0,
    timeDeviation: realDays - plannedDays
  };
}

/**
 * Valida e executa a transição de estado de um lote
 */
function transitionState(batch, newState, allowedTransitions) {
  const allowed = allowedTransitions[batch.state] || [];
  
  if (!allowed.includes(newState)) {
    const err = new Error(`Transição inválida: ${batch.state} -> ${newState}`);
    err.status = 422;
    err.code = 'INVALID_TRANSITION';
    throw err;
  }

  batch.state = newState;
  batch.endDate = new Date().toISOString();
  return batch;
}

module.exports = {
  calculateProductivity,
  transitionState
};
