package model;

public interface LogEntry {
    String getMessage();
    LogLevel getLevel();
    String getTimestamp();
}