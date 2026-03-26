package bridge;

import model.LogEntry;

public interface LogHandler {
    void handle(LogEntry entry);
}
