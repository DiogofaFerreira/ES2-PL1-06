const { v4: uuidv4 } = require('uuid');

function importHerbsCSV(csvText, herbsArray) {
  if (!csvText || csvText.trim() === '') {
    const err = new Error('Ficheiro CSV vazio ou em falta.');
    err.code = 'EMPTY_FILE';
    err.status = 400;
    throw err;
  }

  const lines = csvText.trim().split('\n').map(l => l.trim()).filter(Boolean);

  const header = lines[0].toLowerCase();
  if (!header.includes('name') || !header.includes('scientificname')) {
    const err = new Error('Header CSV inválido. Esperado: name,scientificName,...');
    err.code = 'INVALID_HEADER';
    err.status = 400;
    throw err;
  }

  const dataLines = lines.slice(1);
  const results = { imported: 0, skipped: 0, errors: [] };

  //separa se linha por virgulas
  dataLines.forEach((line, idx) => {
    const parts = line.split(',').map(p => {
      let val = p.trim();
      if (val.startsWith('"') && val.endsWith('"')) {
        val = val.substring(1, val.length - 1);
      }
      return val;
    });
    const [name, scientificName, description] = parts;

    //linha incompleta

    if (!name || !scientificName) {
      results.errors.push({ line: idx + 2, reason: 'name ou scientificName em falta', raw: line }); //linha correta  no ficheiro real
      results.skipped++;
      return;
    }

    //linha duplicada

    if (herbsArray.find(h => h.name.toLowerCase() === name.toLowerCase())) {
      results.errors.push({ line: idx + 2, reason: 'Erva com este nome já existe', raw: line });
      results.skipped++;
      return;
    }

    //adiciona a erva ao array
    herbsArray.push({
      id: uuidv4(), //identificador unico para cada erva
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

  return results;
}

/**
 * Cria uma erva manualmente
 */
function createHerb(herbData, herbsArray) {
  const { name, scientificName, description, optimalTemp, optimalHumidity, optimalLuminosity } = herbData;

  if (!name || !scientificName) {
    const err = new Error('Campos obrigatórios em falta.');
    err.code = 'MISSING_FIELDS';
    err.status = 400;
    throw err;
  }

  if (herbsArray.find(h => h.name.toLowerCase() === name.toLowerCase())) {
    const err = new Error('Já existe uma erva com este nome.');
    err.code = 'NAME_CONFLICT';
    err.status = 409;
    throw err;
  }

  const herb = {
    id: require('uuid').v4(),
    name,
    scientificName,
    description: description || null,
    optimalTemp: optimalTemp || null,
    optimalHumidity: optimalHumidity || null,
    optimalLuminosity: optimalLuminosity || null,
    createdAt: new Date().toISOString()
  };

  herbsArray.push(herb);
  return herb;
}

/**
 * Atualiza uma erva
 */
function updateHerb(id, updateData, herbsArray) {
  const herb = herbsArray.find(h => h.id === id);
  if (!herb) {
    const err = new Error('Erva não encontrada.');
    err.status = 404;
    throw err;
  }

  const { name } = updateData;
  if (name && name !== herb.name && herbsArray.find(h => h.name.toLowerCase() === name.toLowerCase() && h.id !== id)) {
    const err = new Error('Nome já em uso.');
    err.code = 'NAME_CONFLICT';
    err.status = 409;
    throw err;
  }

  const allowed = ['name', 'scientificName', 'description', 'optimalTemp', 'optimalHumidity', 'optimalLuminosity'];
  allowed.forEach(field => {
    if (updateData[field] !== undefined) herb[field] = updateData[field];
  });

  herb.updatedAt = new Date().toISOString();
  return herb;
}

/**
 * Remove uma erva
 */
function deleteHerb(id, herbsArray) {
  const idx = herbsArray.findIndex(h => h.id === id);
  if (idx === -1) {
    const err = new Error('Erva não encontrada.');
    err.status = 404;
    throw err;
  }
  herbsArray.splice(idx, 1);
  return true;
}

module.exports = {
  importHerbsCSV,
  createHerb,
  updateHerb,
  deleteHerb
};

