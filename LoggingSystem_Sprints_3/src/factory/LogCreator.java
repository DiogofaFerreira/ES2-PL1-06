package factory;

import config.LogConfig;
import model.LogEntry;

public abstract class LogCreator {

    public abstract LogEntry createLog(String message);

    public void log(String message) {
        LogConfig config = LogConfig.getInstance();
        LogEntry entry = createLog(message);

        // Filtra pelo nível mínimo definido no LogConfig
        if (!entry.getLevel().isEnabledFor(config.getMinLevel())) {
            return;
        }

        // Usa o formato definido no LogConfig
        String output = String.format(
                config.getFormat(),
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );

        System.out.println(output);
    }
}