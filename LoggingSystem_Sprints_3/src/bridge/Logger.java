package bridge;

import config.LogConfig;
import model.LogEntry;

public abstract class Logger {
    protected LogHandler handler;

    public Logger(LogHandler handler) {
        this.handler = handler;
    }

    public abstract LogEntry createEntry(String message);

    public void log(String message) {
        LogConfig config = LogConfig.getInstance();
        LogEntry entry = createEntry(message);

        if (!entry.getLevel().isEnabledFor(config.getMinLevel())) {
            return;
        }

        handler.handle(entry);
    }

    public void setHandler(LogHandler handler) {
        this.handler = handler;
    }
}
