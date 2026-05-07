// ============================================================
// Recurso: /herbs
// Endpoints:
//   GET    /herbs              → lista ervas (autenticado)
//   POST   /herbs              → cria erva (Admin/Responsável)
//   GET    /herbs/:id          → detalhe (autenticado)
//   PATCH  /herbs/:id          → atualiza (Admin/Responsável)
//   DELETE /herbs/:id          → remove (Admin)
//   POST   /herbs/import       → importação CSV (Admin)
// ============================================================

const express = require('express');
const router  = express.Router();
const { v4: uuidv4 } = require('uuid');

const { herbs }    = require('../data/store');
const { authenticate, authorize } = require('../middleware/auth');
const { logAction } = require('../services/auditService');

// ------------------------------------------------------------------
// GET /herbs
// ------------------------------------------------------------------
router.get('/', authenticate, (req, res) => {
  return res.status(200).json(herbs);
});

// ------------------------------------------------------------------
// POST /herbs
// Body: { name, scientificName, description, optimalTemp, optimalHumidity, optimalLuminosity }
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Administrador', 'Responsável'), (req, res) => {
  const { name, scientificName, description, optimalTemp, optimalHumidity, optimalLuminosity } = req.body;

  if (!name || !scientificName) {
    return res.status(400).json({
      error: 'Campos obrigatórios: name, scientificName.',
      code: 'MISSING_FIELDS',
    });
  }

  if (herbs.find(h => h.name.toLowerCase() === name.toLowerCase())) {
    return res.status(409).json({ error: 'Já existe uma erva com este nome.', code: 'NAME_CONFLICT' });
  }

  const herb = {
    id: uuidv4(),
    name,
    scientificName,
    description: description || null,
    optimalTemp: optimalTemp || null,         // { min, max }
    optimalHumidity: optimalHumidity || null, // { min, max }
    optimalLuminosity: optimalLuminosity || null, // { min, max }
    createdAt: new Date().toISOString(),
  };

  herbs.push(herb);
  logAction(req.user.id, 'CREATE_HERB', { herbId: herb.id });

  return res.status(201).json(herb);
});

// ------------------------------------------------------------------
// GET /herbs/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const herb = herbs.find(h => h.id === req.params.id);
  if (!herb) return res.status(404).json({ error: 'Erva não encontrada.', code: 'NOT_FOUND' });
  return res.status(200).json(herb);
});

// ------------------------------------------------------------------
// PATCH /herbs/:id
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Administrador', 'Responsável'), (req, res) => {
  const herb = herbs.find(h => h.id === req.params.id);
  if (!herb) return res.status(404).json({ error: 'Erva não encontrada.', code: 'NOT_FOUND' });

  const { name, scientificName, description, optimalTemp, optimalHumidity, optimalLuminosity } = req.body;

  if (name && name !== herb.name && herbs.find(h => h.name.toLowerCase() === name.toLowerCase() && h.id !== herb.id)) {
    return res.status(409).json({ error: 'Já existe uma erva com este nome.', code: 'NAME_CONFLICT' });
  }

  if (name)               herb.name               = name;
  if (scientificName)     herb.scientificName      = scientificName;
  if (description)        herb.description         = description;
  if (optimalTemp)        herb.optimalTemp         = optimalTemp;
  if (optimalHumidity)    herb.optimalHumidity     = optimalHumidity;
  if (optimalLuminosity)  herb.optimalLuminosity   = optimalLuminosity;
  herb.updatedAt = new Date().toISOString();

  logAction(req.user.id, 'UPDATE_HERB', { herbId: herb.id });
  return res.status(200).json(herb);
});

// ------------------------------------------------------------------
// DELETE /herbs/:id
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  const idx = herbs.findIndex(h => h.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Erva não encontrada.', code: 'NOT_FOUND' });

  herbs.splice(idx, 1);
  logAction(req.user.id, 'DELETE_HERB', { herbId: req.params.id });
  return res.status(204).send();
});

// ------------------------------------------------------------------
// POST /herbs/import  — importação CSV
// Body (texto): linhas CSV com header: name,scientificName,description
// Exemplo de linha válida: "Hortelã,Mentha spicata,Erva aromática"
// ------------------------------------------------------------------
router.post('/import', authenticate, authorize('Administrador'), (req, res) => {
  const csvText = typeof req.body === 'string' ? req.body : req.body?.csv;

  if (!csvText || csvText.trim() === '') {
    return res.status(400).json({ error: 'Ficheiro CSV vazio ou em falta.', code: 'EMPTY_FILE' });
  }

  const lines = csvText.trim().split('\n').map(l => l.trim()).filter(Boolean);

  // Primeira linha deve ser o header
  const header = lines[0].toLowerCase();
  if (!header.includes('name') || !header.includes('scientificname')) {
    return res.status(400).json({ error: 'Header CSV inválido. Esperado: name,scientificName,...', code: 'INVALID_HEADER' });
  }

  const dataLines = lines.slice(1);
  const results = { imported: 0, skipped: 0, errors: [] };

  dataLines.forEach((line, idx) => {
    const parts = line.split(',').map(p => p.trim());
    const [name, scientificName, description] = parts;

    if (!name || !scientificName) {
      results.errors.push({ line: idx + 2, reason: 'name ou scientificName em falta', raw: line });
      results.skipped++;
      return;
    }

    if (herbs.find(h => h.name.toLowerCase() === name.toLowerCase())) {
      results.errors.push({ line: idx + 2, reason: 'Erva com este nome já existe', raw: line });
      results.skipped++;
      return;
    }

    herbs.push({
      id: uuidv4(),
      name,
      scientificName,
      description: description || null,
      optimalTemp: null,
      optimalHumidity: null,
      optimalLuminosity: null,
      createdAt: new Date().toISOString(),
    });
    results.imported++;
  });

  logAction(req.user.id, 'IMPORT_HERBS', { imported: results.imported, skipped: results.skipped });
  return res.status(200).json(results);
});

module.exports = router;
