// ============================================================
// Recurso: /users
// ============================================================

const express = require('express');
const router = express.Router();
const userService = require('../services/userService');
const { users } = require('../data/store');
const { logAction } = require('../services/auditService');
const { auditLog } = require('../data/store'); // Importar o array de logs
const { authenticate, authorize } = require('../middleware/auth');

// ------------------------------------------------------------------
// GET /users  — lista todos (apenas Administrador)
// ------------------------------------------------------------------
router.get('/', authenticate, authorize('Administrador'), (req, res) => {
  const safeUsers = users.map(({ password: _, ...u }) => u);
  return res.status(200).json(safeUsers);
});

// ------------------------------------------------------------------
// POST /users  — cria utilizador (apenas Administrador)
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Administrador'), (req, res) => {
  try {
    const newUser = userService.createUser(req.body, users);
    
    logAction(req.user.id, 'CREATE_USER', { newUserId: newUser.id, role: newUser.role }, auditLog);

    const { password: _, ...safeUser } = newUser;
    return res.status(201).json(safeUser);
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message, code: err.code });
  }
});

// ------------------------------------------------------------------
// GET /users/:id  — detalhe (Admin ou o próprio utilizador)
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const isAdmin = req.user.role === 'Administrador';
  const isSelf = req.user.id === req.params.id;

  if (!isAdmin && !isSelf) {
    return res.status(403).json({ error: 'Sem permissão.', code: 'FORBIDDEN' });
  }

  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'Não encontrado.', code: 'NOT_FOUND' });

  const { password: _, ...safeUser } = user;
  return res.status(200).json(safeUser);
});

// ------------------------------------------------------------------
// PATCH /users/:id  — atualiza (Admin)
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Administrador'), (req, res) => {
  try {
    const user = userService.updateUser(req.params.id, req.body, users);
    logAction(req.user.id, 'UPDATE_USER', { targetUserId: user.id }, auditLog);
    
    const { password: _, ...safeUser } = user;
    return res.status(200).json(safeUser);
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message, code: err.code });
  }
});

// ------------------------------------------------------------------
// DELETE /users/:id  — remove (Admin)
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  try {
    userService.deleteUser(req.params.id, req.user.id, users);
    logAction(req.user.id, 'DELETE_USER', { deletedUserId: req.params.id }, auditLog);
    return res.status(204).send();
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message, code: err.code });
  }
});

module.exports = router;
