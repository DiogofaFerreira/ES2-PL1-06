package bridge;

import model.DebugLog;
import model.LogEntry;

public class DebugLogger extends Logger {
    public DebugLogger(LogHandler handler) {
        super(handler);
    }

    @Override
    public LogEntry createEntry(String message) {
        return new DebugLog(message);
    }
}
