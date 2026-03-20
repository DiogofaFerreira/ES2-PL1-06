package bridge;

import config.LogConfig;
import model.LogEntry;

public class DatabaseHandler implements LogHandler {
    @Override
    public void handle(LogEntry entry) {
        LogConfig config = LogConfig.getInstance();
        String output = String.format(
                config.getFormat(),
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );
        // Simulação — numa aplicação real seria uma ligação a uma BD
        System.out.println("[DatabaseHandler] INSERT INTO logs: " + output);
    }
}
