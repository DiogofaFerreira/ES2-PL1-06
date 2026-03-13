package com.es2.decorator;

import java.io.IOException;

public class Decorator implements AuthInterface {

    protected AuthInterface wrapped;

    public Decorator(AuthInterface auth) {
        this.wrapped = auth;
    }

    @Override
    public void auth(String username, String password) throws AuthException, IOException {
        wrapped.auth(username, password);
    }
}