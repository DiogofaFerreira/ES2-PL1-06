package model;

public enum LogLevel {
    DEBUG, INFO, WARNING, ERROR;

    public boolean isEnabledFor(LogLevel minLevel) {
        return this.ordinal() >= minLevel.ordinal();
    }
}