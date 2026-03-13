package com.es2.decorator;

public class Main {
    public static void main(String[] args) throws Exception {
        AuthInterface auth = new Logging(new CommonWordsValidator(new Auth()));
        auth.auth("admin", "admin");
    }
}