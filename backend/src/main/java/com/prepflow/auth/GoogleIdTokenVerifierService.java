package com.prepflow.auth;

import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.time.Instant;
import java.util.Collections;
import java.util.Set;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class GoogleIdTokenVerifierService implements GoogleCredentialVerifier {
    private static final Set<String> GOOGLE_ISSUERS =
            Set.of("accounts.google.com", "https://accounts.google.com");

    private final String clientId;
    private final GoogleIdTokenVerifier verifier;

    public GoogleIdTokenVerifierService(@Value("${app.google.client-id:}") String clientId) {
        this.clientId = clientId.trim();
        this.verifier = this.clientId.isEmpty() ? null
                : new GoogleIdTokenVerifier.Builder(new NetHttpTransport(), GsonFactory.getDefaultInstance())
                        .setAudience(Collections.singleton(this.clientId))
                        .build();
    }

    @Override
    public VerifiedGoogleIdentity verify(String idToken) {
        if (idToken == null || idToken.isBlank()) {
            throw GoogleAuthenticationException.invalidCredential();
        }
        if (verifier == null) {
            throw GoogleAuthenticationException.notConfigured();
        }

        GoogleIdToken parsedToken;
        try {
            parsedToken = GoogleIdToken.parse(GsonFactory.getDefaultInstance(), idToken);
        } catch (IOException | IllegalArgumentException exception) {
            throw GoogleAuthenticationException.invalidCredential();
        }

        try {
            if (!verifier.verify(parsedToken)) {
                throw GoogleAuthenticationException.invalidCredential();
            }

            GoogleIdToken.Payload payload = parsedToken.getPayload();
            Long expiration = payload.getExpirationTimeSeconds();
            String subject = payload.getSubject();
            String email = payload.getEmail();
            int emailAt = email == null ? -1 : email.indexOf('@');
            if (!GOOGLE_ISSUERS.contains(payload.getIssuer())
                    || !clientId.equals(payload.getAudience())
                    || expiration == null
                    || expiration <= Instant.now().getEpochSecond()
                    || subject == null
                    || subject.isBlank()
                    || subject.length() > 255
                    || emailAt <= 0
                    || emailAt == email.length() - 1
                    || email.length() > 255) {
                throw GoogleAuthenticationException.invalidCredential();
            }

            Object nameClaim = payload.get("name");
            return new VerifiedGoogleIdentity(
                    subject,
                    email.trim(),
                    Boolean.TRUE.equals(payload.getEmailVerified()),
                    nameClaim instanceof String name ? name : null);
        } catch (IOException exception) {
            throw GoogleAuthenticationException.verificationUnavailable();
        } catch (GeneralSecurityException | IllegalArgumentException exception) {
            throw GoogleAuthenticationException.invalidCredential();
        }
    }
}
