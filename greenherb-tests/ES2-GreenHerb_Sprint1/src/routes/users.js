// ============================================================
// Recurso: /users
// Endpoints:
//   GET    /users          → lista utilizadores (Admin)
//   POST   /users          → cria utilizador    (Admin)
//   GET    /users/:id      → detalhe            (Admin ou próprio)
//   PATCH  /users/:id      → atualiza           (Admin)
//   DELETE /users/:id      → remove             (Admin)
// ============================================================

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');


const { authenticate, authorize } = require('../middleware/auth');


const VALID_ROLES = ['Técnico', 'Responsável', 'Administrador'];

// ------------------------------------------------------------------
// GET /users  — lista todos (apenas Administrador)
// ------------------------------------------------------------------
router.get('/', authenticate, authorize('Administrador'), (req, res) => {
  const safeUsers = users.map(({ password: _, ...u }) => u);
  return res.status(200).json(safeUsers);
});

// ------------------------------------------------------------------
// POST /users  — cria utilizador (apenas Administrador)
// Body: { name, email, password, role }
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Administrador'), (req, res) => {
  const { name, email, password, role } = req.body;

  // Campos obrigatórios
  if (!name || !email || !password || !role) {
    return res.status(400).json({
      error: 'Campos obrigatórios: name, email, password, role.',
      code: 'MISSING_FIELDS',
    });
  }

  // Validar perfil
  if (!VALID_ROLES.includes(role)) {
    return res.status(400).json({
      error: `Perfil inválido. Valores aceites: ${VALID_ROLES.join(', ')}.`,
      code: 'INVALID_ROLE',
    });
  }

  // Email único
  if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    return res.status(409).json({
      error: 'Já existe um utilizador com este email.',
      code: 'EMAIL_CONFLICT',
    });
  }

  const newUser = {
    id: uuidv4(),
    name,
    email,
    password: bcrypt.hashSync(password, 8),
    role,
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  logAction(req.user.id, 'CREATE_USER', { newUserId: newUser.id, role });

  const { password: _, ...safeUser } = newUser;
  return res.status(201).json(safeUser);
});

// ------------------------------------------------------------------
// GET /users/:id  — detalhe (Admin ou o próprio utilizador)
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const isAdmin = req.user.role === 'Administrador';
  const isSelf = req.user.id === req.params.id;

  if (!isAdmin && !isSelf) {
    return res.status(403).json({
      error: 'Sem permissão para consultar este utilizador.',
      code: 'FORBIDDEN',
    });
  }

  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilizador não encontrado.', code: 'NOT_FOUND' });
  }

  const { password: _, ...safeUser } = user;
  return res.status(200).json(safeUser);
});

// ------------------------------------------------------------------
// PATCH /users/:id  — atualiza nome, email ou password (Admin)
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const user = users.find(u => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilizador não encontrado.', code: 'NOT_FOUND' });
  }

  const { name, email, password, role } = req.body;

  if (role && !VALID_ROLES.includes(role)) {
    return res.status(400).json({
      error: `Perfil inválido. Valores aceites: ${VALID_ROLES.join(', ')}.`,
      code: 'INVALID_ROLE',
    });
  }

  if (email && email !== user.email) {
    const conflict = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== user.id);
    if (conflict) {
      return res.status(409).json({ error: 'Email já em uso.', code: 'EMAIL_CONFLICT' });
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (password) user.password = bcrypt.hashSync(password, 8);
  if (role) user.role = role;

  logAction(req.user.id, 'UPDATE_USER', { targetUserId: user.id });

  const { password: _, ...safeUser } = user;
  return res.status(200).json(safeUser);
});

// ------------------------------------------------------------------
// DELETE /users/:id  — remove utilizador (Admin)
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const idx = users.findIndex(u => u.id === req.params.id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Utilizador não encontrado.', code: 'NOT_FOUND' });
  }

  // Não pode apagar a si mesmo
  if (users[idx].id === req.user.id) {
    return res.status(400).json({
      error: 'Não pode eliminar a sua própria conta.',
      code: 'SELF_DELETE',
    });
  }

  users.splice(idx, 1);
  logAction(req.user.id, 'DELETE_USER', { deletedUserId: req.params.id });

  return res.status(204).send();
});

module.exports = router;
