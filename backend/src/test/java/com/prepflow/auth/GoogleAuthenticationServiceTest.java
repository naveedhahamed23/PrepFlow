package com.prepflow.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.prepflow.common.ResourceConflictException;
import com.prepflow.user.GoogleIdentity;
import com.prepflow.user.GoogleIdentityRepository;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class GoogleAuthenticationServiceTest {
    private static final String TOKEN = "opaque-id-token";
    private static final VerifiedGoogleIdentity VERIFIED =
            new VerifiedGoogleIdentity("google-sub-123", "person@example.com", true, "Person Example");

    @Mock private GoogleCredentialVerifier verifier;
    @Mock private UserRepository users;
    @Mock private GoogleIdentityRepository identities;
    @InjectMocks private GoogleAuthenticationService service;

    @BeforeEach
    void setUp() {
        lenient().when(verifier.verify(TOKEN)).thenReturn(VERIFIED);
    }

    @Test
    void createsGoogleOnlyUserAndPersistsVerifiedSubject() {
        when(identities.findBySubject(VERIFIED.subject())).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(VERIFIED.email())).thenReturn(Optional.empty());
        when(users.existsByUsernameIgnoreCase(anyString())).thenReturn(false);
        when(users.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(identities.saveAndFlush(any(GoogleIdentity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User user = service.authenticate(TOKEN);

        assertEquals(VERIFIED.email(), user.getEmail());
        assertEquals(VERIFIED.name(), user.getName());
        assertEquals("person", user.getUsername());
        assertNull(user.getPassword());
        assertEquals(true, user.isEmailVerified());
        verify(identities).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void rejectsInvalidExpiredAndIncorrectAudienceCredentialsFromVerifier() {
        when(verifier.verify("invalid")).thenThrow(GoogleAuthenticationException.invalidCredential());
        when(verifier.verify("expired")).thenThrow(GoogleAuthenticationException.invalidCredential());
        when(verifier.verify("wrong-audience")).thenThrow(GoogleAuthenticationException.invalidCredential());

        assertThrows(GoogleAuthenticationException.class, () -> service.authenticate("invalid"));
        assertThrows(GoogleAuthenticationException.class, () -> service.authenticate("expired"));
        assertThrows(GoogleAuthenticationException.class, () -> service.authenticate("wrong-audience"));
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
        verify(users, never()).saveAndFlush(any(User.class));
    }

    @Test
    void rejectsUnverifiedGoogleEmail() {
        when(verifier.verify(TOKEN))
                .thenReturn(new VerifiedGoogleIdentity("google-sub-123", "person@example.com", false, "Person Example"));

        GoogleAuthenticationException exception =
                assertThrows(GoogleAuthenticationException.class, () -> service.authenticate(TOKEN));

        assertEquals(403, exception.getStatus().value());
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void existingGoogleSubjectReturnsItsAccountWithoutCreatingAnother() {
        User existing = user("person@example.com", "person");
        when(identities.findBySubject(VERIFIED.subject()))
                .thenReturn(Optional.of(new GoogleIdentity(existing, VERIFIED.subject())));

        assertSame(existing, service.authenticate(TOKEN));
        verify(users, never()).saveAndFlush(any(User.class));
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void existingPasswordAccountIsNotAutomaticallyLinkedByEmail() {
        when(identities.findBySubject(VERIFIED.subject())).thenReturn(Optional.empty());
        when(users.findByEmailIgnoreCase(VERIFIED.email())).thenReturn(Optional.of(user(VERIFIED.email(), "person")));

        assertThrows(ResourceConflictException.class, () -> service.authenticate(TOKEN));
        verify(users, never()).saveAndFlush(any(User.class));
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void authenticatedAccountCanExplicitlyLinkMatchingVerifiedGoogleIdentity() {
        User existing = user(VERIFIED.email(), "person");
        ReflectionTestUtils.setField(existing, "id", "user-1");
        when(users.findById("user-1")).thenReturn(Optional.of(existing));
        when(identities.findBySubject(VERIFIED.subject())).thenReturn(Optional.empty());
        when(identities.existsByUser_Id("user-1")).thenReturn(false);
        when(users.save(existing)).thenReturn(existing);
        when(identities.saveAndFlush(any(GoogleIdentity.class))).thenAnswer(invocation -> invocation.getArgument(0));

        service.linkToExistingAccount("user-1", TOKEN);

        assertEquals(true, existing.isEmailVerified());
        verify(identities).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void rejectsLinkingWhenVerifiedGoogleEmailDoesNotMatchCurrentAccount() {
        User existing = user("different@example.com", "different");
        ReflectionTestUtils.setField(existing, "id", "user-1");
        when(users.findById("user-1")).thenReturn(Optional.of(existing));
        when(identities.findBySubject(VERIFIED.subject())).thenReturn(Optional.empty());

        assertThrows(ResourceConflictException.class, () -> service.linkToExistingAccount("user-1", TOKEN));
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
    }

    @Test
    void rejectsGoogleIdentityAlreadyLinkedToAnotherUser() {
        User existing = user(VERIFIED.email(), "person");
        ReflectionTestUtils.setField(existing, "id", "other-user");
        when(users.findById("user-1")).thenReturn(Optional.of(user(VERIFIED.email(), "person")));
        when(identities.findBySubject(VERIFIED.subject()))
                .thenReturn(Optional.of(new GoogleIdentity(existing, VERIFIED.subject())));

        assertThrows(ResourceConflictException.class, () -> service.linkToExistingAccount("user-1", TOKEN));
        verify(identities, never()).saveAndFlush(any(GoogleIdentity.class));
    }

    private User user(String email, String username) {
        User user = new User();
        user.setName("Test user");
        user.setUsername(username);
        user.setEmail(email);
        user.setPassword("bcrypt-hash");
        return user;
    }
}
