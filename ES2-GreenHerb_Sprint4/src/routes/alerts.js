const express = require('express');
const router  = express.Router();
const alertService = require('../services/alertService');
const { alerts } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');
const { IGNORE_JUSTIFICATION } = require('../config');

router.get('/', authenticate, (req, res) => {
  const { batchId, type, status } = req.query;
  let result = [...alerts];
  if (batchId) result = result.filter(a => a.batchId === batchId);
  if (type)    result = result.filter(a => a.type === type);
  if (status)  result = result.filter(a => a.status === status);
  return res.status(200).json(result);
});

router.patch('/:id', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Não encontrado.', code: 'NOT_FOUND' });

  if (alert.status !== 'pendente') {
    return res.status(409).json({ error: 'Já resolvido.', code: 'ALERT_ALREADY_HANDLED' });
  }

  const { resolution, justification } = req.body;

  try {
    alertService.validateAlertResolution(resolution, justification, IGNORE_JUSTIFICATION);

    alert.status        = resolution;
    alert.resolution    = resolution;
    alert.justification = justification || null;
    alert.resolvedBy    = req.user.id;
    alert.resolvedAt    = new Date().toISOString();

    logAction(req.user.id, 'HANDLE_ALERT', { alertId: alert.id, resolution }, require('../data/store').auditLog);
    return res.status(200).json(alert);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message, code: err.code });
  }
});

module.exports = router;
