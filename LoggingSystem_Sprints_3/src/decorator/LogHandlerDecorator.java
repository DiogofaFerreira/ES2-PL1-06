package decorator;

import bridge.LogHandler;
import model.LogEntry;

/**
 * M7 — Decorator Pattern
 * Papel: DECORATOR BASE (abstrato)
 *
 * Envolve qualquer LogHandler existente (ConsoleHandler, FileHandler,
 * DatabaseHandler) e delega a chamada handle() para o handler interno.
 *
 * As subclasses concretas adicionam comportamento antes e/ou depois
 * da delegação, sem alterar os handlers originais.
 */
public abstract class LogHandlerDecorator implements LogHandler {

    protected final LogHandler wrapped;

    public LogHandlerDecorator(LogHandler wrapped) {
        this.wrapped = wrapped;
    }

    @Override
    public void handle(LogEntry entry) {
        wrapped.handle(entry);
    }
}
