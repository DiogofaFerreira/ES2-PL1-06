package bridge;

import model.LogEntry;
import pool.MessageFormatter;
import pool.ObjectPool;

public class DatabaseHandler implements LogHandler {

    @Override
    public void handle(LogEntry entry) {
        ObjectPool<MessageFormatter> pool = ObjectPool.getFormatterPool();
        MessageFormatter formatter = pool.acquire();

        String output = formatter.format(entry);
        System.out.println("[DatabaseHandler] INSERT INTO logs: " + output);

        pool.release(formatter);
    }
}