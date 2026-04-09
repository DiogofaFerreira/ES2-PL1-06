package memento;

import config.LogConfig;
import model.LogLevel;

/**
 * M6 — Memento Pattern
 * Papel: ORIGINATOR
 *
 * Envolve o LogConfig (Singleton) e expõe dois métodos:
 *   - save()    → cria um LogSystemState com o estado atual
 *   - restore() → aplica o estado guardado de volta ao LogConfig
 *
 * Desta forma, o LogConfig não precisa de ser alterado e os detalhes
 * internos da implementação nunca ficam expostos ao Caretaker.
 */
public class LogSystemOriginator {

    private final LogConfig config;

    public LogSystemOriginator() {
        this.config = LogConfig.getInstance();
    }

    /**
     * Captura o estado atual do LogConfig num Memento imutável.
     */
    public LogSystemState save() {
        LogSystemState state = new LogSystemState(
                config.getMinLevel(),
                config.getDestination(),
                config.getFormat()
        );
        System.out.println("[Originator] Estado guardado: " + state);
        return state;
    }

    /**
     * Restaura o LogConfig para o estado armazenado no Memento.
     */
    public void restore(LogSystemState state) {
        config.setMinLevel(state.getMinLevel());
        config.setDestination(state.getDestination());
        config.setFormat(state.getFormat());
        System.out.println("[Originator] Estado restaurado: " + state);
    }

    // ── Atalhos de conveniência para alterar o estado atual ──────────

    public void setMinLevel(LogLevel level)    { config.setMinLevel(level); }
    public void setDestination(String dest)    { config.setDestination(dest); }
    public void setFormat(String format)       { config.setFormat(format); }

    public LogLevel getMinLevel()    { return config.getMinLevel(); }
    public String   getDestination() { return config.getDestination(); }
    public String   getFormat()      { return config.getFormat(); }
}