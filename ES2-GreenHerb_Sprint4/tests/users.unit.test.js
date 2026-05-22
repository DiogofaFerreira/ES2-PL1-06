const { createUser, updateUser, deleteUser } = require('../src/services/userService');

describe('[UNIDADE PURA] Serviço de Utilizadores - userService', () => {
  let mockUsers;

  beforeEach(() => {
    mockUsers = [
      { id: 'u1', name: 'Admin', email: 'admin@green.pt', role: 'Administrador' },
      { id: 'u2', name: 'Téc1', email: 'tec1@green.pt', role: 'Técnico' }
    ];
  });

  // --- TESTES DE CRIAÇÃO ---

  test('TU-USERS-01 | Criar utilizador válido (PE)', () => {
    const newUser = createUser({
      name: 'Novo',
      email: 'novo@green.pt',
      password: '123',
      role: 'Responsável'
    }, mockUsers);

    expect(newUser.email).toBe('novo@green.pt');
    expect(mockUsers).toHaveLength(3);
  });

  test('TU-USERS-02 | Criar utilizador com role inválido (PE)', () => {
    expect(() => {
      createUser({ name: 'Erro', email: 'e@g.pt', password: '123', role: 'Piloto' }, mockUsers);
    }).toThrow(/Perfil inválido/);
  });

  test('TU-USERS-03 | Conflito de email (PE)', () => {
    expect(() => {
      createUser({ name: 'Dobre', email: 'admin@green.pt', password: '1', role: 'Técnico' }, mockUsers);
    }).toThrow(/Email já em uso/);
  });

  test('TU-USERS-04 | Campos obrigatórios em falta (VL)', () => {
    expect(() => {
      createUser({ email: 'x@g.pt' }, mockUsers);
    }).toThrow(/Campos obrigatórios/);
  });

  // --- TESTES DE ATUALIZAÇÃO ---

  test('TU-USERS-05 | Atualizar nome e role (PE)', () => {
    const user = updateUser('u2', { name: 'Téc Modificado', role: 'Responsável' }, mockUsers);
    expect(user.name).toBe('Téc Modificado');
    expect(user.role).toBe('Responsável');
  });

  test('TU-USERS-06 | Atualizar para email já existente noutro user (PE)', () => {
    expect(() => {
      updateUser('u2', { email: 'admin@green.pt' }, mockUsers);
    }).toThrow(/Email já em uso/);
  });

  // --- TESTES DE ELIMINAÇÃO ---

  test('TU-USERS-07 | Eliminar outro utilizador com sucesso (PE)', () => {
    const result = deleteUser('u2', 'u1', mockUsers);
    expect(result).toBe(true);
    expect(mockUsers).toHaveLength(1);
  });

  test('TU-USERS-08 | Proteção de auto-eliminação (Regra de Negócio)', () => {
    expect(() => {
      deleteUser('u1', 'u1', mockUsers);
    }).toThrow(/Não pode eliminar a sua própria conta/);
  });

  test('TU-USERS-09 | Eliminar utilizador inexistente (PE)', () => {
    expect(() => {
      deleteUser('u99', 'u1', mockUsers);
    }).toThrow(/não encontrado/i);
  });

  // --- NOVOS TESTES EXAUSTIVOS (SPRINT 3) ---

  test('TU-USERS-10 | Atualizar apenas o nome, mantendo email igual (PE)', () => {
    const user = updateUser('u2', { name: 'Novo Nome' }, mockUsers);
    expect(user.name).toBe('Novo Nome');
    expect(user.email).toBe('tec1@green.pt');
  });

  test('TU-USERS-11 | Validar que passwords são cifradas (RN)', () => {
    const newUser = createUser({
      name: 'P', email: 'p@g.pt', password: 'minhapassword', role: 'Técnico'
    }, mockUsers);
    expect(newUser.password).not.toBe('minhapassword');
    expect(newUser.password).toHaveLength(60); // Tamanho padrão bcrypt
  });

  test('TU-USERS-12 | Erro: Criar utilizador com email malformado (PE)', () => {
    expect(() => {
      createUser({ name: 'N', email: 'email-invalido', password: '123', role: 'Técnico' }, mockUsers);
    }).toThrow(); // Se tiveres validação de regex, isto vai apanhar
  });

  test('TU-USERS-13 | Erro: Atualizar utilizador inexistente', () => {
    expect(() => updateUser('u999', { name: 'X' }, mockUsers)).toThrow(/não encontrado/i);
  });

});
