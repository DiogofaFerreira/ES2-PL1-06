// ============================================================
// Recurso: /tasks (Tarefas operacionais)
// Tipos: rega | fertilização | colheita | monitorização
// Endpoints:
//   GET    /tasks           → lista tarefas (filtro por batchId, type, status)
//   POST   /tasks           → cria tarefa
//   GET    /tasks/:id       → detalhe
//   PATCH  /tasks/:id       → atualiza / conclui tarefa
//   DELETE /tasks/:id       → remove (Admin)
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { tasks, batches } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

const VALID_TYPES   = ['rega', 'fertilização', 'colheita', 'monitorização'];
const VALID_STATUSES = ['pendente', 'em curso', 'concluída', 'cancelada'];

// ------------------------------------------------------------------
// GET /tasks
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  const { batchId, type, status } = req.query;
  let result = [...tasks];
  if (batchId) result = result.filter(t => t.batchId === batchId);
  if (type)    result = result.filter(t => t.type === type);
  if (status)  result = result.filter(t => t.status === status);
  return res.status(200).json(result);
});

// ------------------------------------------------------------------
// POST /tasks
// Body: { batchId, type, description, scheduledAt }
// ------------------------------------------------------------------
router.post('/', authenticate, (req, res) => {
  const { batchId, type, description, scheduledAt } = req.body;

  if (!batchId || !type) {
    return res.status(400).json({ error: 'Campos obrigatórios: batchId, type.', code: 'MISSING_FIELDS' });
  }

  if (!VALID_TYPES.includes(type)) {
    return res.status(400).json({
      error: `Tipo inválido. Valores aceites: ${VALID_TYPES.join(', ')}.`,
      code: 'INVALID_TYPE',
    });
  }

  const batch = batches.find(b => b.id === batchId);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'BATCH_NOT_FOUND' });

  if (batch.state !== 'ativo') {
    return res.status(422).json({ error: 'Só é possível criar tarefas em lotes ativos.', code: 'BATCH_NOT_ACTIVE' });
  }

  const task = {
    id: uuidv4(),
    batchId,
    type,
    description: description || null,
    status: 'pendente',
    scheduledAt: scheduledAt || null,
    completedAt: null,
    completedBy: null,
    createdBy: req.user.id,
    createdAt: new Date().toISOString(),
  };

  tasks.push(task);
  logAction(req.user.id, 'CREATE_TASK', { taskId: task.id, batchId, type });
  return res.status(201).json(task);
});

// ------------------------------------------------------------------
// GET /tasks/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Tarefa não encontrada.', code: 'NOT_FOUND' });
  return res.status(200).json(task);
});

// ------------------------------------------------------------------
// PATCH /tasks/:id
// Body: { status, description, scheduledAt }
// ------------------------------------------------------------------
router.patch('/:id', authenticate, (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Tarefa não encontrada.', code: 'NOT_FOUND' });

  const { status, description, scheduledAt } = req.body;

  if (status) {
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Estado inválido. Valores aceites: ${VALID_STATUSES.join(', ')}.`,
        code: 'INVALID_STATUS',
      });
    }
    task.status = status;
    if (status === 'concluída') {
      task.completedAt = new Date().toISOString();
      task.completedBy = req.user.id;
    }
  }

  if (description !== undefined) task.description = description;
  if (scheduledAt !== undefined) task.scheduledAt  = scheduledAt;
  task.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'UPDATE_TASK', { taskId: task.id, status });
  return res.status(200).json(task);
});

// ------------------------------------------------------------------
// DELETE /tasks/:id
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const idx = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Tarefa não encontrada.', code: 'NOT_FOUND' });

  tasks.splice(idx, 1);
  logAction(req.user.id, 'DELETE_TASK', { taskId: req.params.id });
  return res.status(204).send();
});

module.exports = router;
