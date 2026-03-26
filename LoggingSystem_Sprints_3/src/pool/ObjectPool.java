package pool;

import java.util.LinkedList;
import java.util.Queue;
import java.util.function.Supplier;

public class ObjectPool<T extends IReusable> {

    private static ObjectPool<MessageFormatter> formatterInstance;
    private static ObjectPool<PooledFileHandler> fileHandlerInstance;

    private final Queue<T> available = new LinkedList<>();
    private final Supplier<T> factory;

    private ObjectPool(Supplier<T> factory) {
        this.factory = factory;
    }

    // Singleton para o pool de MessageFormatter
    public static ObjectPool<MessageFormatter> getFormatterPool() {
        if (formatterInstance == null) {
            formatterInstance = new ObjectPool<>(MessageFormatter::new);
        }
        return formatterInstance;
    }

    // Singleton para o pool de PooledFileHandler
    public static ObjectPool<PooledFileHandler> getFileHandlerPool(String filename) {
        if (fileHandlerInstance == null) {
            fileHandlerInstance = new ObjectPool<>(() -> new PooledFileHandler(filename));
        }
        return fileHandlerInstance;
    }

    public T acquire() {
        T obj = available.poll();
        if (obj != null) {
            System.out.println("[ObjectPool] Reutilizando objeto: "
                    + obj.getClass().getSimpleName());
            return obj;
        }
        System.out.println("[ObjectPool] Pool vazio — criando novo objeto.");
        return factory.get();
    }

    public void release(T obj) {
        obj.reset();
        available.offer(obj);
        System.out.println("[ObjectPool] Objeto devolvido ao pool: "
                + obj.getClass().getSimpleName());
    }

    public int size() {
        return available.size();
    }
}