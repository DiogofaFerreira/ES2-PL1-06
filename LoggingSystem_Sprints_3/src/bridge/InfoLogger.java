package bridge;

import model.InfoLog;
import model.LogEntry;

public class InfoLogger extends Logger {
    public InfoLogger(LogHandler handler) {
        super(handler);
    }

    @Override
    public LogEntry createEntry(String message) {
        return new InfoLog(message);
    }
}
