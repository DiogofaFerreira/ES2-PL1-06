package config;

import model.LogLevel;

public class LogConfig {

    private static LogConfig instance;

    private LogLevel minLevel = LogLevel.INFO;
    private String format = "[%s] [%s] %s";
    private String destination = "console";

    private LogConfig() {}

    public static LogConfig getInstance() {
        if (instance == null) {
            instance = new LogConfig();
        }
        return instance;
    }

    public LogLevel getMinLevel() { return minLevel; }
    public void setMinLevel(LogLevel level) { this.minLevel = level; }

    public String getFormat() { return format; }
    public void setFormat(String format) { this.format = format; }

    public String getDestination() { return destination; }
    public void setDestination(String destination) { this.destination = destination; }

    @Override
    public String toString() {
        return "LogConfig {" +
                "minLevel=" + minLevel +
                ", format='" + format + '\'' +
                ", destination='" + destination + '\'' +
                '}';
    }
}