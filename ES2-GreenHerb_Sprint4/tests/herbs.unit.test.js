const { importHerbsCSV, createHerb, updateHerb, deleteHerb } = require('../src/services/herbService');

describe('[UNIDADE PURA] Serviço de Ervas - herbService', () => {

  let mockHerbs;

  beforeEach(() => {
    mockHerbs = [];
  });

  // --- TESTES DE IMPORTAÇÃO CSV ---

  test('TU-HERBS-01 | Ficheiro vazio ou ausente → lança erro EMPTY_FILE', () => {
    expect(() => {
      importHerbsCSV('', mockHerbs);
    }).toThrow('Ficheiro CSV vazio');
  });

  test('TU-HERBS-02 | Header CSV inválido → lança erro INVALID_HEADER', () => {
    const csvData = "coluna1,coluna2\nvalor1,valor2";
    try {
      importHerbsCSV(csvData, mockHerbs);
    } catch (err) {
      expect(err.code).toBe('INVALID_HEADER');
    }
  });

  test('TU-HERBS-03 | Linhas válidas → insere no array', () => {
    const csvData = "name,scientificName,description\nHortelã,Mentha,Desc";
    const results = importHerbsCSV(csvData, mockHerbs);
    expect(results.imported).toBe(1);
    expect(mockHerbs[0].name).toBe('Hortelã');
  });

  test('TU-HERBS-04 | Linhas inválidas dão skip', () => {
    const csvData = "name,scientificName\nHortelã,"; // Falta cientifico
    const results = importHerbsCSV(csvData, mockHerbs);
    expect(results.skipped).toBe(1);
  });

  test('TU-HERBS-05 | Conflito de nomes (já existente) faz skip', () => {
    mockHerbs.push({ id: '1', name: 'Hortelã', scientificName: 'Mentha' });
    const csvData = "name,scientificName\nHortelã,Mentha spicata";
    const results = importHerbsCSV(csvData, mockHerbs);
    expect(results.skipped).toBe(1);
  });

  test('TU-HERBS-06 | Case-insensitivity no nome duplicado', () => {
    mockHerbs.push({ id: '1', name: 'Hortelã', scientificName: 'Mentha' });
    const csvData = "name,scientificName\nhortelã,Mentha";
    const results = importHerbsCSV(csvData, mockHerbs);
    expect(results.skipped).toBe(1);
  });

  test('TU-HERBS-07 | Acentuação (UTF-8)', () => {
    const csvData = "name,scientificName\nManjericão,Ocimum";
    importHerbsCSV(csvData, mockHerbs);
    expect(mockHerbs[0].name).toBe('Manjericão');
  });

  test('TU-HERBS-08 | Trim de espaços', () => {
    const csvData = "name , scientificName \n Salsa , Petroselinum ";
    importHerbsCSV(csvData, mockHerbs);
    expect(mockHerbs[0].name).toBe('Salsa');
  });

  test('TU-HERBS-09 | Descrição opcional vazia', () => {
    const csvData = "name,scientificName,description\nTomilho,Thymus,";
    importHerbsCSV(csvData, mockHerbs);
    expect(mockHerbs[0].description).toBeNull();
  });

  test('TU-HERBS-10 | Ignorar colunas extra', () => {
    const csvData = "name,scientificName,extra\nE1,S1,Lixo";
    importHerbsCSV(csvData, mockHerbs);
    expect(mockHerbs[0]).not.toHaveProperty('extra');
  });

  test('TU-HERBS-11 | Data de criação ISO', () => {
    const csvData = "name,scientificName\nE1,S1";
    importHerbsCSV(csvData, mockHerbs);
    expect(mockHerbs[0].createdAt).toBeDefined();
  });

  test('TU-HERBS-12 | Importação múltipla', () => {
    const csvData = "name,scientificName\nE1,S1\nE2,S2\nE3,S3";
    const results = importHerbsCSV(csvData, mockHerbs);
    expect(results.imported).toBe(3);
  });

  // --- NOVOS TESTES SPRINT 3 (CRUD MANUAL) ---

  test('TU-HERBS-13 | Criação manual com sucesso (PE)', () => {
    const herb = createHerb({ name: 'Lavanda', scientificName: 'Lavandula' }, mockHerbs);
    expect(herb.name).toBe('Lavanda');
    expect(mockHerbs).toHaveLength(1);
  });

  test('TU-HERBS-14 | Erro na criação: nome duplicado (PE)', () => {
    mockHerbs.push({ id: 'h1', name: 'Salsa', scientificName: 'P.' });
    expect(() => {
      createHerb({ name: 'salsa', scientificName: 'P.' }, mockHerbs);
    }).toThrow(/Já existe uma erva/);
  });

  test('TU-HERBS-15 | Atualizar dados de uma erva (PE)', () => {
    mockHerbs.push({ id: 'h1', name: 'Salsa', scientificName: 'P.' });
    const updated = updateHerb('h1', { description: 'Nova desc' }, mockHerbs);
    expect(updated.description).toBe('Nova desc');
  });

  test('TU-HERBS-16 | Eliminar erva com sucesso (PE)', () => {
    mockHerbs.push({ id: 'h1', name: 'Salsa', scientificName: 'P.' });
    deleteHerb('h1', mockHerbs);
    expect(mockHerbs).toHaveLength(0);
  });

  test('TU-HERBS-17 | Erro ao eliminar erva inexistente (PE)', () => {
    expect(() => {
      deleteHerb('h99', mockHerbs);
    }).toThrow(/Erva não encontrada/);
  });

  // --- TESTES EXAUSTIVOS DE PARSING CSV (SPRINT 3) ---

  test('TU-HERBS-18 | CSV com aspas nos campos → Deve remover aspas (PE)', () => {
    const csv = 'name,scientificName\n"Salsa","Petroselinum"';
    importHerbsCSV(csv, mockHerbs);
    expect(mockHerbs[0].name).toBe('Salsa');
  });

  test('TU-HERBS-19 | CSV com quebra de linha Windows (\r\n) → Deve processar igual (PE)', () => {
    const csv = "name,scientificName\r\nErvaWin,SciWin";
    importHerbsCSV(csv, mockHerbs);
    expect(mockHerbs).toHaveLength(1);
  });

  test('TU-HERBS-20 | CSV com linha em branco no fim → Deve ignorar linha vazia (PE)', () => {
    const csv = "name,scientificName\nErva1,Sci1\n\n";
    const res = importHerbsCSV(csv, mockHerbs);
    expect(res.imported).toBe(1);
  });

  test('TU-HERBS-21 | CSV com espaços antes das vírgulas → Deve limpar (PE)', () => {
    const csv = "name ,scientificName\nTomilho , Thymus";
    importHerbsCSV(csv, mockHerbs);
    expect(mockHerbs[0].name).toBe('Tomilho');
  });

  test('TU-HERBS-22 | CSV com delimitadores extra no final da linha → Deve ignorar (PE)', () => {
    const csv = "name,scientificName,description\nE1,S1,D1,,";
    const res = importHerbsCSV(csv, mockHerbs);
    expect(res.imported).toBe(1);
  });

  // --- TESTES DE CRIAÇÃO MANUAL ISOLADOS ---

  test('TU-HERBS-23 | Erro: Criação manual sem nome comum', () => {
    expect(() => createHerb({ scientificName: 'S1' }, mockHerbs)).toThrow(/Campos obrigatórios/);
  });

  test('TU-HERBS-24 | Erro: Criação manual sem nome científico', () => {
    expect(() => createHerb({ name: 'N1' }, mockHerbs)).toThrow(/Campos obrigatórios/);
  });

  test('TU-HERBS-25 | Sucesso: Criação manual apenas com campos obrigatórios', () => {
    const h = createHerb({ name: 'N1', scientificName: 'S1' }, mockHerbs);
    expect(h.description).toBeNull();
  });

  test('TU-HERBS-26 | RN: Atualizar nome para um que já existe noutra erva', () => {
    mockHerbs.push({ id: 'h1', name: 'Salsa', scientificName: 'S1' });
    mockHerbs.push({ id: 'h2', name: 'Tomilho', scientificName: 'S2' });
    expect(() => updateHerb('h2', { name: 'salsa' }, mockHerbs)).toThrow(/Nome já em uso/);
  });

  // --- MAIS VARIAÇÕES CSV ---

  test('TU-HERBS-27 | CSV com espaços no início de cada linha', () => {
    const csv = "name,scientificName\n  Espaço, Sci1";
    importHerbsCSV(csv, mockHerbs);
    expect(mockHerbs[0].name).toBe('Espaço');
  });

  test('TU-HERBS-28 | CSV com campo científico nulo (string vazia)', () => {
    const csv = "name,scientificName\nSalsa,";
    const res = importHerbsCSV(csv, mockHerbs);
    expect(res.skipped).toBe(1);
  });

});
