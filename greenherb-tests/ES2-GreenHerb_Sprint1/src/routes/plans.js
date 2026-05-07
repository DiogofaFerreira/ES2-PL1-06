// ============================================================
// Recurso: /plans
// Tipos: regular | emergência | pontual
// Endpoints:
//   GET    /plans          → lista planos (autenticado)
//   POST   /plans          → cria plano (Responsável/Admin)
//   GET    /plans/:id      → detalhe (autenticado)
//   PATCH  /plans/:id      → atualiza (Responsável/Admin)
//   DELETE /plans/:id      → remove (Admin)
//   POST   /plans/:id/authorize → autoriza plano pontual (Responsável)
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { plans, herbs } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');
const { PLAN_DEFAULTS } = require('../config');

const VALID_TYPES = ['regular', 'emergência', 'pontual'];

// ── Validador de intervalos numéricos ──────────────────────────────
function validateRange(value, min, max, fieldName) {
  if (value === undefined || value === null) return null; // opcional
  if (typeof value !== 'number') return `${fieldName} deve ser numérico.`;
  if (value < min || value > max) return `${fieldName} fora do intervalo aceite [${min}, ${max}].`;
  return null;
}

// ── Validação completa do plano ────────────────────────────────────
function validatePlan(body) {
  const errors = [];
  const { type, herbId, cycleDays, temperature, humidity, luminosity } = body;

  if (!type)   errors.push('Campo obrigatório: type.');
  if (!herbId) errors.push('Campo obrigatório: herbId.');

  if (type && !VALID_TYPES.includes(type)) {
    errors.push(`Tipo inválido. Valores aceites: ${VALID_TYPES.join(', ')}.`);
  }

  // cycleDays
  if (cycleDays !== undefined) {
    const err = validateRange(cycleDays, PLAN_DEFAULTS.cycleDays.min, PLAN_DEFAULTS.cycleDays.max, 'cycleDays');
    if (err) errors.push(err);
  }

  // temperatura
  if (temperature) {
    const errMin = validateRange(temperature.min, PLAN_DEFAULTS.temperature.min, PLAN_DEFAULTS.temperature.max, 'temperature.min');
    const errMax = validateRange(temperature.max, PLAN_DEFAULTS.temperature.min, PLAN_DEFAULTS.temperature.max, 'temperature.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
    if (!errMin && !errMax && temperature.min > temperature.max) errors.push('temperature.min não pode ser maior que temperature.max.');
  }

  // humidade
  if (humidity) {
    const errMin = validateRange(humidity.min, PLAN_DEFAULTS.humidity.min, PLAN_DEFAULTS.humidity.max, 'humidity.min');
    const errMax = validateRange(humidity.max, PLAN_DEFAULTS.humidity.min, PLAN_DEFAULTS.humidity.max, 'humidity.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
  }

  // luminosidade
  if (luminosity) {
    const errMin = validateRange(luminosity.min, PLAN_DEFAULTS.luminosity.min, PLAN_DEFAULTS.luminosity.max, 'luminosity.min');
    const errMax = validateRange(luminosity.max, PLAN_DEFAULTS.luminosity.min, PLAN_DEFAULTS.luminosity.max, 'luminosity.max');
    if (errMin) errors.push(errMin);
    if (errMax) errors.push(errMax);
  }

  return errors;
}

// ------------------------------------------------------------------
// GET /plans
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { type, herbId } = req.query;
  let result = [...plans];
  if (type)   result = result.filter(p => p.type === type);
  if (herbId) result = result.filter(p => p.herbId === herbId);
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// POST /plans
// Body: { type, herbId, name, cycleDays, temperature, humidity, luminosity }
// Plano pontual: requer autorização explícita posterior via POST /plans/:id/authorize
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const errors = validatePlan(req.body);
  if (errors.length) return res.status(400).json({ error: errors.join(' '), code: 'VALIDATION_ERROR', details: errors });

  const { type, herbId, name, cycleDays, temperature, humidity, luminosity } = req.body;

  // Verifica se a erva existe
  if (!herbs.find(h => h.id === herbId)) {
    return res.status(404).json({ error: 'Erva aromática não encontrada.', code: 'HERB_NOT_FOUND' });
  }

  const plan = {
    id: uuidv4(),
    name: name || `Plano ${type} - ${new Date().toLocaleDateString('pt-PT')}`,
    type,
    herbId,
    cycleDays: cycleDays || null,
    temperature: temperature || { min: PLAN_DEFAULTS.temperature.min, max: PLAN_DEFAULTS.temperature.max },
    humidity:    humidity    || { min: PLAN_DEFAULTS.humidity.min,    max: PLAN_DEFAULTS.humidity.max    },
    luminosity:  luminosity  || { min: PLAN_DEFAULTS.luminosity.min,  max: PLAN_DEFAULTS.luminosity.max  },
    // Plano pontual fica pendente de autorização até ser autorizado
    authorized: type === 'pontual' ? false : true,
    authorizedBy: null,
    authorizedAt: null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  plans.push(plan);
  logAction(req.user.id, 'CREATE_PLAN', { planId: plan.id, type });

  return res.status(201).json(plan);
});

// ------------------------------------------------------------------
// GET /plans/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const plan = plans.find(p => p.id === req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'NOT_FOUND' });
  return res.status(200).json(plan);
});

// ------------------------------------------------------------------
// PATCH /plans/:id
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const plan = plans.find(p => p.id === req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'NOT_FOUND' });

  const allowed = ['name', 'cycleDays', 'temperature', 'humidity', 'luminosity'];
  allowed.forEach(field => {
    if (req.body[field] !== undefined) plan[field] = req.body[field];
  });
  plan.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'UPDATE_PLAN', { planId: plan.id });
  return res.status(200).json(plan);
});

// ------------------------------------------------------------------
// DELETE /plans/:id
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const idx = plans.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Plano não encontrado.', code: 'NOT_FOUND' });

  plans.splice(idx, 1);
  logAction(req.user.id, 'DELETE_PLAN', { planId: req.params.id });
  return res.status(204).send();
});

// ------------------------------------------------------------------
// POST /plans/:id/authorize  — autoriza plano pontual
// Apenas Responsável Técnico pode autorizar
// ------------------------------------------------------------------
router.post('/:id/authorize', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const plan = plans.find(p => p.id === req.params.id);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'NOT_FOUND' });

  if (plan.type !== 'pontual') {
    return res.status(400).json({ error: 'Só planos do tipo pontual requerem autorização.', code: 'NOT_PONTUAL' });
  }

  if (plan.authorized) {
    return res.status(409).json({ error: 'Plano já se encontra autorizado.', code: 'ALREADY_AUTHORIZED' });
  }

  plan.authorized   = true;
  plan.authorizedBy = req.user.id;
  plan.authorizedAt = new Date().toISOString();

  logAction(req.user.id, 'AUTHORIZE_PLAN', { planId: plan.id });
  return res.status(200).json(plan);
});

module.exports = router;
