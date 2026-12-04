package com.prepflow.auth;

public interface GoogleCredentialVerifier {
    VerifiedGoogleIdentity verify(String idToken);
}
