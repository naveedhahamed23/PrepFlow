package com.prepflow.user;

import com.prepflow.auth.GoogleAuthenticationService;
import com.prepflow.auth.GoogleCredentialRequest;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users/me/google")
public class GoogleAccountLinkController {
    private final GoogleAuthenticationService googleAuthentication;

    public GoogleAccountLinkController(GoogleAuthenticationService googleAuthentication) {
        this.googleAuthentication = googleAuthentication;
    }

    @PostMapping
    public UserController.MessageResponse link(
            @AuthenticationPrincipal String userId,
            @Valid @RequestBody GoogleCredentialRequest request) {
        googleAuthentication.linkToExistingAccount(userId, request.idToken());
        return new UserController.MessageResponse("Google account linked successfully.");
    }
}
