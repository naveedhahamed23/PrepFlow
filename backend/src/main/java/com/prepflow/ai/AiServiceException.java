package com.prepflow.ai;

import org.springframework.http.HttpStatus;

/**
 * Thrown by GeminiAiService when AI generation fails for any reason.
 * The message is always safe to display to the user — it never contains
 * API keys, raw stack traces, or provider-internal details.
 */
public class AiServiceException extends RuntimeException {
    private final int statusCode;

    public AiServiceException(String message) {
        this(message, HttpStatus.SERVICE_UNAVAILABLE.value());
    }

    public AiServiceException(String message, int statusCode) {
        super(message);
        this.statusCode = statusCode;
    }

    public AiServiceException(String message, Throwable cause) {
        this(message, cause, HttpStatus.SERVICE_UNAVAILABLE.value());
    }

    public AiServiceException(String message, Throwable cause, int statusCode) {
        super(message, cause);
        this.statusCode = statusCode;
    }

    public int getStatusCode() {
        return statusCode;
    }
}
