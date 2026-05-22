const { v4: uuidv4 } = require('uuid');

const VALID_TYPES = ['regular', 'emergência', 'pontual'];

//ve se um nnumero esta entre dois valores 
function validateRange(value, min, max, fieldName) {
  if (value === undefined || value === null) return null; // opcional
  if (typeof value !== 'number') return `${fieldName} deve ser numérico.`;
  if (value < min || value > max) return `${fieldName} fora do intervalo aceite [${min}, ${max}].`;
  return null;
}

//se o valor estiver fora do limite, lança um erro 

function validatePlan(body, PLAN_DEFAULTS) {
  const errors = [];
  const { type, herbId, cycleDays, temperature, humidity, luminosity } = body;

  //type e herbId sao obrigatorios

  if (!type)   errors.push('Campo obrigatório: type.');
  if (!herbId) errors.push('Campo obrigatório: herbId.');

  if (type && !VALID_TYPES.includes(type)) { //regular, emergencia ou pontual
    errors.push(`Tipo inválido. Valores aceites: ${VALID_TYPES.join(', ')}.`);
  }

  if (cycleDays !== undefined) {
    const err = validateRange(cycleDays, PLAN_DEFAULTS.cycleDays.min, PLAN_DEFAULTS.cycleDays.max, 'cycleDays'); 
    if (err) errors.push(err);
  } 
// se a temperatura maxima for mudada amanha , a validacao atualiza automaticamente 
  if (temperature) {
    const errMin = validateRange(temperature.min, PLAN_DEFAULTS.temperature.min, PLAN_DEFAULTS.temperature.max, 'temperature.min');
    const errMax = validateRange(temperature.max, PLAN_DEFAULTS.temperature.min, PLAN_DEFAULTS.temperature.max, 'temperature.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
    if (!errMin && !errMax && temperature.min > temperature.max) errors.push('temperature.min não pode ser maior que temperature.max.');
  }

  if (humidity) {
    const errMin = validateRange(humidity.min, PLAN_DEFAULTS.humidity.min, PLAN_DEFAULTS.humidity.max, 'humidity.min');
    const errMax = validateRange(humidity.max, PLAN_DEFAULTS.humidity.min, PLAN_DEFAULTS.humidity.max, 'humidity.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
  }

  if (luminosity) {
    const errMin = validateRange(luminosity.min, PLAN_DEFAULTS.luminosity.min, PLAN_DEFAULTS.luminosity.max, 'luminosity.min');
    const errMax = validateRange(luminosity.max, PLAN_DEFAULTS.luminosity.min, PLAN_DEFAULTS.luminosity.max, 'luminosity.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
  }

  return errors;
}

function createPlan(body, herbsArray, plansArray, userId, PLAN_DEFAULTS) {
  const errors = validatePlan(body, PLAN_DEFAULTS);
  if (errors.length) {
    const err = new Error(errors.join(' '));
    err.code = 'VALIDATION_ERROR';
    err.status = 400;
    err.details = errors;
    throw err;
  }

  const { type, herbId, name, cycleDays, temperature, humidity, luminosity } = body;

  //verifica se a erva existe 
  if (!herbsArray.find(h => h.id === herbId)) {
    const err = new Error('Erva aromática não encontrada.');
    err.code = 'HERB_NOT_FOUND';
    err.status = 404;
    throw err;
  }

  const plan = {
    id: uuidv4(),
    name: name || `Plano ${type} - ${new Date().toLocaleDateString('pt-PT')}`,
    type,
    herbId,
    cycleDays: cycleDays || null,
    temperature: temperature || { min: PLAN_DEFAULTS.temperature.min, max: PLAN_DEFAULTS.temperature.max }, // se nao for dado , usa os valores padrao
    humidity:    humidity    || { min: PLAN_DEFAULTS.humidity.min,    max: PLAN_DEFAULTS.humidity.max    },
    luminosity:  luminosity  || { min: PLAN_DEFAULTS.luminosity.min,  max: PLAN_DEFAULTS.luminosity.max  },
    authorized: type === 'pontual' ? false : true, // os planos pontuais precisam de autorizacao e os outros nao
    authorizedBy: null,
    authorizedAt: null,
    createdBy: userId,
    createdAt: new Date().toISOString(),
  };

  plansArray.push(plan);
  return plan;
}

/**
 * Autoriza um plano pontual
 */
function authorizePlan(planId, userId, plansArray) {
  const plan = plansArray.find(p => p.id === planId);
  if (!plan) {
    const err = new Error('Plano não encontrado.');
    err.status = 404;
    throw err;
  }

  if (plan.type !== 'pontual') {
    const err = new Error('Só planos do tipo pontual requerem autorização.');
    err.code = 'NOT_PONTUAL';
    err.status = 400;
    throw err;
  }

  if (plan.authorized) {
    const err = new Error('Plano já se encontra autorizado.');
    err.code = 'ALREADY_AUTHORIZED';
    err.status = 409;
    throw err;
  }

  plan.authorized = true;
  plan.authorizedBy = userId;
  plan.authorizedAt = new Date().toISOString();
  
  return plan;
}

module.exports = {
  validatePlan,
  createPlan,
  authorizePlan
};

