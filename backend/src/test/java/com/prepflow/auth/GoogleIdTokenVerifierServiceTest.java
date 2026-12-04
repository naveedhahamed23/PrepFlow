package com.prepflow.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

class GoogleIdTokenVerifierServiceTest {
    @Test
    void rejectsMalformedTokenWithoutContactingGoogle() {
        GoogleIdTokenVerifierService verifier = new GoogleIdTokenVerifierService("test-client-id");

        GoogleAuthenticationException exception = assertThrows(
                GoogleAuthenticationException.class,
                () -> verifier.verify("not.a.valid-token"));

        assertEquals(401, exception.getStatus().value());
    }

    @Test
    void reportsMissingClientConfigurationWithoutAcceptingCredentials() {
        GoogleIdTokenVerifierService verifier = new GoogleIdTokenVerifierService("");

        GoogleAuthenticationException exception = assertThrows(
                GoogleAuthenticationException.class,
                () -> verifier.verify("some-token"));

        assertEquals(503, exception.getStatus().value());
    }
}
