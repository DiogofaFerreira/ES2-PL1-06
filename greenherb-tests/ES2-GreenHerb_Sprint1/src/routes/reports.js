// ============================================================
// Recurso: /reports
// Exporta dados em CSV ou JSON (Excel simulado via JSON)
// Endpoints:
//   GET /reports/batches     → relatório de lotes
//   GET /reports/alerts      → relatório de alertas
//   GET /reports/audit       → relatório de auditoria
// Query params: format=csv|json  (default: json)
// ============================================================

const express = require('express');
const router  = express.Router();

const { batches, alerts, auditLog, plans, herbs } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

// ── Conversor de array de objetos para CSV ─────────────────────────
function toCSV(data, columns) {
  if (!data.length) return columns.join(',') + '\n';
  const header = columns.join(',');
  const rows = data.map(row =>
    columns.map(col => {
      const val = row[col];
      if (val === null || val === undefined) return '';
      // Escapa campos com vírgulas ou aspas
      const str = String(val);
      return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
    }).join(',')
  );
  return [header, ...rows].join('\n');
}

// ------------------------------------------------------------------
// GET /reports/batches
// ------------------------------------------------------------------
router.get('/batches', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const { format = 'json', state } = req.query;

  let data = batches.map(b => {
    const plan = plans.find(p => p.id === b.planId);
    const totalLosses = b.losses.reduce((sum, l) => sum + (l.quantity || 0), 0);
    return {
      id:          b.id,
      name:        b.name,
      state:       b.state,
      planName:    plan?.name || '',
      planType:    plan?.type || '',
      totalUnits:  b.totalUnits,
      totalLosses,
      netUnits:    b.totalUnits - totalLosses,
      startDate:   b.startDate,
      endDate:     b.endDate || '',
    };
  });

  if (state) data = data.filter(b => b.state === state);

  logAction(req.user.id, 'EXPORT_REPORT', { report: 'batches', format });

  if (format === 'csv') {
    const columns = ['id', 'name', 'state', 'planName', 'planType', 'totalUnits', 'totalLosses', 'netUnits', 'startDate', 'endDate'];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="batches_report.csv"');
    return res.status(200).send(toCSV(data, columns));
  }

  return res.status(200).json(data);
});

// ------------------------------------------------------------------
// GET /reports/alerts
// ------------------------------------------------------------------
router.get('/alerts', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const { format = 'json', type, status } = req.query;

  let data = alerts.map(a => ({
    id:            a.id,
    batchId:       a.batchId,
    type:          a.type,
    parameter:     a.parameter,
    value:         a.value,
    limitMin:      a.limitMin,
    limitMax:      a.limitMax,
    status:        a.status,
    justification: a.justification || '',
    resolvedAt:    a.resolvedAt || '',
    createdAt:     a.createdAt,
  }));

  if (type)   data = data.filter(a => a.type === type);
  if (status) data = data.filter(a => a.status === status);

  logAction(req.user.id, 'EXPORT_REPORT', { report: 'alerts', format });

  if (format === 'csv') {
    const columns = ['id', 'batchId', 'type', 'parameter', 'value', 'limitMin', 'limitMax', 'status', 'justification', 'resolvedAt', 'createdAt'];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="alerts_report.csv"');
    return res.status(200).send(toCSV(data, columns));
  }

  return res.status(200).json(data);
});

// ------------------------------------------------------------------
// GET /reports/audit
// ------------------------------------------------------------------
router.get('/audit', authenticate, authorize('Administrador'), (req, res) => {
  const { format = 'json', userId } = req.query;

  let data = auditLog.map(e => ({
    id:        e.id,
    userId:    e.userId,
    action:    e.action,
    details:   JSON.stringify(e.details),
    timestamp: e.timestamp,
  }));

  if (userId) data = data.filter(e => e.userId === userId);

  logAction(req.user.id, 'EXPORT_REPORT', { report: 'audit', format });

  if (format === 'csv') {
    const columns = ['id', 'userId', 'action', 'details', 'timestamp'];
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="audit_report.csv"');
    return res.status(200).send(toCSV(data, columns));
  }

  return res.status(200).json(data);
});

module.exports = router;
