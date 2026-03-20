import bridge.*;
import config.LogConfig;
import factory.*;
import model.LogLevel;

public class Application {
    public static void main(String[] args) {

        // ── Sprint 1 · Singleton ──────────────────────────
        System.out.println("=== Sprint 1 — Singleton ===");
        LogConfig config = LogConfig.getInstance();
        config.setMinLevel(LogLevel.DEBUG);
        System.out.println("Config: " + config);

        // ── Sprint 2 · Factory Method ─────────────────────
        System.out.println("\n=== Sprint 2 — Factory Method ===");
        LogCreator creator;

        creator = new InfoLogCreator();
        creator.log("Aplicação iniciada");

        creator = new WarningLogCreator();
        creator.log("Memória a 80%");

        // ── Sprint 3 · Bridge ─────────────────────────────
        System.out.println("\n=== Sprint 3 — Bridge Pattern ===");

        // Logger para a consola
        LogHandler console = new ConsoleHandler();
        Logger infoLogger = new InfoLogger(console);
        infoLogger.log("Sistema iniciado — destino: consola");

        // Trocar destino para ficheiro sem mudar o logger
        LogHandler file = new FileHandler("logs.txt");
        infoLogger.setHandler(file);
        infoLogger.log("Sistema iniciado — destino: ficheiro");

        // Logger de erros para a base de dados
        LogHandler database = new DatabaseHandler();
        Logger errorLogger = new ErrorLogger(database);
        errorLogger.log("Erro crítico — destino: base de dados");

        // Mesmo logger, destino diferente em runtime
        errorLogger.setHandler(console);
        errorLogger.log("Mesmo erro — agora na consola");
    }
}