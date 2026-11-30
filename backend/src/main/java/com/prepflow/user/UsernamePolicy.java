package com.prepflow.user;

import java.util.Locale;
import java.util.regex.Pattern;

public final class UsernamePolicy {
    private static final Pattern VALID_USERNAME = Pattern.compile("^[A-Za-z0-9_]{3,20}$");

    private UsernamePolicy() { }

    public static String normalize(String username) {
        return username == null ? null : username.trim().toLowerCase(Locale.ROOT);
    }

    public static boolean isValid(String username) {
        return username != null && VALID_USERNAME.matcher(username.trim()).matches();
    }
}
