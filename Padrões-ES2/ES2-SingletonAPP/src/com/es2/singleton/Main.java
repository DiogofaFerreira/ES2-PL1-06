package com.es2.singleton;

public class Main {
    public static void main(String[] args) {
        Registry config = Registry.getInstance();
        config.setPath("/files/app");
        config.setConnectionString("jdbc:mysql://localhost:3306/mydb");

        Registry config2 = Registry.getInstance();
        System.out.println("Mesma instância: " + (config == config2));
    }
}