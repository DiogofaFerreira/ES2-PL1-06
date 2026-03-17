package factory;

import model.InfoLog;
import model.LogEntry;

public class InfoLogCreator extends LogCreator {
    @Override
    public LogEntry createLog(String message) {
        return new InfoLog(message);
    }
}