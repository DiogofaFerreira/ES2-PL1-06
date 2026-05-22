// ============================================================
// Recurso: /audit
// Apenas leitura — logs gerados automaticamente pelo sistema
// Endpoints:
//   GET /audit          → lista log de auditoria (Admin)
//   GET /audit/:id      → detalhe de uma entrada (Admin)
// ============================================================

const express = require('express');
const router  = express.Router();

const { auditLog } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');

const auditService = require('../services/auditService');

// ------------------------------------------------------------------
// GET /audit
// ------------------------------------------------------------------
router.get('/', authenticate, authorize('Administrador'), (req, res) => {
  const result = auditService.searchLogs(req.query, auditLog);
  return res.status(200).json(result);
});


// ------------------------------------------------------------------
// GET /audit/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const entry = auditLog.find(e => e.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Entrada de auditoria não encontrada.', code: 'NOT_FOUND' });
  return res.status(200).json(entry);
});

module.exports = router;
