package com.es2.singleton; // "morada" da classe no projeto

public class Registry {

    // Cofre que guarda a única instância da classe
    // "static" garante que existe apenas uma cópia em toda a aplicação
    // Começa a null (vazio) — ainda não foi criado nenhum objeto
    private static Registry instance;

    // Atributos globais da aplicação
    private String path;             // caminho para a pasta de ficheiros
    private String connectionString; // credenciais para ligar à base de dados

    // Construtor privado — impede que código externo faça "new Registry()"
    // Sem este "private", qualquer um poderia criar múltiplos objetos
    // Inicializa os atributos com strings vazias
    private Registry() {
        this.path = "";
        this.connectionString = "";
    }

    // Método que devolve a única instância do Registry
    // "static" permite chamá-lo sem criar um objeto: Registry.getInstance()
    // É o único ponto de acesso ao objeto em toda a aplicação
    public static Registry getInstance() {

        // Se o cofre está vazio (primeira vez que é chamado)
        // cria o objeto e guarda-o no cofre
        if (instance == null) {
            instance = new Registry();
        }

        // Devolve sempre o mesmo objeto — nunca cria um segundo
        return instance;
    }

    // Devolve o valor atual do path
    public String getPath() {
        return path;
    }

    // Atualiza o valor do path
    public void setPath(String path) {
        this.path = path;
    }

    // Devolve o valor atual da connectionString
    public String getConnectionString() {
        return connectionString;
    }

    // Atualiza o valor da connectionString
    public void setConnectionString(String connectionString) {
        this.connectionString = connectionString;
    }
}