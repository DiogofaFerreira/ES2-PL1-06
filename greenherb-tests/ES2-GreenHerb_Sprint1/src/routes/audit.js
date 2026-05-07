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

// ------------------------------------------------------------------
// GET /audit
// ------------------------------------------------------------------
router.get('/', authenticate, authorize('Administrador'), (req, res) => {
  const { userId, action, from, to } = req.query;

  let result = [...auditLog];

  if (userId) result = result.filter(e => e.userId === userId);
  if (action) result = result.filter(e => e.action === action);

  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate)) result = result.filter(e => new Date(e.timestamp) >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate)) result = result.filter(e => new Date(e.timestamp) <= toDate);
  }

  // Ordem cronológica descendente (mais recente primeiro)
  result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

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
