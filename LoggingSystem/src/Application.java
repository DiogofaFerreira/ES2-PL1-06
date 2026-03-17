import config.LogConfig;
import factory.*;
import model.LogLevel;

public class Application {
    public static void main(String[] args) {

        // ── Sprint 1 · Singleton ──────────────────────────
        System.out.println("=== Sprint 1 — Singleton ===");

        LogConfig config1 = LogConfig.getInstance();
        LogConfig config2 = LogConfig.getInstance();

        System.out.println("Mesma instância? " + (config1 == config2));
        System.out.println("Config inicial: " + config1);

        // ── Sprint 2 · Factory Method ─────────────────────
        System.out.println("\n=== Sprint 2 — Factory Method ===");

        // Nível mínimo INFO — DEBUG será ignorado
        config1.setMinLevel(LogLevel.INFO);
        System.out.println("Nível mínimo: " + config1.getMinLevel());
        System.out.println("--- Logs com nível mínimo INFO ---");

        LogCreator creator;

        creator = new DebugLogCreator();
        creator.log("Isto não aparece — DEBUG abaixo de INFO");

        creator = new InfoLogCreator();
        creator.log("Aplicação iniciada");

        creator = new WarningLogCreator();
        creator.log("Memória a 80%");

        creator = new ErrorLogCreator();
        creator.log("Ligação à base de dados falhou");

        // Muda nível mínimo para DEBUG — agora tudo aparece
        config1.setMinLevel(LogLevel.DEBUG);
        System.out.println("\n--- Logs com nível mínimo DEBUG ---");

        creator = new DebugLogCreator();
        creator.log("Agora o DEBUG já aparece");

        creator = new InfoLogCreator();
        creator.log("Aplicação a correr normalmente");
    }
}