package com.prepflow.auth;

import org.springframework.http.HttpStatus;

public class GoogleAuthenticationException extends RuntimeException {
    private final HttpStatus status;

    public GoogleAuthenticationException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public static GoogleAuthenticationException invalidCredential() {
        return new GoogleAuthenticationException(
                HttpStatus.UNAUTHORIZED, "Google credential is invalid or expired.");
    }

    public static GoogleAuthenticationException unverifiedEmail() {
        return new GoogleAuthenticationException(
                HttpStatus.FORBIDDEN, "Google must verify the account email before sign-in.");
    }

    public static GoogleAuthenticationException notConfigured() {
        return new GoogleAuthenticationException(
                HttpStatus.SERVICE_UNAVAILABLE, "Google sign-in is not configured.");
    }

    public static GoogleAuthenticationException verificationUnavailable() {
        return new GoogleAuthenticationException(
                HttpStatus.SERVICE_UNAVAILABLE, "Google token verification is temporarily unavailable.");
    }
}
