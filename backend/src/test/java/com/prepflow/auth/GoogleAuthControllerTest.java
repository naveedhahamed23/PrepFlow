package com.prepflow.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.prepflow.security.jwt.JwtService;
import com.prepflow.user.User;
import com.prepflow.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class GoogleAuthControllerTest {
    @Mock private UserRepository users;
    @Mock private PasswordEncoder encoder;
    @Mock private JwtService jwt;
    @Mock private GoogleAuthenticationService googleAuthentication;
    @InjectMocks private AuthController controller;

    @Test
    void googleLoginReturnsTheExistingPrepFlowAuthResponseShape() {
        User user = new User();
        user.setName("Google User");
        user.setUsername("google_user");
        user.setEmail("google@example.com");
        when(googleAuthentication.authenticate("verified-id-token")).thenReturn(user);
        when(jwt.generateToken(null, "google@example.com")).thenReturn("prepflow-jwt");

        AuthController.AuthResponse response =
                controller.google(new GoogleCredentialRequest("verified-id-token"));

        assertEquals("prepflow-jwt", response.token());
        assertEquals("google@example.com", response.user().email());
        assertEquals("Google User", response.user().name());
        verify(googleAuthentication).authenticate("verified-id-token");
    }
}
