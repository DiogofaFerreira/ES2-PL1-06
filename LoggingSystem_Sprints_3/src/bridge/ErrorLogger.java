package bridge;

import model.ErrorLog;
import model.LogEntry;

public class ErrorLogger extends Logger {
    public ErrorLogger(LogHandler handler) {
        super(handler);
    }

    @Override
    public LogEntry createEntry(String message) {
        return new ErrorLog(message);
    }
}
