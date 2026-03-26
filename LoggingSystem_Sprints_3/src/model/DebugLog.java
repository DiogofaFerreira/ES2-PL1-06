package model;

import java.time.LocalDateTime;

public class DebugLog implements LogEntry {
    private final String message;
    private final String timestamp;

    public DebugLog(String message) {
        this.message = message;
        this.timestamp = LocalDateTime.now().toString();
    }

    @Override public String getMessage()  { return message; }
    @Override public LogLevel getLevel()  { return LogLevel.DEBUG; }
    @Override public String getTimestamp(){ return timestamp; }
}