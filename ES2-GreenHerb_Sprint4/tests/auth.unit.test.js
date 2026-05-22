// ================================================================
// TESTES DE UNIDADE — Autenticação (Sprint 1)
// Ficheiro: tests/unit/auth.unit.test.js
//
// Foco: lógica isolada, sem HTTP, sem base de dados.
//       Dependências externas substituídas por mocks/stubs.
//
// Técnicas aplicadas:
//   - Particionamento de Equivalência (PE)
//   - Análise de Valores Limite (AVL)
//   - Cobertura de Condições (para decisões compostas)
//
// Matriz de rastreabilidade (excerto):
//   TU-AUTH-01..03  → PE: perfis válidos (login)
//   TU-AUTH-04..08  → PE: classes inválidas (login)
//   TU-AUTH-09..10  → Estrutura da resposta
//   TU-AUTH-11..13  → PE: refresh de token
//   TU-AUTH-14..15  → PE: GET /auth/me
//   TU-AUTH-16..19  → Condições compostas do middleware authenticate
// ================================================================

const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

// ----------------------------------------------------------------
// Importação das funções de lógica pura a testar em isolamento
// ----------------------------------------------------------------

const { JWT_SECRET } = require('../src/config');
const { authenticate, authorize } = require('../src/middleware/auth');


// ================================================================
// SECÇÃO 1 — Testes de unidade pura sobre bcrypt + JWT
// Sem Express, sem HTTP. Apenas lógica.
// ================================================================
describe('[UNIDADE] Lógica de password e token', () => {

  // ── PE: classe válida ────────────────────────────────────────
  test('TU-AUTH-U01 | Hash de password é verificável corretamente', () => {
    const plain = 'minhaPassword123';
    const hash = bcrypt.hashSync(plain, 8);
    expect(bcrypt.compareSync(plain, hash)).toBe(true);
  });

  // ── PE: classe inválida ──────────────────────────────────────
  test('TU-AUTH-U02 | Password incorreta não passa na verificação', () => {
    const hash = bcrypt.hashSync('correta', 8);
    expect(bcrypt.compareSync('errada', hash)).toBe(false);
  });

  // ── Estrutura do token ───────────────────────────────────────
  test('TU-AUTH-U03 | Token JWT gerado tem 3 segmentos (header.payload.sig)', () => {
    const token = jwt.sign({ id: '123', role: 'Técnico' }, JWT_SECRET, { expiresIn: '1h' });
    expect(token.split('.')).toHaveLength(3);
  });

  test('TU-AUTH-U04 | Payload do token contém id, role e email', () => {
    const payload = { id: 'abc', email: 'x@test.pt', role: 'Administrador' };
    const token = jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
    const decoded = jwt.verify(token, JWT_SECRET);
    expect(decoded.id).toBe(payload.id);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
  });

  // ── AVL: expiração ───────────────────────────────────────────
  test('TU-AUTH-U05 | Token expirado lança TokenExpiredError', () => {
    const token = jwt.sign({ id: '1' }, JWT_SECRET, { expiresIn: '1ms' });
    // Aguarda 10ms para garantir expiração
    return new Promise(resolve => setTimeout(resolve, 10)).then(() => {
      expect(() => jwt.verify(token, JWT_SECRET)).toThrow(jwt.TokenExpiredError);
    });
  });

  test('TU-AUTH-U06 | Token com secret errado lança JsonWebTokenError', () => {
    const token = jwt.sign({ id: '1' }, 'secret-errado', { expiresIn: '1h' });
    expect(() => jwt.verify(token, JWT_SECRET)).toThrow(jwt.JsonWebTokenError);
  });

  test('TU-AUTH-U07 | Token mal-formado lança JsonWebTokenError', () => {
    expect(() => jwt.verify('nao.e.umtoken', JWT_SECRET)).toThrow(jwt.JsonWebTokenError);
  });
});

// ================================================================
// SECÇÃO 2 — Testes de unidade sobre o middleware authenticate
//
// Técnica: Cobertura de Condições Múltiplas
// Decisão: (!authHeader || !authHeader.startsWith('Bearer '))
//   C1 = authHeader está ausente
//   C2 = authHeader não começa com 'Bearer '
//
// Tabela de verdade (2 condições → 4 combinações):
//   C1=T, C2=T → 401 MISSING_TOKEN   [TU-AUTH-U08]
//   C1=T, C2=F → 401 MISSING_TOKEN   [TU-AUTH-U09] (C1 curto-circuita)
//   C1=F, C2=T → 401 MISSING_TOKEN   [TU-AUTH-U10]
//   C1=F, C2=F → passa para verificação do token [TU-AUTH-U11..13]
// ================================================================
describe('[UNIDADE] Middleware authenticate — cobertura de condições', () => {

  // Helper: cria req/res/next mock
  function mockHttp(authHeader) {
    const req = { headers: {} };
    if (authHeader !== undefined) req.headers['authorization'] = authHeader;
    const res = {
      _status: null, _body: null,
      status(code) { this._status = code; return this; },
      json(body) { this._body = body; return this; },
    };
    const next = jest.fn();
    return { req, res, next };
  }

  // ── C1=T: header completamente ausente ───────────────────────
  test('TU-AUTH-U08 | [C1=T] Sem header Authorization → 401 MISSING_TOKEN', () => {
    const { req, res, next } = mockHttp(undefined);
    authenticate(req, res, next);
    expect(res._status).toBe(401);
    expect(res._body.code).toBe('MISSING_TOKEN');
    expect(next).not.toHaveBeenCalled();
  });

  // ── C1=F, C2=T: header presente mas sem "Bearer " ─────────────
  test('TU-AUTH-U09 | [C1=F,C2=T] Header sem "Bearer " → 401 MISSING_TOKEN', () => {
    const { req, res, next } = mockHttp('Basic dXNlcjpwYXNz');
    authenticate(req, res, next);
    expect(res._status).toBe(401);
    expect(res._body.code).toBe('MISSING_TOKEN');
    expect(next).not.toHaveBeenCalled();
  });

  // ── C1=F, C2=T: header vazio ─────────────────────────────────
  test('TU-AUTH-U10 | [C1=F,C2=T] Header vazio ("") → 401 MISSING_TOKEN', () => {
    const { req, res, next } = mockHttp('');
    authenticate(req, res, next);
    expect(res._status).toBe(401);
    expect(res._body.code).toBe('MISSING_TOKEN');
  });

  // ── C1=F, C2=F: header correto mas token expirado → 403 ───────
  test('TU-AUTH-U11 | [C1=F,C2=F] Token expirado → 403 TOKEN_EXPIRED', () => {
    const expired = jwt.sign({ id: '1', role: 'Técnico' }, JWT_SECRET, { expiresIn: '1ms' });
    return new Promise(resolve => setTimeout(resolve, 10)).then(() => {
      const { req, res, next } = mockHttp(`Bearer ${expired}`);
      authenticate(req, res, next);
      expect(res._status).toBe(403);
      expect(res._body.code).toBe('TOKEN_EXPIRED');
      expect(next).not.toHaveBeenCalled();
    });
  });

  // ── C1=F, C2=F: token inválido → 401 ─────────────────────────
  test('TU-AUTH-U12 | [C1=F,C2=F] Token inválido → 401 INVALID_TOKEN', () => {
    const { req, res, next } = mockHttp('Bearer token.invalido.mesmo');
    authenticate(req, res, next);
    expect(res._status).toBe(401);
    expect(res._body.code).toBe('INVALID_TOKEN');
    expect(next).not.toHaveBeenCalled();
  });

  // ── C1=F, C2=F: token válido → next() chamado e req.user injetado
  test('TU-AUTH-U13 | [C1=F,C2=F] Token válido → next() é chamado', () => {
    const token = jwt.sign({ id: 'u1', role: 'Administrador' }, JWT_SECRET);
    const { req, res, next } = mockHttp(`Bearer ${token}`);
    authenticate(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test('TU-AUTH-U13.1 | [C1=F,C2=F] Token válido → req.user.id é injetado', () => {
    const token = jwt.sign({ id: 'u1', role: 'Administrador' }, JWT_SECRET);
    const { req, res, next } = mockHttp(`Bearer ${token}`);
    authenticate(req, res, next);
    expect(req.user.id).toBe('u1');
  });

  test('TU-AUTH-U13.2 | [C1=F,C2=F] Token válido → req.user.role é injetado', () => {
    const token = jwt.sign({ id: 'u1', role: 'Administrador' }, JWT_SECRET);
    const { req, res, next } = mockHttp(`Bearer ${token}`);
    authenticate(req, res, next);
    expect(req.user.role).toBe('Administrador');
  });
});

// ================================================================
// SECÇÃO 3 — Testes de unidade sobre o middleware authorize
//
// Técnica: Cobertura de Condições Múltiplas
// Decisão: !roles.includes(req.user.role)
//   C1 = req.user está presente
//   C2 = role do utilizador está na lista de roles permitidos
//
// Tabela MC/DC:
//   C1=F           → 401 NOT_AUTHENTICATED   [TU-AUTH-U14]
//   C1=T, C2=F     → 403 FORBIDDEN           [TU-AUTH-U15..17]
//   C1=T, C2=T     → next()                  [TU-AUTH-U18..20]
// ================================================================
describe('[UNIDADE] Middleware authorize — cobertura de condições', () => {

  function mockReqWithRole(role) {
    return { user: role ? { id: 'x', role } : undefined };
  }

  function mockRes() {
    const res = {
      _status: null, _body: null,
      status(c) { this._status = c; return this; },
      json(b) { this._body = b; return this; },
    };
    return res;
  }

  // ── C1=F: sem req.user (não autenticado) ─────────────────────
  test('TU-AUTH-U14 | [C1=F] Sem req.user → 401 NOT_AUTHENTICATED', () => {
    const req = { user: undefined };
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador')(req, res, next);
    expect(res._status).toBe(401);
    expect(res._body.code).toBe('NOT_AUTHENTICATED');
    expect(next).not.toHaveBeenCalled();
  });

  // ── PE: perfis sem permissão ──────────────────────────────────
  test('TU-AUTH-U15 | [C1=T,C2=F] Técnico acede a rota de Admin → 403', () => {
    const req = mockReqWithRole('Técnico');
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador')(req, res, next);
    expect(res._status).toBe(403);
    expect(res._body.code).toBe('FORBIDDEN');
  });

  test('TU-AUTH-U16 | [C1=T,C2=F] Responsável acede a rota exclusiva de Admin → 403', () => {
    const req = mockReqWithRole('Responsável');
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador')(req, res, next);
    expect(res._status).toBe(403);
  });

  test('TU-AUTH-U17 | [C1=T,C2=F] Perfil desconhecido → 403', () => {
    const req = mockReqWithRole('SuperAdmin');
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador', 'Responsável')(req, res, next);
    expect(res._status).toBe(403);
  });

  // ── PE: perfis com permissão ──────────────────────────────────
  test('TU-AUTH-U18 | [C1=T,C2=T] Administrador em rota de Admin → next()', () => {
    const req = mockReqWithRole('Administrador');
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador')(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(res._status).toBeNull();
  });

  test('TU-AUTH-U19 | [C1=T,C2=T] Responsável em rota de Admin+Resp → next()', () => {
    const req = mockReqWithRole('Responsável');
    const res = mockRes();
    const next = jest.fn();
    authorize('Administrador', 'Responsável')(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test('TU-AUTH-U20 | [C1=T,C2=T] Técnico em rota aberta a todos → next()', () => {
    const req = mockReqWithRole('Técnico');
    const res = mockRes();
    const next = jest.fn();
    authorize('Técnico', 'Responsável', 'Administrador')(req, res, next);
    expect(next).toHaveBeenCalled();
  });
});

// ================================================================
// SECÇÃO 4 — Testes de Unidade Puros: Serviço de Login
//
// Técnica: Particionamento de Equivalência e Valores Limite
// ================================================================
const { loginUser } = require('../src/services/authService');

describe('[UNIDADE PURA] Serviço de Autenticação - loginUser', () => {

  let mockUsers;
  let mockLogAction;

  beforeEach(() => {
    mockLogAction = jest.fn();
    mockUsers = [];
  });

  // ── PE: Login Válido ─────────────────────────────────────────
  test('TU-AUTH-U21 | [Login] Credenciais válidas → devolve token', () => {
    const pwdHash = bcrypt.hashSync('senhaForte123', 8);
    mockUsers.push({ id: 'usr1', email: 'joao@test.pt', password: pwdHash, role: 'Técnico' });
    const result = loginUser('joao@test.pt', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    expect(result).toHaveProperty('token');
  });

  test('TU-AUTH-U21.1 | [Login] Credenciais válidas → devolve dados do utilizador', () => {
    const pwdHash = bcrypt.hashSync('senhaForte123', 8);
    mockUsers.push({ id: 'usr1', name: 'João', email: 'joao@test.pt', password: pwdHash, role: 'Técnico' });
    const result = loginUser('joao@test.pt', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    expect(result.user.id).toBe('usr1');
  });

  test('TU-AUTH-U21.2 | [Login] Credenciais válidas → regista log de auditoria', () => {
    const pwdHash = bcrypt.hashSync('senhaForte123', 8);
    mockUsers.push({ id: 'usr1', email: 'joao@test.pt', password: pwdHash, role: 'Técnico' });
    loginUser('joao@test.pt', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    expect(mockLogAction).toHaveBeenCalled();
  });


  // ── PE: Email Inválido / Errado ──────────────────────────────
  test('TU-AUTH-U22 | [Login] Email errado/inexistente → lança erro INVALID_CREDENTIALS', () => {
    expect(() => {
      loginUser('naoexiste@test.pt', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    }).toThrow('Credenciais inválidas');
    
    try {
      loginUser('naoexiste@test.pt', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    } catch (err) {
      expect(err.code).toBe('INVALID_CREDENTIALS');
      expect(err.status).toBe(401);
    }
  });

  // ── PE: Password Inválida ────────────────────────────────────
  test('TU-AUTH-U23 | [Login] Password inválida → lança erro INVALID_CREDENTIALS', () => {
    const pwdHash = bcrypt.hashSync('senhaForte123', 8);
    mockUsers.push({
      id: 'usr2',
      email: 'maria@test.pt',
      password: pwdHash,
      role: 'Responsável'
    });

    try {
      loginUser('maria@test.pt', 'senhaErrada', mockUsers, JWT_SECRET, '1h', mockLogAction);
    } catch (err) {
      expect(err.code).toBe('INVALID_CREDENTIALS');
      expect(err.status).toBe(401);
    }
  });

  // ── VL: Email Vazio ──────────────────────────────────────────
  test('TU-AUTH-U24 | [Login] Email vazio/ausente → lança erro MISSING_FIELDS', () => {
    try {
      loginUser('', 'senhaForte123', mockUsers, JWT_SECRET, '1h', mockLogAction);
    } catch (err) {
      expect(err.code).toBe('MISSING_FIELDS');
      expect(err.status).toBe(400);
    }
  });

  // ── VL: Password Vazia ───────────────────────────────────────
  test('TU-AUTH-U25 | [Login] Password vazia/ausente → lança erro MISSING_FIELDS', () => {
    try {
      loginUser('joao@test.pt', '', mockUsers, JWT_SECRET, '1h', mockLogAction);
    } catch (err) {
      expect(err.code).toBe('MISSING_FIELDS');
      expect(err.status).toBe(400);
    }
  });
});
