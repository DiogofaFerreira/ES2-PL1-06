const { v4: uuidv4 } = require('uuid');

/**
 * Classifica a gravidade de um alerta com base no desvio percentual
 */
function classifyAlert(value, limitMin, limitMax) {
  let deviation = 0;

  if (value < limitMin) {
    deviation = (limitMin - value) / limitMin;
  } else if (value > limitMax) {
    deviation = (value - limitMax) / limitMax;
  } else {
    return null; // Dentro dos limites
  }

  if (deviation <= 0.10) return 'Informativo';
  if (deviation <= 0.25) return 'Aviso';
  return 'Crítico';
}

/**
 * Valida a resolução de um alerta (especialmente a justificação para ignorar)
 */
function validateAlertResolution(resolution, justification, config) {
  if (!['resolvido', 'ignorado'].includes(resolution)) {
    const err = new Error('Resolução inválida.');
    err.status = 400;
    throw err;
  }

  if (resolution === 'ignorado') {
    if (!justification) {
      const err = new Error('Justificação obrigatória para ignorar.');
      err.status = 422;
      err.code = 'JUSTIFICATION_REQUIRED';
      throw err;
    }

    const len = justification.length;
    if (len < config.min || len > config.max) {
      const err = new Error(`Justificação deve ter entre ${config.min} e ${config.max} caracteres.`);
      err.status = 422;
      err.code = 'INVALID_JUSTIFICATION_LENGTH';
      throw err;
    }
  }

  return true;
}

module.exports = {
  classifyAlert,
  validateAlertResolution
};
