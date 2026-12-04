package com.prepflow.auth;

import com.prepflow.common.ResourceConflictException;
import com.prepflow.user.GoogleIdentity;
import com.prepflow.user.GoogleIdentityRepository;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import com.prepflow.user.UsernamePolicy;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class GoogleAuthenticationService {
    private final GoogleCredentialVerifier verifier;
    private final UserRepository users;
    private final GoogleIdentityRepository identities;

    public GoogleAuthenticationService(
            GoogleCredentialVerifier verifier,
            UserRepository users,
            GoogleIdentityRepository identities) {
        this.verifier = verifier;
        this.users = users;
        this.identities = identities;
    }

    @Transactional
    public User authenticate(String idToken) {
        VerifiedGoogleIdentity identity = verifiedIdentity(idToken);
        var existingIdentity = identities.findBySubject(identity.subject());
        if (existingIdentity.isPresent()) {
            User user = existingIdentity.get().getUser();
            if (user.getEmail().equalsIgnoreCase(identity.email()) && !user.isEmailVerified()) {
                user.setEmailVerified(true);
            }
            return user;
        }

        if (users.findByEmailIgnoreCase(identity.email()).isPresent()) {
            throw new ResourceConflictException(
                    "This email already has a PrepFlow account. Sign in to that account, then link Google from Security settings.");
        }

        User user = new User();
        user.setName(displayName(identity));
        user.setUsername(uniqueUsername(identity.email()));
        user.setEmail(identity.email());
        user.setPassword(null);
        user.setEmailVerified(true);
        User savedUser = users.saveAndFlush(user);
        identities.saveAndFlush(new GoogleIdentity(savedUser, identity.subject()));
        return savedUser;
    }

    @Transactional
    public void linkToExistingAccount(String userId, String idToken) {
        VerifiedGoogleIdentity verified = verifiedIdentity(idToken);
        User user = users.findById(userId)
                .orElseThrow(() -> new ResourceConflictException("The PrepFlow account is unavailable."));

        var identityForSubject = identities.findBySubject(verified.subject());
        if (identityForSubject.isPresent()) {
            if (identityForSubject.get().getUser().getId().equals(userId)) {
                return;
            }
            throw new ResourceConflictException("This Google account is already linked to another PrepFlow account.");
        }

        if (!user.getEmail().equalsIgnoreCase(verified.email())) {
            throw new ResourceConflictException(
                    "For account safety, link a Google account with the same verified email address.");
        }
        if (identities.existsByUser_Id(userId)) {
            throw new ResourceConflictException("A Google account is already linked to this PrepFlow account.");
        }

        user.setEmailVerified(true);
        users.save(user);
        identities.saveAndFlush(new GoogleIdentity(user, verified.subject()));
    }

    private VerifiedGoogleIdentity verifiedIdentity(String idToken) {
        VerifiedGoogleIdentity identity = verifier.verify(idToken);
        if (!identity.emailVerified()) {
            throw GoogleAuthenticationException.unverifiedEmail();
        }
        return identity;
    }

    private String displayName(VerifiedGoogleIdentity identity) {
        String name = identity.name();
        if (name == null || name.isBlank()) {
            name = identity.email().substring(0, identity.email().indexOf('@'));
        }
        return name.length() > 100 ? name.substring(0, 100) : name;
    }

    private String uniqueUsername(String email) {
        String localPart = email.substring(0, email.indexOf('@'))
                .toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9_]", "_")
                .replaceAll("_+", "_")
                .replaceAll("^_+|_+$", "");
        if (localPart.length() < 3) {
            localPart = "student";
        }

        for (int attempt = 0; attempt < 20; attempt++) {
            String suffix = attempt == 0 ? "" : "_" + UUID.randomUUID().toString().substring(0, 8);
            int baseLength = Math.min(localPart.length(), 20 - suffix.length());
            String candidate = UsernamePolicy.normalize(localPart.substring(0, baseLength) + suffix);
            if (!users.existsByUsernameIgnoreCase(candidate)) {
                return candidate;
            }
        }
        throw new ResourceConflictException("A unique PrepFlow username could not be assigned.");
    }
}
