package bridge;

import model.WarningLog;
import model.LogEntry;

public class WarningLogger extends Logger {
    public WarningLogger(LogHandler handler) {
        super(handler);
    }

    @Override
    public LogEntry createEntry(String message) {
        return new WarningLog(message);
    }
}
