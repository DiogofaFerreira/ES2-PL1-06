package com.es2.objectpool;

import java.net.HttpURLConnection;

public class Main {

    public static void main(String[] args) {

        System.out.println("=== Teste do Padrao Object Pool ===");
        ReusablePool pool = ReusablePool.getInstance();

        // Teste 1: Singleton
        System.out.println("\n--- Teste 1: Singleton ---");
        ReusablePool pool2 = ReusablePool.getInstance();
        System.out.println("Mesma instancia: " + (pool == pool2));

        // Teste 2: Acquire conexoes
        System.out.println("\n--- Teste 2: Acquire conexoes ---");
        HttpURLConnection conn1 = null;
        HttpURLConnection conn2 = null;
        try {
            conn1 = pool.acquire();
            System.out.println("conn1 adquirida. Pool size: " + pool.getPoolSize());
            conn2 = pool.acquire();
            System.out.println("conn2 adquirida. Pool size: " + pool.getPoolSize());
        } catch (PoolExhaustedException e) {
            System.err.println("Pool esgotada: " + e.getMessage());
        }

        // Teste 3: Release conexoes
        System.out.println("\n--- Teste 3: Release conexoes ---");
        try {
            pool.release(conn1);
            System.out.println("conn1 devolvida. Pool size: " + pool.getPoolSize());
            pool.release(conn2);
            System.out.println("conn2 devolvida. Pool size: " + pool.getPoolSize());
        } catch (ObjectNotFoundException e) {
            System.err.println("Erro: " + e.getMessage());
        }

        // Teste 4: Pool esgotada - PoolExhaustedException
        System.out.println("\n--- Teste 4: Pool esgotada ---");
        try {
            for (int i = 0; i < 11; i++) {
                pool.acquire();
            }
            System.out.println("ERRO: devia ter lancado PoolExhaustedException!");
        } catch (PoolExhaustedException e) {
            System.out.println("PoolExhaustedException lancada corretamente!");
        }

        // Teste 5: Release de objeto nulo - ObjectNotFoundException
        System.out.println("\n--- Teste 5: Release de conexao nula ---");
        try {
            pool.release(null);
            System.out.println("ERRO: devia ter lancado ObjectNotFoundException!");
        } catch (ObjectNotFoundException e) {
            System.out.println("ObjectNotFoundException lancada corretamente!");
        }

        System.out.println("\n=== Testes concluidos ===");
    }
}