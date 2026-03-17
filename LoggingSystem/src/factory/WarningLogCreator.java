package factory;

import model.WarningLog;
import model.LogEntry;

public class WarningLogCreator extends LogCreator {
    @Override
    public LogEntry createLog(String message) {
        return new WarningLog(message);
    }
}