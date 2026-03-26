package composite;

import bridge.LogHandler;
import bridge.Logger;

/**
 * M4 — Folha do Composite.
 * Representa um logger individual associado a uma categoria.
 * Delega no Logger (Bridge) já existente.
 */
public class SingleLog implements ILogComponent {

    private final Logger logger;
    private final String category;

    public SingleLog(Logger logger, String category) {
        this.logger = logger;
        this.category = category;
    }

    @Override
    public void log(String message) {
        logger.log("[" + category + "] " + message);
    }

    public String getCategory() {
        return category;
    }
}
