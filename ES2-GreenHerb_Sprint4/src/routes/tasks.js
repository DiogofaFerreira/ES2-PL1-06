const express = require('express');
const router  = express.Router();
const taskService = require('../services/taskService');
const { tasks, batches } = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

router.get('/', authenticate, (req, res) => {
  const { batchId, type, status } = req.query;
  let result = [...tasks];
  if (batchId) result = result.filter(t => t.batchId === batchId);
  if (type)    result = result.filter(t => t.type === type);
  if (status)  result = result.filter(t => t.status === status);
  return res.status(200).json(result);
});

router.post('/', authenticate, (req, res) => {
  const { batchId, type, description, scheduledAt } = req.body;

  if (!batchId || !type) {
    return res.status(400).json({ error: 'Campos obrigatórios: batchId, type.', code: 'MISSING_FIELDS' });
  }

  const batch = batches.find(b => b.id === batchId);
  if (!batch) return res.status(404).json({ error: 'Lote não encontrado.', code: 'BATCH_NOT_FOUND' });

  try {
    const task = taskService.createTask({ type, description, scheduledAt }, batch, req.user.id);
    tasks.push(task);
    logAction(req.user.id, 'CREATE_TASK', { taskId: task.id, batchId, type }, require('../data/store').auditLog);
    return res.status(201).json(task);
  } catch (err) {
    return res.status(err.status || 422).json({ error: err.message, code: err.code });
  }
});

module.exports = router;
