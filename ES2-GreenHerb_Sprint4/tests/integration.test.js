// ================================================================
// TESTES DE INTEGRAÇÃO — GreenHerb API
// Ficheiro: tests/integration.test.js
// ================================================================

const request = require('supertest');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const app = require('../src/app');
const store = require('../src/data/store');
const { JWT_SECRET } = require('../src/config');

describe('[INTEGRAÇÃO] Endpoints da GreenHerb API', () => {
  let adminToken, responsavelToken, tecnicoToken;
  let adminUser, responsavelUser, tecnicoUser;

  beforeEach(() => {
    // Reset do estado da base de dados fictícia em memória
    store.users.length = 0;
    store.herbs.length = 0;
    store.plans.length = 0;
    store.batches.length = 0;
    store.tasks.length = 0;
    store.measurements.length = 0;
    store.alerts.length = 0;
    store.auditLog.length = 0;
    store.automation.length = 0;

    // Criação dos utilizadores iniciais encryptando a password
    const pwdHash = bcrypt.hashSync('password123', 8);

    adminUser = {
      id: 'usr-admin',
      name: 'Admin User',
      email: 'admin@greenherb.com',
      password: pwdHash,
      role: 'Administrador',
      createdAt: new Date().toISOString()
    };

    responsavelUser = {
      id: 'usr-resp',
      name: 'Responsável Técnico',
      email: 'responsavel@greenherb.com',
      password: pwdHash,
      role: 'Responsável',
      createdAt: new Date().toISOString()
    };

    tecnicoUser = {
      id: 'usr-tecnico',
      name: 'Técnico Agrícola',
      email: 'tecnico@greenherb.com',
      password: pwdHash,
      role: 'Técnico',
      createdAt: new Date().toISOString()
    };

    store.users.push(adminUser, responsavelUser, tecnicoUser);

    // Geração de tokens válidos para usar nos headers dos testes
    adminToken = jwt.sign({ id: adminUser.id, email: adminUser.email, role: adminUser.role }, JWT_SECRET, { expiresIn: '1h' });
    responsavelToken = jwt.sign({ id: responsavelUser.id, email: responsavelUser.email, role: responsavelUser.role }, JWT_SECRET, { expiresIn: '1h' });
    tecnicoToken = jwt.sign({ id: tecnicoUser.id, email: tecnicoUser.email, role: tecnicoUser.role }, JWT_SECRET, { expiresIn: '1h' });
  });

  // ------------------------------------------------------------------
  // 1. RECURSO: /auth (Autenticação)
  // ------------------------------------------------------------------
  describe('1. RECURSO: /auth', () => {
    test('TI-AUTH-01 | POST /auth/login | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@greenherb.com', password: 'password123' });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe('admin@greenherb.com');
    });

    test('TI-AUTH-02 | POST /auth/login | Campos em falta (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@greenherb.com' });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('MISSING_FIELDS');
    });

    test('TI-AUTH-03 | POST /auth/login | Credenciais inválidas (401 Unauthorized)', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({ email: 'admin@greenherb.com', password: 'password-errada' });

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('INVALID_CREDENTIALS');
    });

    test('TI-AUTH-04 | POST /auth/refresh | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .post('/auth/refresh')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
    });

    test('TI-AUTH-05 | POST /auth/refresh | Sem token (401 Unauthorized)', async () => {
      const res = await request(app)
        .post('/auth/refresh');

      expect(res.status).toBe(401);
      expect(res.body.code).toBe('MISSING_TOKEN');
    });

    test('TI-AUTH-06 | GET /auth/me | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .get('/auth/me')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body.email).toBe('tecnico@greenherb.com');
    });
  });

  // ------------------------------------------------------------------
  // 2. RECURSO: /users (Utilizadores)
  // ------------------------------------------------------------------
  describe('2. RECURSO: /users', () => {
    test('TI-USER-01 | GET /users | Sucesso como Admin (200 OK)', async () => {
      const res = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
    });

    test('TI-USER-02 | GET /users | Proibido como Técnico (403 Forbidden)', async () => {
      const res = await request(app)
        .get('/users')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(403);
      expect(res.body.code).toBe('FORBIDDEN');
    });

    test('TI-USER-03 | POST /users | Sucesso como Admin (201 Created)', async () => {
      const newUserPayload = {
        name: 'Carla Dias',
        email: 'carla@greenherb.com',
        password: 'password123',
        role: 'Responsável'
      };

      const res = await request(app)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(newUserPayload);

      expect(res.status).toBe(201);
      expect(res.body.email).toBe('carla@greenherb.com');
      expect(res.body).not.toHaveProperty('password');
    });

    test('TI-USER-04 | POST /users | Conflito de email (409 Conflict)', async () => {
      const res = await request(app)
        .post('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Duplicado',
          email: 'tecnico@greenherb.com',
          password: 'password123',
          role: 'Técnico'
        });

      expect(res.status).toBe(409);
      expect(res.body.code).toBe('EMAIL_CONFLICT');
    });

    test('TI-USER-05 | DELETE /users/:id | Sucesso (204 No Content)', async () => {
      const res = await request(app)
        .delete(`/users/${tecnicoUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(204);
      expect(store.users.find(u => u.id === tecnicoUser.id)).toBeUndefined();
    });

    test('TI-USER-06 | DELETE /users/:id | Auto-eliminação (400 Bad Request)', async () => {
      const res = await request(app)
        .delete(`/users/${adminUser.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('SELF_DELETE');
    });
  });

  // ------------------------------------------------------------------
  // 3. RECURSO: /herbs (Catálogo de Ervas Aromáticas)
  // ------------------------------------------------------------------
  describe('3. RECURSO: /herbs', () => {
    let herbId;

    beforeEach(() => {
      const herb = {
        id: 'herb-1',
        name: 'Hortelã',
        scientificName: 'Mentha spicata',
        description: 'Ideal para chás e culinária.'
      };
      store.herbs.push(herb);
      herbId = herb.id;
    });

    test('TI-HERB-01 | GET /herbs | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .get('/herbs')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('TI-HERB-02 | POST /herbs | Sucesso como Responsável (201 Created)', async () => {
      const res = await request(app)
        .post('/herbs')
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({ name: 'Manjericão', scientificName: 'Ocimum basilicum', description: 'Ótimo para pesto.' });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Manjericão');
    });

    test('TI-HERB-03 | POST /herbs | Proibido como Técnico (403 Forbidden)', async () => {
      const res = await request(app)
        .post('/herbs')
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({ name: 'Alecrim', scientificName: 'Salvia rosmarinus' });

      expect(res.status).toBe(403);
    });

    test('TI-HERB-04 | GET /herbs/:id | Não encontrado (404 Not Found)', async () => {
      const res = await request(app)
        .get('/herbs/naoexistente')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NOT_FOUND');
    });

    test('TI-HERB-05 | POST /herbs/import | Sucesso como Admin (200 OK)', async () => {
      const csvData = "name,scientificName,description\nTomilho,Thymus vulgaris,Fins medicinais";
      const res = await request(app)
        .post('/herbs/import')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ csv: csvData });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('imported');
      expect(res.body.imported).toBe(1);
    });
  });

  // ------------------------------------------------------------------
  // 4. RECURSO: /plans (Planos de Cultivo)
  // ------------------------------------------------------------------
  describe('4. RECURSO: /plans', () => {
    let herbId = 'herb-alecrim';
    let planId;

    beforeEach(() => {
      store.herbs.push({ id: herbId, name: 'Alecrim', scientificName: 'Salvia rosmarinus' });
      const plan = {
        id: 'plan-1',
        name: 'Plano Alecrim Regular',
        type: 'regular',
        herbId,
        cycleDays: 90,
        temperature: { min: 18, max: 28 },
        humidity: { min: 40, max: 70 },
        luminosity: { min: 5000, max: 15000 },
        createdBy: 'usr-resp',
        createdAt: new Date().toISOString()
      };
      store.plans.push(plan);
      planId = plan.id;
    });

    test('TI-PLAN-01 | GET /plans | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .get('/plans')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('TI-PLAN-02 | POST /plans | Sucesso plano regular (201 Created)', async () => {
      const res = await request(app)
        .post('/plans')
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({
          name: 'Plano Novo Alecrim',
          type: 'regular',
          herbId,
          cycleDays: 80,
          temperature: { min: 20, max: 30 },
          humidity: { min: 40, max: 80 },
          luminosity: { min: 2000, max: 20000 }
        });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Plano Novo Alecrim');
    });

    test('TI-PLAN-03 | POST /plans | Valores fora dos limites padrão (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/plans')
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({
          name: 'Plano Temp Absurda',
          type: 'regular',
          herbId,
          cycleDays: 80,
          temperature: { min: 5, max: 100 }, // Máximo padrão é 35
          humidity: { min: 40, max: 80 },
          luminosity: { min: 2000, max: 20000 }
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('VALIDATION_ERROR');
    });

    test('TI-PLAN-04 | POST /plans/:id/authorize | Sucesso como Responsável (200 OK)', async () => {
      // Cria plano pontual
      const planPontual = {
        id: 'plan-pontual-1',
        name: 'Plano Pontual',
        type: 'pontual',
        herbId,
        cycleDays: 60,
        temperature: { min: 20, max: 30 },
        humidity: { min: 40, max: 80 },
        luminosity: { min: 2000, max: 20000 },
        authorized: false,
        createdBy: 'usr-tecnico'
      };
      store.plans.push(planPontual);

      const res = await request(app)
        .post(`/plans/${planPontual.id}/authorize`)
        .set('Authorization', `Bearer ${responsavelToken}`);

      expect(res.status).toBe(200);
      expect(res.body.authorized).toBe(true);
    });
  });

  // ------------------------------------------------------------------
  // 5. RECURSO: /batches (Lotes de Cultivo)
  // ------------------------------------------------------------------
  describe('5. RECURSO: /batches', () => {
    let planId = 'plan-batch-1';
    let batchId;

    beforeEach(() => {
      store.plans.push({
        id: planId,
        name: 'Plano Lote 1',
        type: 'regular',
        cycleDays: 90
      });

      const batch = {
        id: 'batch-1',
        name: 'Lote Hortelã A',
        planId,
        state: 'ativo',
        totalUnits: 100,
        plannedDays: 90,
        startDate: new Date().toISOString(),
        endDate: null,
        losses: [],
        splits: [],
        createdBy: 'usr-resp',
        createdAt: new Date().toISOString()
      };
      store.batches.push(batch);
      batchId = batch.id;
    });

    test('TI-BATCH-01 | GET /batches | Sucesso (200 OK)', async () => {
      const res = await request(app)
        .get('/batches')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('TI-BATCH-02 | POST /batches | Sucesso (201 Created)', async () => {
      const res = await request(app)
        .post('/batches')
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({
          planId,
          name: 'Lote Novo B',
          totalUnits: 200,
          plannedDays: 90
        });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe('Lote Novo B');
    });

    test('TI-BATCH-03 | POST /batches/:id/losses | Sucesso (201 Created)', async () => {
      const res = await request(app)
        .post(`/batches/${batchId}/losses`)
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({ quantity: 10, reason: 'Excesso de calor' });

      expect(res.status).toBe(201);
      expect(res.body.quantity).toBe(10);
      expect(store.batches.find(b => b.id === batchId).losses).toHaveLength(1);
    });

    test('TI-BATCH-04 | PATCH /batches/:id/state | Transição de estado para concluído (200 OK)', async () => {
      const res = await request(app)
        .patch(`/batches/${batchId}/state`)
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({ state: 'concluído' });

      expect(res.status).toBe(200);
      expect(res.body.state).toBe('concluído');
      expect(res.body.endDate).not.toBeNull();
    });

    test('TI-BATCH-05 | POST /batches/:id/split | Sucesso de divisão (201 Created)', async () => {
      const res = await request(app)
        .post(`/batches/${batchId}/split`)
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({
          quantityA: 40,
          quantityB: 60,
          nameA: 'Lote Sub-A',
          nameB: 'Lote Sub-B'
        });

      expect(res.status).toBe(201);
      expect(res.body.batchA.totalUnits).toBe(40);
      expect(res.body.batchB.totalUnits).toBe(60);
      expect(store.batches.find(b => b.id === batchId).state).toBe('concluído');
    });
  });

  // ------------------------------------------------------------------
  // 6. RECURSO: /measurements (Medições de Sensores)
  // ------------------------------------------------------------------
  describe('6. RECURSO: /measurements', () => {
    let batchId = 'batch-meas-1';
    let planId = 'plan-meas-1';

    beforeEach(() => {
      store.plans.push({
        id: planId,
        name: 'Plano Sensores',
        temperature: { min: 18, max: 25 },
        humidity: { min: 40, max: 60 },
        luminosity: { min: 2000, max: 10000 }
      });

      store.batches.push({
        id: batchId,
        name: 'Lote Sensores',
        planId,
        state: 'ativo',
        losses: []
      });
    });

    test('TI-MEAS-01 | POST /measurements | Registo bem sucedido dentro dos limites (201 Created)', async () => {
      const res = await request(app)
        .post('/measurements')
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({
          batchId,
          type: 'temperatura',
          value: 22
        });

      expect(res.status).toBe(201);
      expect(res.body.measurement.value).toBe(22);
      expect(res.body.alert).toBeNull();
    });

    test('TI-MEAS-02 | POST /measurements | Gera alerta quando fora dos limites (201 Created com alertas)', async () => {
      const res = await request(app)
        .post('/measurements')
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({
          batchId,
          type: 'temperatura',
          value: 30 // Limite máximo é 25
        });

      expect(res.status).toBe(201);
      expect(res.body.alert).not.toBeNull();
      expect(res.body.alert.status).toBe('pendente');
      expect(store.alerts).toHaveLength(1);
      expect(store.alerts[0].status).toBe('pendente');
    });

    test('TI-MEAS-03 | POST /measurements | Tipo inválido (400 Bad Request)', async () => {
      const res = await request(app)
        .post('/measurements')
        .set('Authorization', `Bearer ${tecnicoToken}`)
        .send({
          batchId,
          type: 'tipo-invalido',
          value: 10
        });

      expect(res.status).toBe(400);
      expect(res.body.code).toBe('INVALID_TYPE');
    });
  });

  // ------------------------------------------------------------------
  // 7. RECURSO: /alerts (Alertas)
  // ------------------------------------------------------------------
  describe('7. RECURSO: /alerts', () => {
    let alertId;

    beforeEach(() => {
      const alert = {
        id: 'alert-1',
        batchId: 'batch-1',
        type: 'temperatura',
        parameter: 'temperatura',
        value: 30,
        limitMin: 18,
        limitMax: 25,
        status: 'pendente',
        createdAt: new Date().toISOString()
      };
      store.alerts.push(alert);
      alertId = alert.id;
    });

    test('TI-ALERT-01 | GET /alerts | Lista alertas (200 OK)', async () => {
      const res = await request(app)
        .get('/alerts')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('TI-ALERT-02 | PATCH /alerts/:id | Resolve com justificação (200 OK)', async () => {
      const res = await request(app)
        .patch(`/alerts/${alertId}`)
        .set('Authorization', `Bearer ${responsavelToken}`)
        .send({ resolution: 'ignorado', justification: 'Leitura temporária anómala de sensor' });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ignorado');
      expect(res.body.resolvedBy).toBe(responsavelUser.id);
    });
  });

  // ------------------------------------------------------------------
  // 8. RECURSO: /automation (Regras de Automação)
  // ------------------------------------------------------------------
  describe('8. RECURSO: /automation', () => {
    let ruleId;

    beforeEach(() => {
      const rule = {
        id: 'rule-1',
        name: 'Rega Automática',
        parameter: 'humidade',
        condition: '<',
        threshold: 45,
        action: 'ligar_rega',
        mode: 'Manual',
        active: true
      };
      store.automation.push(rule);
      ruleId = rule.id;
    });

    test('TI-AUTO-01 | GET /automation | Lista regras (200 OK)', async () => {
      const res = await request(app)
        .get('/automation')
        .set('Authorization', `Bearer ${tecnicoToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    test('TI-AUTO-02 | POST /automation/:id/toggle | Alterna modo Manual/Automático (200 OK)', async () => {
      const res = await request(app)
        .post(`/automation/${ruleId}/toggle`)
        .set('Authorization', `Bearer ${responsavelToken}`);

      expect(res.status).toBe(200);
      expect(res.body.currentMode).toBe('Automático');
    });
  });

  // ------------------------------------------------------------------
  // 9. RECURSO: /reports (Relatórios)
  // ------------------------------------------------------------------
  describe('9. RECURSO: /reports', () => {
    test('TI-REPORT-01 | GET /reports/batches | JSON (200 OK)', async () => {
      const res = await request(app)
        .get('/reports/batches?format=json')
        .set('Authorization', `Bearer ${responsavelToken}`);

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('TI-REPORT-02 | GET /reports/batches | CSV (200 OK)', async () => {
      const res = await request(app)
        .get('/reports/batches?format=csv')
        .set('Authorization', `Bearer ${responsavelToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
    });
  });
});
