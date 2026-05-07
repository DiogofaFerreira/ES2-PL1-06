// ============================================================
// GREENHERB API — Aplicação Express
// ============================================================


const express = require('express');

const app = express();

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ ok: true });
});

module.exports = app;


// --- Rotas disponíveis ---
app.use('/auth', require('./routes/auth'));
app.use('/users', require('./routes/users'));
app.use('/herbs', require('./routes/herbs'));
app.use('/plans', require('./routes/plans'));
app.use('/batches', require('./routes/batches'));
app.use('/tasks', require('./routes/tasks'));
app.use('/measurements', require('./routes/measurements'));
app.use('/alerts', require('./routes/alerts'));
app.use('/automation', require('./routes/automation').router);
app.use('/reports', require('./routes/reports'));
app.use('/audit', require('./routes/audit'));

// --- Rota de saúde ---
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', platform: 'GREENHERB', version: '1.0.0' });
});

// --- Handler de rotas não encontradas ---
app.use((req, res) => {
  res.status(404).json({ error: 'Recurso não encontrado.', code: 'NOT_FOUND' });
});

// --- Handler de erros globais ---
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Erro interno do servidor.', code: 'INTERNAL_ERROR' });
});

module.exports = app;
