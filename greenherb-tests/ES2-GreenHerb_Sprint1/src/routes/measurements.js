// ============================================================
// Recurso: /measurements (Medições ambientais)
// Tipos: temperatura | humidade | luminosidade
// Gera alertas automaticamente quando os valores violam os
// limites definidos no plano associado ao lote.
// Endpoints:
//   GET  /measurements          → lista medições
//   POST /measurements          → regista medição (gera alerta se necessário)
//   GET  /measurements/:id      → detalhe
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { measurements, batches, plans, alerts } = require('../data/store');
const { authenticate } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

const VALID_TYPES = ['temperatura', 'humidade', 'luminosidade'];

// ── Serviço de classificação de alertas ───────────────────────────
// Lógica:
//   - Desvio ≤ 10% do limite → Informativo
//   - Desvio entre 10% e 25% → Aviso
//   - Desvio > 25%           → Crítico
function classifyAlert(value, limitMin, limitMax) {
  let deviation = 0;

  if (value < limitMin) {
    deviation = (limitMin - value) / limitMin;
  } else if (value > limitMax) {
    deviation = (value - limitMax) / limitMax;
  } else {
    return null; // dentro dos limites → sem alerta
  }

  if (deviation <= 0.10) return 'Informativo';
  if (deviation <= 0.25) return 'Aviso';
  return 'Crítico';
}

// ── Gera alerta automático se necessário ─────────────────────────
function generateAlertIfNeeded(measurement, plan) {
  const { type, value, batchId } = measurement;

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
  } else {
    return null;
  }

  const classification = classifyAlert(value, limitMin, limitMax);
  if (!classification) return null;

  const alert = {
    id: uuidv4(),
    batchId,
    measurementId: measurement.id,
    type: classification,           // Informativo | Aviso | Crítico
    parameter: type,
    value,
    limitMin,
    limitMax,
    status: 'pendente',             // pendente | resolvido | ignorado
    resolution: null,
    justification: null,
    resolvedBy: null,
    resolvedAt: null,
    createdAt: new Date().toISOString(),
  };

  alerts.push(alert);
  return alert;
}

// ------------------------------------------------------------------
// GET /measurements
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { batchId, type } = req.query;
  let result = [...measurements];
  if (batchId) result = result.filter(m => m.batchId === batchId);
  if (type)    result = result.filter(m => m.type === type);
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// POST /measurements
// Body: { batchId, type, value, recordedAt? }
// ------------------------------------------------------------------
router.post('/', authenticate, (req, res) => {
  const { batchId, type, value, recordedAt } = req.body;

  if (!batchId || !type || value === undefined) {
    return res.status(400).json({ error: 'Campos obrigatórios: batchId, type, value.', code: 'MISSING_FIELDS' });
  }

  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({
      error: `Tipo inválido. Valores aceites: ${VALID_TYPES.join(', ')}.`,
      code: 'INVALID_TYPE',
    });
  }

  if (typeof value !== 'number') {
    return res.status(400).json({ error: 'value deve ser numérico.', code: 'INVALID_VALUE' });
  }

  const batch = batches.find(b => b.id === batchId);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'BATCH_NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Só é possível registar medições em lotes ativos.', code: 'BATCH_NOT_ACTIVE' });
  }

  const plan = plans.find(p => p.id === batch.planId);
  if (!plan) return res.status(404).json({ error: 'Plano associado ao lote não encontrado.', code: 'PLAN_NOT_FOUND' });

  const measurement = {
    id: uuidv4(),
    batchId,
    type,
    value,
    recordedAt: recordedAt || new Date().toISOString(),
    recordedBy: req.user.id,
  };

  measurements.push(measurement);

  // Geração automática de alerta
  const alert = generateAlertIfNeeded(measurement, plan);

  logAction(req.user.id, 'RECORD_MEASUREMENT', { measurementId: measurement.id, batchId, type, value });

  return res.status(201).json({
    measurement,
    alert: alert || null,
  });
});

// ------------------------------------------------------------------
// GET /measurements/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const m = measurements.find(m => m.id === req.params.id);
  if (!m) return res.status(404).json({ error: 'Medição não encontrada.', code: 'NOT_FOUND' });
  return res.status(200).json(m);
});

module.exports = router;
