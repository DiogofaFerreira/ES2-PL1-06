package factory;

import model.ErrorLog;
import model.LogEntry;

public class ErrorLogCreator extends LogCreator {
    @Override
    public LogEntry createLog(String message) {
        return new ErrorLog(message);
    }
}