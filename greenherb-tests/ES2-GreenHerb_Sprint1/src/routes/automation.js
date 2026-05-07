// ============================================================
// Recurso: /automation (Regras de automação)
// Modos: Manual | Automático
// Endpoints:
//   GET    /automation              → lista regras
//   POST   /automation              → cria regra (Responsável/Admin)
//   GET    /automation/:id          → detalhe
//   PATCH  /automation/:id          → atualiza regra
//   DELETE /automation/:id          → remove (Admin)
//   POST   /automation/:id/toggle   → comuta modo Manual ↔ Automático
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { automation } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

const VALID_MODES       = ['Manual', 'Automático'];
const VALID_PARAMETERS  = ['temperatura', 'humidade', 'luminosidade'];
const VALID_ACTIONS     = ['ligar_ventilação', 'desligar_ventilação', 'ligar_rega', 'desligar_rega', 'ligar_iluminação', 'desligar_iluminação'];

// ── Motor de decisão de automação ────────────────────────────────
// Decide se uma ação é sugerida (Manual) ou executada (Automático)
// Condições: modo Automático E regra ativa E medição recente presente
function decideAction(rule, latestMeasurement) {
  const ruleActive   = rule.active;
  const isAutomatic  = rule.mode === 'Automático';
  const hasMeasurement = !!latestMeasurement;

  // Em modo manual: apenas sugere, nunca executa
  if (!isAutomatic) return { shouldExecute: false, reason: 'Modo Manual: ação sugerida mas não executada automaticamente.' };

  // Em modo automático mas regra inativa
  if (!ruleActive) return { shouldExecute: false, reason: 'Regra inativa.' };

  // Em modo automático, regra ativa mas sem medição
  if (!hasMeasurement) return { shouldExecute: false, reason: 'Sem medição recente disponível.' };

  // Em modo automático, regra ativa e com medição → executa
  return { shouldExecute: true, reason: 'Modo Automático: condições satisfeitas, ação executada.' };
}

// ------------------------------------------------------------------
// GET /automation
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { mode, active } = req.query;
  let result = [...automation];
  if (mode)   result = result.filter(r => r.mode === mode);
  if (active !== undefined) result = result.filter(r => r.active === (active === 'true'));
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// POST /automation
// Body: { name, parameter, condition, threshold, action, mode }
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const { name, parameter, condition, threshold, action, mode } = req.body;

  if (!name || !parameter || !condition || threshold === undefined || !action) {
    return res.status(400).json({
      error: 'Campos obrigatórios: name, parameter, condition, threshold, action.',
      code: 'MISSING_FIELDS',
    });
  }

  if (!VALID_PARAMETERS.includes(parameter)) {
    return res.status(400).json({
      error: `parameter inválido. Valores aceites: ${VALID_PARAMETERS.join(', ')}.`,
      code: 'INVALID_PARAMETER',
    });
  }

  if (!VALID_ACTIONS.includes(action)) {
    return res.status(400).json({
      error: `action inválida. Valores aceites: ${VALID_ACTIONS.join(', ')}.`,
      code: 'INVALID_ACTION',
    });
  }

  if (mode && !VALID_MODES.includes(mode)) {
    return res.status(400).json({
      error: `mode inválido. Valores aceites: ${VALID_MODES.join(', ')}.`,
      code: 'INVALID_MODE',
    });
  }

  const rule = {
    id: uuidv4(),
    name,
    parameter,      // temperatura | humidade | luminosidade
    condition,      // ex: '>' | '<' | '>=' | '<='
    threshold,      // valor numérico de disparo
    action,         // ação a executar
    mode: mode || 'Manual',
    active: true,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  automation.push(rule);
  logAction(req.user.id, 'CREATE_AUTOMATION_RULE', { ruleId: rule.id });
  return res.status(201).json(rule);
});

// ------------------------------------------------------------------
// GET /automation/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const rule = automation.find(r => r.id === req.params.id);
  if (!rule) return res.status(404).json({ error: 'Regra não encontrada.', code: 'NOT_FOUND' });
  return res.status(200).json(rule);
});

// ------------------------------------------------------------------
// PATCH /automation/:id
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const rule = automation.find(r => r.id === req.params.id);
  if (!rule) return res.status(404).json({ error: 'Regra não encontrada.', code: 'NOT_FOUND' });

  const { name, threshold, condition, active } = req.body;
  if (name      !== undefined) rule.name      = name;
  if (threshold !== undefined) rule.threshold = threshold;
  if (condition !== undefined) rule.condition = condition;
  if (active    !== undefined) rule.active    = active;
  rule.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'UPDATE_AUTOMATION_RULE', { ruleId: rule.id });
  return res.status(200).json(rule);
});

// ------------------------------------------------------------------
// DELETE /automation/:id
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const idx = automation.findIndex(r => r.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Regra não encontrada.', code: 'NOT_FOUND' });

  automation.splice(idx, 1);
  logAction(req.user.id, 'DELETE_AUTOMATION_RULE', { ruleId: req.params.id });
  return res.status(204).send();
});

// ------------------------------------------------------------------
// POST /automation/:id/toggle  — comuta modo Manual ↔ Automático
// ------------------------------------------------------------------
router.post('/:id/toggle', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const rule = automation.find(r => r.id === req.params.id);
  if (!rule) return res.status(404).json({ error: 'Regra não encontrada.', code: 'NOT_FOUND' });

  const previousMode = rule.mode;
  rule.mode = rule.mode === 'Manual' ? 'Automático' : 'Manual';
  rule.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'TOGGLE_AUTOMATION_MODE', { ruleId: rule.id, from: previousMode, to: rule.mode });
  return res.status(200).json({ rule, previousMode, currentMode: rule.mode });
});

module.exports = { router, decideAction };
