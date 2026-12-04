package com.prepflow.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GoogleCredentialRequest(@NotBlank @Size(max = 8192) String idToken) {
}
