package bridge;

import config.LogConfig;
import model.LogEntry;

public class ConsoleHandler implements LogHandler {
    @Override
    public void handle(LogEntry entry) {
        LogConfig config = LogConfig.getInstance();
        String output = String.format(
                config.getFormat(),
                entry.getLevel(),
                entry.getTimestamp(),
                entry.getMessage()
        );
        System.out.println(output);
    }
}