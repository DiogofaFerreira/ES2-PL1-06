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
// ------------------------------------------------------------------
router.post('/', authenticate, authorize('Administrador', 'Responsável'), (req, res) => {
  try {
    const herb = herbService.createHerb(req.body, herbs);
    logAction(req.user.id, 'CREATE_HERB', { herbId: herb.id }, require('../data/store').auditLog);
    return res.status(201).json(herb);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message, code: err.code });
  }
});

// ------------------------------------------------------------------
// GET /herbs/:id
// ------------------------------------------------------------------
router.get('/:id', authenticate, (req, res) => {
  const herb = herbs.find(h => h.id === req.params.id);
  if (!herb) return res.status(404).json({ error: 'Não encontrado.', code: 'NOT_FOUND' });
  return res.status(200).json(herb);
});

// ------------------------------------------------------------------
// PATCH /herbs/:id
// ------------------------------------------------------------------
router.patch('/:id', authenticate, authorize('Administrador', 'Responsável'), (req, res) => {
  try {
    const herb = herbService.updateHerb(req.params.id, req.body, herbs);
    logAction(req.user.id, 'UPDATE_HERB', { herbId: herb.id }, require('../data/store').auditLog);
    return res.status(200).json(herb);
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message, code: err.code });
  }
});

// ------------------------------------------------------------------
// DELETE /herbs/:id
// ------------------------------------------------------------------
router.delete('/:id', authenticate, authorize('Administrador'), (req, res) => {
  try {
    herbService.deleteHerb(req.params.id, herbs);
    logAction(req.user.id, 'DELETE_HERB', { herbId: req.params.id }, require('../data/store').auditLog);
    return res.status(204).send();
  } catch (err) {
    return res.status(err.status || 404).json({ error: err.message, code: err.code });
  }
});


// ------------------------------------------------------------------
// POST /herbs/import  — importação CSV
// Body (texto): linhas CSV com header: name,scientificName,description
// Exemplo de linha válida: "Hortelã,Mentha spicata,Erva aromática"
// ------------------------------------------------------------------
const herbService = require('../services/herbService');

router.post('/import', authenticate, authorize('Administrador'), (req, res) => {
  const csvText = typeof req.body === 'string' ? req.body : req.body?.csv;

  try {
    const results = herbService.importHerbsCSV(csvText, herbs);
    
    if (typeof logAction === 'function') {
      logAction(req.user.id, 'IMPORT_HERBS', { imported: results.imported, skipped: results.skipped });
    }
    
    return res.status(200).json(results);
  } catch (err) {
    return res.status(err.status || 500).json({
      error: err.message,
      code: err.code || 'INTERNAL_ERROR'
    });
  }
});

module.exports = router;
