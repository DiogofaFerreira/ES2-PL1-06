// ============================================================
// Recurso: /auth
// Endpoints: POST /auth/login | POST /auth/refresh
// ============================================================

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config');
const { authenticate } = require('../middleware/auth');

// ------------------------------------------------------------------
// POST /auth/login
// Body: { email, password }
// Resposta: 200 { token, user } | 400 campos em falta | 401 credenciais inválidas
// ------------------------------------------------------------------
router.post('/login', (req, res) => {
  const { email, password } = req.body;

  // Validação básica de campos obrigatórios
  if (!email || !password) {
    return res.status(400).json({
      error: 'Os campos email e password são obrigatórios.',
      code: 'MISSING_FIELDS',
    });
  }

  // Procura o utilizador pelo email (case-insensitive)
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({
      error: 'Credenciais inválidas.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  // Gera o token JWT
  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  logAction(user.id, 'LOGIN', { email: user.email });

  return res.status(200).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// ------------------------------------------------------------------
// POST /auth/refresh
// Header: Authorization: Bearer <token>  (pode estar expirado)
// Resposta: 200 { token } | 401 token inválido
// ------------------------------------------------------------------
router.post('/refresh', (req, res) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Token em falta.',
      code: 'MISSING_TOKEN',
    });
  }

  const oldToken = authHeader.split(' ')[1];

  let decoded;
  try {
    // ignoreExpiration: permite renovar mesmo que expirado
    decoded = jwt.verify(oldToken, JWT_SECRET, { ignoreExpiration: true });
  } catch {
    return res.status(401).json({
      error: 'Token inválido, não é possível renovar.',
      code: 'INVALID_TOKEN',
    });
  }

  // Confirma que o utilizador ainda existe
  const user = users.find(u => u.id === decoded.id);
  if (!user) {
    return res.status(401).json({
      error: 'Utilizador não encontrado.',
      code: 'USER_NOT_FOUND',
    });
  }

  const newToken = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  logAction(user.id, 'TOKEN_REFRESH', {});

  return res.status(200).json({ token: newToken });
});

// ------------------------------------------------------------------
// GET /auth/me  — devolve o utilizador autenticado
// ------------------------------------------------------------------
router.get('/me', authenticate, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Utilizador não encontrado.', code: 'NOT_FOUND' });
  }
  const { password: _, ...safeUser } = user;
  return res.status(200).json(safeUser);
});

module.exports = router;
