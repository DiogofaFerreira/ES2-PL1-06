const express = require('express');
const router  = express.Router();
const measurementService = require('../services/measurementService');
const { measurements, batches, plans, alerts } = require('../data/store');
const { authenticate } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

const VALID_TYPES = ['temperatura', 'humidade', 'luminosidade'];

router.get('/', authenticate, (req, res) => {
  const { batchId, type } = req.query;
  let result = [...measurements];
  if (batchId) result = result.filter(m => m.batchId === batchId);
  if (type)    result = result.filter(m => m.type === type);
  return res.status(200).json(result);
});

router.post('/', authenticate, (req, res) => {
  const { batchId, type, value, recordedAt } = req.body;

  if (!batchId || !type || value === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios: batchId, type, value.', code: 'MISSING_FIELDS' });
  }

  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Tipo inválido.', code: 'INVALID_TYPE' });
  }

  const batch = batches.find(b => b.id === batchId);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'BATCH_NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Lote não está ativo.', code: 'BATCH_NOT_ACTIVE' });
  }

  const plan = plans.find(p => p.id === batch.planId);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'PLAN_NOT_FOUND' });

  try {
    const result = measurementService.recordMeasurement(
      { type, value, recordedBy: req.user.id, recordedAt },
      batch,
      plan,
      alerts,
      measurements
    );

    logAction(req.user.id, 'RECORD_MEASUREMENT', { measurementId: result.measurement.id, batchId, type, value }, require('../data/store').auditLog);

    return res.status(201).json(result);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message });
  }
});

module.exports = router;
