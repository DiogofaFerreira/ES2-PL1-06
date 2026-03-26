package bridge;

import model.LogEntry;
import pool.ObjectPool;
import pool.PooledFileHandler;

public class FileHandler implements LogHandler {

    private final String filename;

    public FileHandler(String filename) {
        this.filename = filename;
    }

    @Override
    public void handle(LogEntry entry) {
        ObjectPool<PooledFileHandler> pool = ObjectPool.getFileHandlerPool(filename);
        PooledFileHandler handler = pool.acquire();

        handler.handle(entry);

        pool.release(handler);
    }
}