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

const planService = require('../services/planService');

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
  try {
    const plan = planService.createPlan(req.body, herbs, plans, req.user.id, PLAN_DEFAULTS);
    
    if (typeof logAction === 'function') {
      logAction(req.user.id, 'CREATE_PLAN', { planId: plan.id, type: plan.type });
    }
    
    return res.status(201).json(plan);
  } catch (err) {
    if (err.status === 400) {
      return res.status(400).json({ error: err.message, code: err.code, details: err.details });
    }
    return res.status(err.status || 500).json({
      error: err.message,
      code: err.code || 'INTERNAL_ERROR'
    });
  }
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
// ------------------------------------------------------------------
// POST /plans/:id/authorize  — autoriza plano pontual
// Apenas Responsável Técnico pode autorizar
// ------------------------------------------------------------------
router.post('/:id/authorize', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  try {
    const plan = planService.authorizePlan(req.params.id, req.user.id, plans);
    
    logAction(req.user.id, 'AUTHORIZE_PLAN', { planId: plan.id }, require('../data/store').auditLog);
    return res.status(200).json(plan);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code });
  }
});


module.exports = router;
