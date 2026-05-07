// ============================================================
// Recurso: /alerts
// Tipos: Informativo | Aviso | Crítico
// Estados: pendente → resolvido | ignorado
// Endpoints:
//   GET   /alerts        → lista alertas (filtros: batchId, type, status)
//   GET   /alerts/:id    → detalhe
//   PATCH /alerts/:id    → resolve ou ignora alerta
// ============================================================

const express = require('express');
const router  = express.Router();

const { alerts } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');
const { IGNORE_JUSTIFICATION } = require('../config');

// ------------------------------------------------------------------
// GET /alerts
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { batchId, type, status } = req.query;
  let result = [...alerts];
  if (batchId) result = result.filter(a => a.batchId === batchId);
  if (type)    result = result.filter(a => a.type === type);
  if (status)  result = result.filter(a => a.status === status);
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// GET /alerts/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alerta não encontrado.', code: 'NOT_FOUND' });
  return res.status(200).json(alert);
});

// ------------------------------------------------------------------
// PATCH /alerts/:id  — resolve ou ignora
// Body: { resolution: 'resolvido' | 'ignorado', justification?: string }
//
// Regras:
//   - resolvido: justificação opcional
//   - ignorado:  justificação OBRIGATÓRIA entre 10 e 500 caracteres
//   - Alerta já tratado não pode ser alterado
//   - Apenas Responsável ou Administrador podem agir sobre alertas
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const alert = alerts.find(a => a.id === req.params.id);
  if (!alert) return res.status(404).json({ error: 'Alerta não encontrado.', code: 'NOT_FOUND' });

  if (alert.status !== 'pendente') {
    return res.status(409).json({
      error: `Alerta já se encontra no estado "${alert.status}". Não pode ser alterado.`,
      code: 'ALERT_ALREADY_HANDLED',
    });
  }

  const { resolution, justification } = req.body;

  if (!resolution) {
    return res.status(400).json({ error: 'Campo obrigatório: resolution.', code: 'MISSING_FIELDS' });
  }

  if (!['resolvido', 'ignorado'].includes(resolution)) {
    return res.status(400).json({
      error: 'resolution deve ser "resolvido" ou "ignorado".',
      code: 'INVALID_RESOLUTION',
    });
  }

  // Ignorado exige justificação obrigatória com tamanho válido
  if (resolution === 'ignorado') {
    if (!justification) {
      return res.status(422).json({
        error: 'Justificação obrigatória para ignorar um alerta.',
        code: 'JUSTIFICATION_REQUIRED',
      });
    }

    const len = justification.length;
    if (len < IGNORE_JUSTIFICATION.min || len > IGNORE_JUSTIFICATION.max) {
      return res.status(422).json({
        error: `Justificação deve ter entre ${IGNORE_JUSTIFICATION.min} e ${IGNORE_JUSTIFICATION.max} caracteres (atual: ${len}).`,
        code: 'INVALID_JUSTIFICATION_LENGTH',
      });
    }
  }

  alert.status        = resolution;
  alert.resolution    = resolution;
  alert.justification = justification || null;
  alert.resolvedBy    = req.user.id;
  alert.resolvedAt    = new Date().toISOString();

  logAction(req.user.id, 'HANDLE_ALERT', { alertId: alert.id, resolution });
  return res.status(200).json(alert);
});

module.exports = router;
