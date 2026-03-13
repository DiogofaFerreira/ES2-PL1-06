package com.es2.objectpool;

import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.BlockingQueue;

public class ReusablePool {

    private static final String IPV_URL          = "https://www.ipv.pt";
    private static final int    DEFAULT_MAX_SIZE  = 10;

    private static volatile ReusablePool instance;

    private int maxSize;
    private BlockingQueue<HttpURLConnection> pool;

    private ReusablePool() {
        this.maxSize = DEFAULT_MAX_SIZE;
        this.pool    = new ArrayBlockingQueue<>(DEFAULT_MAX_SIZE);
        initPool(DEFAULT_MAX_SIZE);
    }

    // Singleton
    public static ReusablePool getInstance() {
        if (instance == null) {
            synchronized (ReusablePool.class) {
                if (instance == null) {
                    instance = new ReusablePool();
                }
            }
        }
        return instance;
    }

    // acquire
    public synchronized HttpURLConnection acquire() throws PoolExhaustedException {
        HttpURLConnection conn = pool.poll();
        if (conn == null) {
            throw new PoolExhaustedException("Pool esgotada: nao ha conexoes disponiveis.");
        }
        return conn;
    }

    // release
    public synchronized void release(HttpURLConnection conn) throws ObjectNotFoundException {
        if (conn == null) {
            throw new ObjectNotFoundException("Objeto nulo nao pode ser devolvido a pool.");
        }
        // Verifica se a conexao ja existe na pool
        if (pool.contains(conn)) {
            throw new ObjectNotFoundException("Objeto ja existe na pool.");
        }
        if (!pool.offer(conn)) {
            conn.disconnect();
        }
    }

    // setMaxPoolSize
    public synchronized void setMaxPoolSize(int size) {
        this.maxSize = size;
        this.pool    = new ArrayBlockingQueue<>(size);
        initPool(size);
    }

    // resetPool — usado pelo BreakIt entre testes
    public synchronized void resetPool() {
        for (HttpURLConnection conn : pool) {
            conn.disconnect();
        }
        pool.clear();
        this.maxSize = DEFAULT_MAX_SIZE;
        this.pool    = new ArrayBlockingQueue<>(DEFAULT_MAX_SIZE);
        initPool(DEFAULT_MAX_SIZE);
    }

    public int getMaxPoolSize() {
        return maxSize;
    }

    public int getPoolSize() {
        return pool.size();
    }

    // Inicializa a pool com conexoes
    private void initPool(int size) {
        for (int i = 0; i < size; i++) {
            try {
                pool.offer(createConnection());
            } catch (Exception e) {
                System.err.println("Erro ao criar conexao: " + e.getMessage());
            }
        }
    }

    private HttpURLConnection createConnection() throws Exception {
        URL url = new URL(IPV_URL);
        return (HttpURLConnection) url.openConnection();
    }
}