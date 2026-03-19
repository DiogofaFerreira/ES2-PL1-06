package factory;

import model.DebugLog;
import model.LogEntry;

public class DebugLogCreator extends LogCreator {
    @Override
    public LogEntry createLog(String message) {
        return new DebugLog(message);
    }
}