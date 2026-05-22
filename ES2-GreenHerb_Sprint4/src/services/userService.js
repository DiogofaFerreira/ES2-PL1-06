const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

const VALID_ROLES = ['Técnico', 'Responsável', 'Administrador'];

/**
 * Cria um novo utilizador com validações de negócio
 */
function createUser(userData, usersArray) {
  const { name, email, password, role } = userData;

  if (!name || !email || !password || !role) {
    const err = new Error('Campos obrigatórios: name, email, password, role.');
    err.status = 400;
    throw err;
  }

  // Validação básica de formato de email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    const err = new Error('Formato de email inválido.');
    err.status = 400;
    throw err;
  }

  if (!VALID_ROLES.includes(role)) {
    const err = new Error('Perfil inválido.');
    err.code = 'INVALID_ROLE';
    err.status = 400;
    throw err;
  }

  if (usersArray.find(u => u.email.toLowerCase() === email.toLowerCase())) {
    const err = new Error('Email já em uso.');
    err.code = 'EMAIL_CONFLICT';
    err.status = 409;
    throw err;
  }

  const newUser = {
    id: uuidv4(),
    name,
    email,
    password: bcrypt.hashSync(password, 8),
    role,
    createdAt: new Date().toISOString()
  };

  usersArray.push(newUser);
  return newUser;
}

/**
 * Atualiza dados de um utilizador
 */
function updateUser(id, updateData, usersArray) {
  const user = usersArray.find(u => u.id === id);
  if (!user) {
    const err = new Error('Utilizador não encontrado.');
    err.status = 404;
    throw err;
  }

  const { name, email, password, role } = updateData;

  if (role && !VALID_ROLES.includes(role)) {
    const err = new Error('Perfil inválido.');
    err.code = 'INVALID_ROLE';
    err.status = 400;
    throw err;
  }

  if (email && email !== user.email) {
    if (usersArray.find(u => u.email.toLowerCase() === email.toLowerCase() && u.id !== id)) {
      const err = new Error('Email já em uso.');
      err.code = 'EMAIL_CONFLICT';
      err.status = 409;
      throw err;
    }
    user.email = email;
  }

  if (name) user.name = name;
  if (password) user.password = bcrypt.hashSync(password, 8);
  if (role) user.role = role;
  
  user.updatedAt = new Date().toISOString();
  return user;
}

/**
 * Remove um utilizador (com proteção de auto-eliminação)
 */
function deleteUser(targetId, currentUserId, usersArray) {
  if (targetId === currentUserId) {
    const err = new Error('Não pode eliminar a sua própria conta.');
    err.code = 'SELF_DELETE';
    err.status = 400;
    throw err;
  }

  const idx = usersArray.findIndex(u => u.id === targetId);
  if (idx === -1) {
    const err = new Error('Utilizador não encontrado.');
    err.status = 404;
    throw err;
  }

  usersArray.splice(idx, 1);
  return true;
}

module.exports = {
  createUser,
  updateUser,
  deleteUser,
  VALID_ROLES
};
