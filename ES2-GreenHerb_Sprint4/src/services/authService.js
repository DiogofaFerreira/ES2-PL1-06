const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

function loginUser(email, password, usersArray, jwtSecret, expiresIn, logActionFn) {
  if (!email || !password) {
    const error = new Error('Os campos email e password são obrigatórios.');
    error.code = 'MISSING_FIELDS';
    error.status = 400;
    throw error;
  }

  const user = usersArray.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user || !bcrypt.compareSync(password, user.password)) {
    const error = new Error('Credenciais inválidas.');
    error.code = 'INVALID_CREDENTIALS';
    error.status = 401;
    throw error;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn }
  );

  if (typeof logActionFn === 'function') {
    logActionFn(user.id, 'LOGIN', { email: user.email });
  }

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    }
  };
}

module.exports = {
  loginUser
};
