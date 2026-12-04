package com.prepflow.auth;

import com.prepflow.security.jwt.JwtService;
import com.prepflow.user.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/auth")
public class AuthController {
    private final UserRepository users; private final PasswordEncoder encoder; private final JwtService jwt;
    private final GoogleAuthenticationService googleAuthentication;
    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt, GoogleAuthenticationService googleAuthentication) {
        this.users = users; this.encoder = encoder; this.jwt = jwt; this.googleAuthentication = googleAuthentication;
    }
    @PostMapping("/register") public ResponseEntity<AuthResponse> register(@Valid @RequestBody RegisterRequest request) {
        if (users.existsByEmailIgnoreCase(request.email().trim())) throw new IllegalArgumentException("An account with this email already exists.");
        String username = UsernamePolicy.normalize(request.username());
        if (users.existsByUsernameIgnoreCase(username)) throw new IllegalArgumentException("That username is already taken.");
        User user = new User(); user.setName(request.name().trim()); user.setUsername(username); user.setCollege(request.college()); user.setEmail(request.email()); user.setPassword(encoder.encode(request.password()));
        users.save(user); return ResponseEntity.status(HttpStatus.CREATED).body(response(user));
    }
    @GetMapping("/username-available") public UsernameAvailability usernameAvailable(@RequestParam String username) {
        String normalized = UsernamePolicy.normalize(username);
        boolean valid = UsernamePolicy.isValid(username);
        return new UsernameAvailability(valid && !users.existsByUsernameIgnoreCase(normalized), valid);
    }
    @PostMapping("/login") public AuthResponse login(@Valid @RequestBody LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim()).filter(u -> u.getPassword() != null && encoder.matches(request.password(), u.getPassword())).orElseThrow(() -> new UnauthorizedException("Invalid email or password."));
        return response(user);
    }
    @PostMapping("/google") public AuthResponse google(@Valid @RequestBody GoogleCredentialRequest request) {
        return response(googleAuthentication.authenticate(request.idToken()));
    }
    @PostMapping("/logout") public MessageResponse logout() { return new MessageResponse("Logged out"); }
    private AuthResponse response(User user) { return new AuthResponse(jwt.generateToken(user.getId(), user.getEmail()), UserResponse.from(user)); }
    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    public record RegisterRequest(@NotBlank @Size(max=100) String name, @NotBlank @Pattern(regexp="^[A-Za-z0-9_]{3,20}$", message="must be 3–20 letters, numbers, or underscores") String username, @NotBlank @Email String email, @NotBlank @Size(min=6,max=100) String password, @Size(max=120) String college) {}
    public record UsernameAvailability(boolean available, boolean valid) {}
    public record AuthResponse(String token, UserResponse user) {}
    public record MessageResponse(String message) {}
    public static class UnauthorizedException extends RuntimeException { public UnauthorizedException(String message) { super(message); } }
}
