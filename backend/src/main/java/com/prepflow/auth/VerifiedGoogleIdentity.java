package com.prepflow.auth;

public record VerifiedGoogleIdentity(
        String subject,
        String email,
        boolean emailVerified,
        String name
) {
}
