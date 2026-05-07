// ============================================================
// Recurso: /batches (Lotes de cultivo)
// Estados: ativo → concluído | comprometido
// Endpoints:
//   GET    /batches                    → lista lotes
//   POST   /batches                    → cria lote (Responsável/Admin)
//   GET    /batches/:id                → detalhe
//   PATCH  /batches/:id/state          → transição de estado
//   POST   /batches/:id/losses         → regista perdas
//   POST   /batches/:id/split          → divide lote
//   POST   /batches/:id/applyplan      → aplica plano pontual ao lote
//   GET    /batches/:id/productivity   → calcula produtividade
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { batches, plans } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');
const { BATCH_TRANSITIONS } = require('../config');

// ── Cálculo de produtividade ───────────────────────────────────────
function calculateProductivity(batch) {
  if (!batch.endDate) throw new Error('Lote ainda não foi encerrado.');

  const plannedDays = batch.plannedDays || 1;
  const realDays    = Math.ceil((new Date(batch.endDate) - new Date(batch.startDate)) / 86400000);
  const totalUnits  = batch.totalUnits || 0;
  const losses      = batch.losses.reduce((sum, l) => sum + (l.quantity || 0), 0);
  const netUnits    = totalUnits - losses;

  return {
    plannedDays,
    realDays,
    totalUnits,
    losses,
    netUnits,
    yieldRate:     totalUnits > 0 ? +(netUnits / totalUnits * 100).toFixed(2) : 0,
    timeDeviation: realDays - plannedDays, // positivo = atrasado, negativo = adiantado
  };
}

// ------------------------------------------------------------------
// GET /batches
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { state, planId } = req.query;
  let result = [...batches];
  if (state)  result = result.filter(b => b.state === state);
  if (planId) result = result.filter(b => b.planId === planId);
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// POST /batches
// Body: { planId, name, totalUnits, plannedDays }
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const { planId, name, totalUnits, plannedDays } = req.body;

  if (!planId || !name) {
    return res.status(400).json({ error: 'Campos obrigatórios: planId, name.', code: 'MISSING_FIELDS' });
  }

  const plan = plans.find(p => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'PLAN_NOT_FOUND' });

  // Plano pontual tem de estar autorizado
  if (plan.type === 'pontual' && !plan.authorized) {
    return res.status(403).json({
      error: 'Plano pontual não autorizado pelo Responsável Técnico.',
      code: 'PLAN_NOT_AUTHORIZED',
    });
  }

  const batch = {
    id: uuidv4(),
    name,
    planId,
    state: 'ativo',
    totalUnits: totalUnits || 0,
    plannedDays: plannedDays || plan.cycleDays || null,
    startDate: new Date().toISOString(),
    endDate: null,
    losses: [],
    splits: [],
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  batches.push(batch);
  logAction(req.user.id, 'CREATE_BATCH', { batchId: batch.id, planId });
  return res.status(201).json(batch);
});

// ------------------------------------------------------------------
// GET /batches/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });
  return res.status(200).json(batch);
});

// ------------------------------------------------------------------
// PATCH /batches/:id/state  — transição de estado
// Body: { state }  → 'concluído' | 'comprometido'
// ------------------------------------------------------------------
router.patch('/:id/state', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });

  const { state } = req.body;
  if (!state) return res.status(400).json({ error: 'Campo obrigatório: state.', code: 'MISSING_FIELDS' });

  const allowed = BATCH_TRANSITIONS[batch.state] || [];
  if (!allowed.includes(state)) {
    return res.status(422).json({
      error: `Transição inválida: ${batch.state} → ${state}. Transições permitidas: ${allowed.join(', ') || 'nenhuma'}.`,
      code: 'INVALID_TRANSITION',
    });
  }

  batch.state   = state;
  batch.endDate = new Date().toISOString();

  logAction(req.user.id, 'BATCH_STATE_CHANGE', { batchId: batch.id, newState: state });
  return res.status(200).json(batch);
});

// ------------------------------------------------------------------
// POST /batches/:id/losses  — regista perda
// Body: { quantity, reason }
// ------------------------------------------------------------------
router.post('/:id/losses', authenticate, (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Só é possível registar perdas em lotes ativos.', code: 'BATCH_NOT_ACTIVE' });
  }

  const { quantity, reason } = req.body;
  if (!quantity || quantity <= 0) {
    return res.status(400).json({ error: 'quantity deve ser um número positivo.', code: 'INVALID_QUANTITY' });
  }

  const loss = { id: uuidv4(), quantity, reason: reason || null, recordedAt: new Date().toISOString(), recordedBy: req.user.id };
  batch.losses.push(loss);

  logAction(req.user.id, 'RECORD_LOSS', { batchId: batch.id, quantity });
  return res.status(201).json(loss);
});

// ------------------------------------------------------------------
// POST /batches/:id/split  — divide lote em dois
// Body: { quantityA, quantityB, nameA, nameB }
// ------------------------------------------------------------------
router.post('/:id/split', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Só é possível dividir lotes ativos.', code: 'BATCH_NOT_ACTIVE' });
  }

  const { quantityA, quantityB, nameA, nameB } = req.body;
  if (!quantityA || !quantityB || quantityA <= 0 || quantityB <= 0) {
    return res.status(400).json({ error: 'quantityA e quantityB devem ser números positivos.', code: 'INVALID_QUANTITIES' });
  }

  const batchA = {
    id: uuidv4(), name: nameA || `${batch.name} - A`, planId: batch.planId,
    state: 'ativo', totalUnits: quantityA, plannedDays: batch.plannedDays,
    startDate: new Date().toISOString(), endDate: null,
    losses: [], splits: [], parentBatchId: batch.id,
    createdBy: req.user.id, createdAt: new Date().toISOString(),
  };
  const batchB = {
    id: uuidv4(), name: nameB || `${batch.name} - B`, planId: batch.planId,
    state: 'ativo', totalUnits: quantityB, plannedDays: batch.plannedDays,
    startDate: new Date().toISOString(), endDate: null,
    losses: [], splits: [], parentBatchId: batch.id,
    createdBy: req.user.id, createdAt: new Date().toISOString(),
  };

  batches.push(batchA, batchB);
  batch.splits.push({ batchAId: batchA.id, batchBId: batchB.id, splitAt: new Date().toISOString() });
  batch.state = 'concluído';
  batch.endDate = new Date().toISOString();

  logAction(req.user.id, 'SPLIT_BATCH', { originalBatchId: batch.id, batchAId: batchA.id, batchBId: batchB.id });
  return res.status(201).json({ original: batch, batchA, batchB });
});

// ------------------------------------------------------------------
// POST /batches/:id/applyplan  — aplica plano pontual a lote existente
// Body: { planId }
// ------------------------------------------------------------------
router.post('/:id/applyplan', authenticate, authorize('Responsável', 'Administrador'), (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Só é possível aplicar planos a lotes ativos.', code: 'BATCH_NOT_ACTIVE' });
  }

  const { planId } = req.body;
  const plan = plans.find(p => p.id === planId);
  if (!plan) return res.status(404).json({ error: 'Plano não encontrado.', code: 'PLAN_NOT_FOUND' });

  if (plan.type === 'pontual' && !plan.authorized) {
    return res.status(403).json({
      error: 'Plano pontual não autorizado pelo Responsável Técnico.',
      code: 'PLAN_NOT_AUTHORIZED',
    });
  }

  batch.planId    = planId;
  batch.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'APPLY_PLAN', { batchId: batch.id, planId });
  return res.status(200).json(batch);
});

// ------------------------------------------------------------------
// GET /batches/:id/productivity
// ------------------------------------------------------------------
router.get('/:id/productivity', authenticate, (req, res) => {
  const batch = batches.find(b => b.id === req.params.id);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'NOT_FOUND' });

  try {
    const productivity = calculateProductivity(batch);
    return res.status(200).json(productivity);
  } catch (err) {
    return res.status(422).json({ error: err.message, code: 'PRODUCTIVITY_ERROR' });
  }
});

module.exports = router;
