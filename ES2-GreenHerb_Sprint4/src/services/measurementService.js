const { v4: uuidv4 } = require('uuid');
const alertService = require('./alertService');

/**
 * Regista uma medição e gera alerta se necessário
 */
function recordMeasurement(data, batch, plan, alertsArray, measurementsArray) {
  const { type, value, recordedBy, recordedAt } = data;

  const measurement = {
    id: uuidv4(),
    batchId: batch.id,
    type,
    value,
    recordedAt: recordedAt || new Date().toISOString(),
    recordedBy
  };

  measurementsArray.push(measurement);

  // Lógica de alerta
  let limitMin, limitMax;
  if (type === 'temperatura') {
    limitMin = plan.temperature.min;
    limitMax = plan.temperature.max;
  } else if (type === 'humidade') {
    limitMin = plan.humidity.min;
    limitMax = plan.humidity.max;
  } else if (type === 'luminosidade') {
    limitMin = plan.luminosity.min;
    limitMax = plan.luminosity.max;
  }

  const classification = alertService.classifyAlert(value, limitMin, limitMax);
  
  if (classification) {
    const alert = {
      id: uuidv4(),
      batchId: batch.id,
      measurementId: measurement.id,
      type: classification,
      parameter: type,
      value,
      limitMin,
      limitMax,
      status: 'pendente',
      createdAt: new Date().toISOString()
    };
    alertsArray.push(alert);
    return { measurement, alert };
  }

  return { measurement, alert: null };
}

module.exports = {
  recordMeasurement
};
