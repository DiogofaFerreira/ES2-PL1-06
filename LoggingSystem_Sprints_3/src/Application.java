import bridge.*;
import composite.*;
import config.LogConfig;
import decorator.AlertDecorator;
import decorator.ErrorPatternDecorator;
import decorator.MonitoringDecorator;
import factory.*;
import memento.LogSystemCaretaker;
import memento.LogSystemOriginator;
import model.*;
import pool.*;

public class Application {
    public static void main(String[] args) {

        // ── Sprint 1 · Singleton ──────────────────────────────────────
        System.out.println("=== Sprint 1 — Singleton ===");

        LogConfig config1 = LogConfig.getInstance();
        LogConfig config2 = LogConfig.getInstance();

        config1.setMinLevel(LogLevel.DEBUG);
        config1.setDestination("console");

        System.out.println("Mesma instância? " + (config1 == config2));
        System.out.println("Nível mínimo: " + config2.getMinLevel());
        System.out.println("Config: " + config1);

        // ── Sprint 2 · Factory Method ─────────────────────────────────
        System.out.println("\n=== Sprint 2 — Factory Method ===");

        config1.setMinLevel(LogLevel.INFO);
        System.out.println("--- Nível mínimo: INFO ---");

        LogCreator creator;

        creator = new DebugLogCreator();
        creator.log("Debug ignorado — abaixo do nível mínimo");

        creator = new InfoLogCreator();
        creator.log("Aplicação iniciada");

        creator = new WarningLogCreator();
        creator.log("Memória a 80%");

        creator = new ErrorLogCreator();
        creator.log("Ligação à base de dados falhou");

        config1.setMinLevel(LogLevel.DEBUG);
        System.out.println("\n--- Nível mínimo: DEBUG ---");

        creator = new DebugLogCreator();
        creator.log("Agora o DEBUG já aparece");

        // ── Sprint 3 · Bridge ─────────────────────────────────────────
        System.out.println("\n=== Sprint 3 — Bridge Pattern ===");

        // Destino: consola
        LogHandler console = new ConsoleHandler();
        Logger infoLogger = new InfoLogger(console);
        infoLogger.log("Sistema iniciado — destino: consola");

        // Trocar destino para ficheiro sem mudar o logger
        LogHandler file = new FileHandler("logs.txt");
        infoLogger.setHandler(file);
        infoLogger.log("Sistema iniciado — destino: ficheiro");

        // Logger de erros para base de dados
        LogHandler database = new DatabaseHandler();
        Logger errorLogger = new ErrorLogger(database);
        errorLogger.log("Erro crítico — destino: base de dados");

        // Mesmo logger, destino diferente em runtime
        errorLogger.setHandler(console);
        errorLogger.log("Mesmo erro — agora na consola");

        // Logger de warning para ficheiro
        Logger warningLogger = new WarningLogger(file);
        warningLogger.log("Aviso importante — destino: ficheiro");

        // ── Sprint 4 · Composite ──────────────────────────────────────
        System.out.println("\n=== Sprint 4 — Composite Pattern ===");

        // Loggers individuais — reutiliza Bridge do Sprint 3
        Logger authInfo    = new InfoLogger(console);
        Logger authError   = new ErrorLogger(console);
        Logger dbWarning   = new WarningLogger(console);
        Logger dbError     = new ErrorLogger(console);
        Logger networkInfo = new InfoLogger(console);

        // Folhas com categoria definida
        SingleLog authInfoLog    = new SingleLog(authInfo,    "auth");
        SingleLog authErrorLog   = new SingleLog(authError,   "auth");
        SingleLog dbWarningLog   = new SingleLog(dbWarning,   "base-de-dados");
        SingleLog dbErrorLog     = new SingleLog(dbError,     "base-de-dados");
        SingleLog networkInfoLog = new SingleLog(networkInfo, "rede");

        // Grupos por componente da aplicação
        LogGroup authGroup = new LogGroup("autenticação");
        authGroup.add(authInfoLog);
        authGroup.add(authErrorLog);

        LogGroup dbGroup = new LogGroup("base-de-dados");
        dbGroup.add(dbWarningLog);
        dbGroup.add(dbErrorLog);

        // Grupo raiz — contém todos os componentes
        LogGroup sistemaGroup = new LogGroup("sistema");
        sistemaGroup.add(authGroup);
        sistemaGroup.add(dbGroup);
        sistemaGroup.add(networkInfoLog);

        // 1. Propagar a TODOS os componentes
        System.out.println("\n-- log() sem filtro: propaga a todo o sistema --");
        sistemaGroup.log("Arranque do sistema");

        // 2. Filtrar por categoria — só chega aos loggers de auth
        System.out.println("\n-- log() com filtro por categoria 'auth' --");
        sistemaGroup.log("Tentativa de login falhada", "auth");

        // 3. getChild() — aceder diretamente a um subgrupo
        System.out.println("\n-- getChild(): aceder ao grupo 'base-de-dados' --");
        ILogComponent dbComponent = sistemaGroup.getChild("base-de-dados");
        if (dbComponent != null) {
            dbComponent.log("Conexão à base de dados perdida");
        }

        // ── Sprint 5 · Object Pool ────────────────────────────────────
        System.out.println("\n=== Sprint 5 — Object Pool Pattern ===");

        // Prova que os pools são Singleton
        ObjectPool<MessageFormatter> pool1 = ObjectPool.getFormatterPool();
        ObjectPool<MessageFormatter> pool2 = ObjectPool.getFormatterPool();
        System.out.println("Mesmo pool de formatters? " + (pool1 == pool2));

        // Pool de MessageFormatter
        System.out.println("\n-- Pool de MessageFormatter --");
        ObjectPool<MessageFormatter> formatterPool = ObjectPool.getFormatterPool();

        LogEntry entry1 = new InfoLog("Utilizador autenticado");
        LogEntry entry2 = new ErrorLog("Timeout na base de dados");

        // 1ª utilização — pool vazio, cria novo objeto
        MessageFormatter fmt1 = formatterPool.acquire();
        System.out.println("Formatado: " + fmt1.format(entry1));
        formatterPool.release(fmt1);

        // 2ª utilização — reutiliza o formatter devolvido ao pool
        MessageFormatter fmt2 = formatterPool.acquire();
        System.out.println("Formatado: " + fmt2.format(entry2));
        formatterPool.release(fmt2);

        System.out.println("Formatters no pool: " + formatterPool.size());

        // Pool de PooledFileHandler
        System.out.println("\n-- Pool de PooledFileHandler --");
        ObjectPool<PooledFileHandler> filePool =
                ObjectPool.getFileHandlerPool("logs_pool.txt");

        // 1ª utilização — cria novo PooledFileHandler (abre FileWriter uma vez)
        PooledFileHandler pfh1 = filePool.acquire();
        pfh1.handle(entry1);
        filePool.release(pfh1);

        // 2ª utilização — reutiliza o handler (FileWriter já aberto)
        PooledFileHandler pfh2 = filePool.acquire();
        pfh2.handle(entry2);
        filePool.release(pfh2);

        System.out.println("Handlers no pool: " + filePool.size());

        // Prova que os handlers do Sprint 3 usam o pool internamente
        System.out.println("\n-- Handlers usam o pool internamente --");
        Logger provaLogger = new InfoLogger(console);
        provaLogger.log("Este log usa o pool de formatters internamente");
        System.out.println("Formatters no pool após log: " + formatterPool.size());

        // ── Sprint 6 · Memento ────────────────────────────────────────
        System.out.println("\n=== Sprint 6 — Memento Pattern ===");

        LogSystemOriginator originator = new LogSystemOriginator();
        LogSystemCaretaker  caretaker  = new LogSystemCaretaker();

        // Estado inicial: DEBUG, console (herdado dos sprints anteriores)
        System.out.println("\n-- Estado inicial --");
        System.out.println("Nível: " + originator.getMinLevel()
                + " | Destino: " + originator.getDestination());

        // Guarda estado 1 (DEBUG / console)
        caretaker.push(originator);

        // Altera para WARNING + ficheiro
        System.out.println("\n-- Alteração 1: WARNING + ficheiro --");
        originator.setMinLevel(LogLevel.WARNING);
        originator.setDestination("file");
        System.out.println("Nível: " + originator.getMinLevel()
                + " | Destino: " + originator.getDestination());

        // Guarda estado 2 (WARNING / file)
        caretaker.push(originator);

        // Altera para ERROR + base de dados
        System.out.println("\n-- Alteração 2: ERROR + base de dados --");
        originator.setMinLevel(LogLevel.ERROR);
        originator.setDestination("database");
        System.out.println("Nível: " + originator.getMinLevel()
                + " | Destino: " + originator.getDestination());

        System.out.println("\nHistórico: " + caretaker.historySize() + " estado(s) guardado(s)");

        // Undo 1 — volta a WARNING + ficheiro
        System.out.println("\n-- Undo 1: restaurar WARNING + ficheiro --");
        caretaker.undo(originator);
        System.out.println("Nível: " + originator.getMinLevel()
                + " | Destino: " + originator.getDestination());

        // Confirma que o LogConfig (Singleton) foi realmente atualizado
        System.out.println("LogConfig atual: " + LogConfig.getInstance());

        // Undo 2 — volta a DEBUG + console
        System.out.println("\n-- Undo 2: restaurar DEBUG + console --");
        caretaker.undo(originator);
        System.out.println("Nível: " + originator.getMinLevel()
                + " | Destino: " + originator.getDestination());

        // Tentativa de undo sem histórico — sem efeito
        System.out.println("\n-- Undo sem histórico (sem efeito) --");
        caretaker.undo(originator);

        // ── Sprint 7 · Decorator ──────────────────────────────────────
        System.out.println("\n=== Sprint 7 — Decorator Pattern ===");

        // Handler base: ConsoleHandler sem qualquer extensão
        LogHandler baseHandler = new ConsoleHandler();

        // ── Cenário 1: AlertDecorator ─────────────────────────────────
        // Adiciona alertas automáticos para ERRORs sem alterar ConsoleHandler
        System.out.println("\n-- Cenário 1: AlertDecorator (alerta automático em ERRORs) --");
        LogHandler alertHandler = new AlertDecorator(baseHandler, "admin@empresa.pt");
        alertHandler.handle(new InfoLog("Login bem-sucedido"));     // sem alerta
        alertHandler.handle(new ErrorLog("Falha de autenticação")); // dispara alerta

        // ── Cenário 2: MonitoringDecorator ────────────────────────────
        // Conta o número de logs por nível de severidade
        System.out.println("\n-- Cenário 2: MonitoringDecorator (métricas por nível) --");
        MonitoringDecorator monHandler = new MonitoringDecorator(baseHandler);
        monHandler.handle(new InfoLog("Pedido recebido"));
        monHandler.handle(new WarningLog("Latência elevada"));
        monHandler.handle(new ErrorLog("Timeout na base de dados"));
        monHandler.handle(new InfoLog("Resposta enviada"));
        monHandler.printReport();   // relatório final

        // ── Cenário 3: ErrorPatternDecorator ──────────────────────────
        // Deteta erros repetidos e emite aviso quando o limiar é atingido
        System.out.println("\n-- Cenário 3: ErrorPatternDecorator (deteção de padrões) --");
        LogHandler patternHandler = new ErrorPatternDecorator(
                new FileHandler("logs.txt"), 2);    // alerta ao 2º erro igual
        patternHandler.handle(new InfoLog("Aplicação estável"));
        patternHandler.handle(new ErrorLog("Timeout na base de dados")); // 1ª ocorrência
        patternHandler.handle(new ErrorLog("Timeout na base de dados")); // 2ª → alerta
        patternHandler.handle(new ErrorLog("NullPointerException"));     // erro diferente

        // ── Cenário 4: Decorators em cadeia ───────────────────────────
        // MonitoringDecorator → AlertDecorator → ConsoleHandler
        // Cada camada acrescenta comportamento sem alterar a anterior
        System.out.println("\n-- Cenário 4: Decorators em cadeia --");
        MonitoringDecorator chainHandler = new MonitoringDecorator(
                new AlertDecorator(baseHandler, "ops@empresa.pt"));
        chainHandler.handle(new ErrorLog("Serviço indisponível"));  // métrica + alerta
        chainHandler.handle(new InfoLog("Recuperação concluída"));  // só métrica
        System.out.println("Total de logs monitorizados: " + chainHandler.getTotalCount());

        // ── Cenário 5: Bridge + Decorator juntos em runtime ───────────
        // Demonstra que um handler pode ser substituído por uma versão
        // decorada em tempo de execução (graças ao Bridge Pattern)
        System.out.println("\n-- Cenário 5: Substituir handler por versão decorada em runtime --");
        Logger runtimeLogger = new ErrorLogger(baseHandler);
        runtimeLogger.log("Erro sem decorator");   // comportamento base

        // Envolve o hand existente num AlertDecorator — Logger não precisa de ser alterado
        runtimeLogger.setHandler(new AlertDecorator(baseHandler, "soc@empresa.pt"));
        runtimeLogger.log("Erro com AlertDecorator ativo");  // agora dispara alerta
    }
}