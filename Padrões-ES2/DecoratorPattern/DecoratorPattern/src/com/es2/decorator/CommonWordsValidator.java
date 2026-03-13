package com.es2.decorator;

import java.io.IOException;
import java.util.Set;

public class CommonWordsValidator extends Decorator {

    private static final Set<String> COMMON_WORDS =
            new java.util.HashSet<>(java.util.Arrays.asList(
                    "1234", "password", "qwerty"
            ));


    public CommonWordsValidator(AuthInterface auth) {
        super(auth);
    }

    @Override
    public void auth(String username, String password) throws AuthException, IOException {
        if (COMMON_WORDS.contains(password.toLowerCase())) {
            throw new AuthException();
        }

        wrapped.auth(username, password);
    }
}
