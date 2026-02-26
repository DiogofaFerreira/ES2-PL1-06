package com.es2.factorymethod;

public class Main {
    public static void main(String[] args) throws UndefinedProductException {
        Product computer = FactoryProduct.makeProduct("computer");
        computer.setBrand("Dell");
        System.out.println("Computer brand: " + computer.getBrand());

        Product software = FactoryProduct.makeProduct("software");
        software.setBrand("Microsoft");
        System.out.println("Software brand: " + software.getBrand());
    }
}