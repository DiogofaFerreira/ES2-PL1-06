const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');
const automationService = require('../services/automationService');
const { automation } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

const VALID_MODES       = ['Manual', 'Automático'];
const VALID_PARAMETERS  = ['temperatura', 'humidade', 'luminosidade'];
const VALID_ACTIONS     = ['ligar_ventilação', 'desligar_ventilação', 'ligar_rega', 'desligar_rega', 'ligar_iluminação', 'desligar_iluminação'];

router.get('/', authenticate, (req, res) => {
  const { mode, active } = req.query;
  let result = [...automation];
  if (mode)   result = result.filter(r => r.mode === mode);
  if (active !== undefined) result = result.filter(r => r.active === (active === 'true'));
  return res.status(200).json(result);
});

router.post('/', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const { name, parameter, condition, threshold, action, mode } = req.body;

  if (!name || !parameter || !condition || threshold === undefined || !action) {
    return res.status(400).json({ error: 'Campos obrigatórios em falta.', code: 'MISSING_FIELDS' });
  }

  const rule = {
    id: uuidv4(),
    name,
    parameter,
    condition,
    threshold,
    action,
    mode: mode || 'Manual',
    active: true,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  automation.push(rule);
  logAction(req.user.id, 'CREATE_AUTOMATION_RULE', { ruleId: rule.id }, require('../data/store').auditLog);
  return res.status(201).json(rule);
});

router.post('/:id/toggle', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const rule = automation.find(r => r.id === req.params.id);
  if (!rule) return res.status(404).json({ error: 'Regra não encontrada.', code: 'NOT_FOUND' });

  const previousMode = rule.mode;
  rule.mode = rule.mode === 'Manual' ? 'Automático' : 'Manual';
  
  logAction(req.user.id, 'TOGGLE_AUTOMATION_MODE', { ruleId: rule.id, from: previousMode, to: rule.mode }, require('../data/store').auditLog);
  return res.status(200).json({ rule, previousMode, currentMode: rule.mode });
});

module.exports = router;
