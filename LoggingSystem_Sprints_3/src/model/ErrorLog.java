package model;

import java.time.LocalDateTime;

public class ErrorLog implements LogEntry {
    private final String message;
    private final String timestamp;

    public ErrorLog(String message) {
        this.message = message;
        this.timestamp = LocalDateTime.now().toString();
    }

    @Override public String getMessage()  { return message; }
    @Override public LogLevel getLevel()  { return LogLevel.ERROR; }
    @Override public String getTimestamp(){ return timestamp; }
}